
import uuid
from typing import Any
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Query
from sqlmodel import Session, select

from app.api.deps import CurrentUser, SessionDep
from app import crud
from app.models import (
    User,
    Goal,
    HabitCompletion,
    ActivityData,
    WeeklyActivityData,
    GoalActivityRow,
    UserActivityCalendar,
    MultiUserDashboard,
    UserStatistics,
    GoalStatistics,
    UserPublic,
    GoalPublic,
    ProgressMatrix,
    GoalProgressRow,
)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/activity", response_model=UserActivityCalendar)
def get_user_activity_calendar(
    session: SessionDep,
    current_user: CurrentUser,
    days: int = Query(60, description="Number of days to include", ge=1, le=365),
    timezone_offset: int = Query(0, description="Timezone offset in minutes from UTC"),
    view_type: str = Query("daily", description="View type: 'daily' or 'weekly'")
) -> Any:
    """
    Get user's activity calendar data for GitHub-like visualization.
    """
    # Calculate date range using user's timezone
    utc_now = datetime.now(timezone.utc)
    user_now = utc_now + timedelta(minutes=timezone_offset)
    end_date = user_now.date()
    # Ensure we include today in the range by going back (days-1) days
    start_date = end_date - timedelta(days=days-1)
    
    # Get user's goals
    goals = crud.get_goals_by_user(session=session, user_id=current_user.id)
    
    # Get completions for the date range
    completions = crud.get_habit_completions_by_user(
        session=session,
        user_id=current_user.id,
        start_date=start_date.isoformat(),
        end_date=end_date.isoformat(),
    )
    
    # Group completions by date
    completion_map = {}
    for completion in completions:
        date_str = completion.date
        if date_str not in completion_map:
            completion_map[date_str] = []
        completion_map[date_str].append(completion)
    
    # Create activity data for each day
    activity_data = []
    current_date = start_date
    while current_date <= end_date:
        date_str = current_date.isoformat()
        day_completions = completion_map.get(date_str, [])
        
        # Calculate count
        completed_count = len([c for c in day_completions if c.completed])
        
        # Get goals for this day
        day_goals = []
        for completion in day_completions:
            goal = next((g for g in goals if str(g.id) == str(completion.goal_id)), None)
            if goal:
                day_goals.append(goal)
        
        activity_data.append(
            ActivityData(
                date=date_str,
                count=completed_count,
                goals=day_goals,
            )
        )
        current_date += timedelta(days=1)
    
    # Calculate user statistics
    total_completions = len([c for c in completions if c.completed])
    streak_data = crud.get_user_streak(session=session, user_id=current_user.id)
    
    # Create goal rows for multi-row view (goals as rows, days/weeks as columns)
    goal_rows = []
    active_goals = [g for g in goals if g.is_active]
    
    for goal in active_goals:
        # Create activity data for this goal across all days
        goal_daily_completions = []
        current_date = start_date
        while current_date <= end_date:
            date_str = current_date.isoformat()
            
            # Find completions for this goal on this date
            goal_completions = [c for c in completion_map.get(date_str, []) if str(c.goal_id) == str(goal.id)]
            
            # Calculate count for this goal on this date
            completed_count = len([c for c in goal_completions if c.completed])
            
            goal_daily_completions.append(
                ActivityData(
                    date=date_str,
                    count=completed_count,
                    goals=[goal] if completed_count > 0 else [],
                )
            )
            current_date += timedelta(days=1)
        
        # Generate weekly data if view_type is weekly
        goal_weekly_completions = None
        if view_type == "weekly":
            goal_weekly_completions = []
            
            # For weekly view, show all weeks in a year (52 weeks)
            # Start from the first Monday of the current year
            year_start = user_now.replace(month=1, day=1).date()
            # Find the first Monday of the year
            # weekday() returns 0=Monday, 1=Tuesday, ..., 6=Sunday
            days_until_monday = (7 - year_start.weekday()) % 7
            if days_until_monday == 7:  # If Jan 1st is Monday, we want 0 days
                days_until_monday = 0
            first_monday = year_start + timedelta(days=days_until_monday)
            
            # Generate 52 weeks starting from the first Monday
            for week_num in range(52):
                week_start = first_monday + timedelta(weeks=week_num)
                week_end = week_start + timedelta(days=6)
                
                # Count completed days in this week for this goal
                completed_days = 0
                total_days = 7
                week_goals = []
                
                for day_offset in range(7):
                    day_date = week_start + timedelta(days=day_offset)
                    day_str = day_date.isoformat()
                    
                    # Find completions for this goal on this date
                    day_completions = [c for c in completion_map.get(day_str, []) if str(c.goal_id) == str(goal.id)]
                    if any(c.completed for c in day_completions):
                        completed_days += 1
                        week_goals.append(goal)
                
                # Calculate intensity (completed_days / target_count)
                # For weekly view, we compare against the goal's target count per week
                if goal.frequency == "daily":
                    # Daily goal: target_count is per day, so weekly target is 7 * target_count
                    weekly_target = 7 * goal.target_count
                elif goal.frequency == "weekly":
                    # Weekly goal: target_count is per week
                    weekly_target = goal.target_count
                else:
                    # Default to daily if frequency is unknown
                    weekly_target = 7 * goal.target_count
                
                # Calculate intensity in range -1 to 1, where 0 = target achieved
                if weekly_target == 0:
                    intensity = 0.0
                else:
                    # Calculate ratio: completed_days / weekly_target
                    ratio = completed_days / weekly_target
                    if ratio == 1.0:
                        # Exactly at target
                        intensity = 0.0
                    elif ratio < 1.0:
                        # Below target: map to -1 to 0
                        intensity = -1.0 + ratio  # -1 when 0 completed, 0 when target achieved
                    else:
                        # Above target: map to 0 to 1
                        intensity = min(ratio - 1.0, 1.0)  # 0 when target achieved, 1 when 2x target
                
                goal_weekly_completions.append(
                    WeeklyActivityData(
                        week_start_date=week_start.isoformat(),
                        completed_days=completed_days,
                        total_days=total_days,
                        weekly_target=weekly_target,
                        intensity=intensity,
                        goals=week_goals,
                    )
                )
        
        goal_rows.append(
            GoalActivityRow(
                goal=GoalPublic.model_validate(goal),
                daily_completions=goal_daily_completions,
                weekly_completions=goal_weekly_completions,
            )
        )
    
    return UserActivityCalendar(
        user=current_user,
        total_completions=total_completions,
        current_streak=streak_data["current_streak"],
        longest_streak=streak_data["longest_streak"],
        activity_data=activity_data,  # Keep for backward compatibility
        goal_rows=goal_rows,  # New multi-row structure
    )


@router.get("/multi-user", response_model=MultiUserDashboard)
def get_multi_user_dashboard(
    session: SessionDep,
    current_user: CurrentUser,
    days: int = Query(365, description="Number of days to include", ge=1, le=730),
    timezone_offset: int = Query(0, description="Timezone offset in minutes from UTC"),
    view_type: str = Query("daily", description="View type: 'daily' or 'weekly'")
) -> Any:
    """
    Get multi-user dashboard showing current user first, then other users.
    """
    # Get all users
    statement = select(User)
    all_users = session.exec(statement).all()
    
    user_calendars = []
    
    # Add current user first
    current_user_calendar = get_user_activity_calendar(session, current_user, days, timezone_offset, view_type)
    user_calendars.append(current_user_calendar)
    
    # Add other users
    for user in all_users:
        if user.id != current_user.id:
            other_user_calendar = get_user_activity_calendar_for_user(session, user, days, timezone_offset, view_type)
            user_calendars.append(other_user_calendar)
    
    return MultiUserDashboard(users=user_calendars)


def get_user_activity_calendar_for_user(
    session: Session, user: User, days: int = 365, timezone_offset: int = 0, view_type: str = "daily"
) -> UserActivityCalendar:
    """
    Helper function to get activity calendar for any user.
    """
    # Calculate date range using user's timezone
    utc_now = datetime.now(timezone.utc)
    user_now = utc_now + timedelta(minutes=timezone_offset)
    end_date = user_now.date()
    start_date = end_date - timedelta(days=days)
    
    # Get user's goals
    goals = crud.get_goals_by_user(session=session, user_id=user.id)
    
    # Get completions for the date range
    completions = crud.get_habit_completions_by_user(
        session=session,
        user_id=user.id,
        start_date=start_date.isoformat(),
        end_date=end_date.isoformat(),
    )
    
    # Group completions by date
    completion_map = {}
    for completion in completions:
        date_str = completion.date
        if date_str not in completion_map:
            completion_map[date_str] = []
        completion_map[date_str].append(completion)
    
    # Create activity data for each day
    activity_data = []
    current_date = start_date
    while current_date <= end_date:
        date_str = current_date.isoformat()
        day_completions = completion_map.get(date_str, [])
        
        # Calculate count
        completed_count = len([c for c in day_completions if c.completed])
        
        # Get goals for this day
        day_goals = []
        for completion in day_completions:
            goal = next((g for g in goals if str(g.id) == str(completion.goal_id)), None)
            if goal:
                day_goals.append(goal)
        
        activity_data.append(
            ActivityData(
                date=date_str,
                count=completed_count,
                goals=day_goals,
            )
        )
        current_date += timedelta(days=1)
    
    # Calculate user statistics
    total_completions = len([c for c in completions if c.completed])
    streak_data = crud.get_user_streak(session=session, user_id=user.id)
    
    # Create goal rows for multi-row view (goals as rows, days/weeks as columns)
    goal_rows = []
    active_goals = [g for g in goals if g.is_active]
    
    for goal in active_goals:
        # Create activity data for this goal across all days
        goal_daily_completions = []
        current_date = start_date
        while current_date <= end_date:
            date_str = current_date.isoformat()
            
            # Find completions for this goal on this date
            goal_completions = [c for c in completion_map.get(date_str, []) if str(c.goal_id) == str(goal.id)]
            
            # Calculate count for this goal on this date
            completed_count = len([c for c in goal_completions if c.completed])
            
            goal_daily_completions.append(
                ActivityData(
                    date=date_str,
                    count=completed_count,
                    goals=[goal] if completed_count > 0 else [],
                )
            )
            current_date += timedelta(days=1)
        
        # Generate weekly data if view_type is weekly
        goal_weekly_completions = None
        if view_type == "weekly":
            goal_weekly_completions = []
            
            # For weekly view, show all weeks in a year (52 weeks)
            # Start from the first Monday of the current year
            year_start = user_now.replace(month=1, day=1).date()
            # Find the first Monday of the year
            # weekday() returns 0=Monday, 1=Tuesday, ..., 6=Sunday
            days_until_monday = (7 - year_start.weekday()) % 7
            if days_until_monday == 7:  # If Jan 1st is Monday, we want 0 days
                days_until_monday = 0
            first_monday = year_start + timedelta(days=days_until_monday)
            
            # Generate 52 weeks starting from the first Monday
            for week_num in range(52):
                week_start = first_monday + timedelta(weeks=week_num)
                week_end = week_start + timedelta(days=6)
                
                # Count completed days in this week for this goal
                completed_days = 0
                total_days = 7
                week_goals = []
                
                for day_offset in range(7):
                    day_date = week_start + timedelta(days=day_offset)
                    day_str = day_date.isoformat()
                    
                    # Find completions for this goal on this date
                    day_completions = [c for c in completion_map.get(day_str, []) if str(c.goal_id) == str(goal.id)]
                    if any(c.completed for c in day_completions):
                        completed_days += 1
                        week_goals.append(goal)
                
                # Calculate intensity (completed_days / target_count)
                # For weekly view, we compare against the goal's target count per week
                if goal.frequency == "daily":
                    # Daily goal: target_count is per day, so weekly target is 7 * target_count
                    weekly_target = 7 * goal.target_count
                elif goal.frequency == "weekly":
                    # Weekly goal: target_count is per week
                    weekly_target = goal.target_count
                else:
                    # Default to daily if frequency is unknown
                    weekly_target = 7 * goal.target_count
                
                # Calculate intensity in range -1 to 1, where 0 = target achieved
                if weekly_target == 0:
                    intensity = 0.0
                else:
                    # Calculate ratio: completed_days / weekly_target
                    ratio = completed_days / weekly_target
                    if ratio == 1.0:
                        # Exactly at target
                        intensity = 0.0
                    elif ratio < 1.0:
                        # Below target: map to -1 to 0
                        intensity = -1.0 + ratio  # -1 when 0 completed, 0 when target achieved
                    else:
                        # Above target: map to 0 to 1
                        intensity = min(ratio - 1.0, 1.0)  # 0 when target achieved, 1 when 2x target
                
                goal_weekly_completions.append(
                    WeeklyActivityData(
                        week_start_date=week_start.isoformat(),
                        completed_days=completed_days,
                        total_days=total_days,
                        weekly_target=weekly_target,
                        intensity=intensity,
                        goals=week_goals,
                    )
                )
        
        goal_rows.append(
            GoalActivityRow(
                goal=GoalPublic.model_validate(goal),
                daily_completions=goal_daily_completions,
                weekly_completions=goal_weekly_completions,
            )
        )
    
    return UserActivityCalendar(
        user=UserPublic.model_validate(user),
        total_completions=total_completions,
        current_streak=streak_data["current_streak"],
        longest_streak=streak_data["longest_streak"],
        activity_data=activity_data,  # Keep for backward compatibility
        goal_rows=goal_rows,  # New multi-row structure
    )


@router.get("/statistics", response_model=UserStatistics)
def get_user_statistics(
    session: SessionDep, 
    current_user: CurrentUser,
    timezone_offset: int = Query(0, description="Timezone offset in minutes from UTC")
) -> Any:
    """
    Get comprehensive user statistics.
    """
    # Get user's goals
    goals = crud.get_goals_by_user(session=session, user_id=current_user.id)
    active_goals = [g for g in goals if g.is_active]
    
    # Get all completions
    completions = crud.get_habit_completions_by_user(
        session=session, user_id=current_user.id
    )
    
    # Calculate overall statistics
    total_completions = len([c for c in completions if c.completed])
    overall_completion_rate = crud.get_completion_rate_from_first_completion(
        session=session, user_id=current_user.id
    )
    
    # Calculate user streaks
    streak_data = crud.get_user_streak(session=session, user_id=current_user.id)
    
    # Calculate goal-specific statistics
    goals_stats = []
    for goal in goals:
        goal_completions = crud.get_habit_completions_by_user(
            session=session, user_id=current_user.id, goal_id=goal.id
        )
        
        goal_total = len([c for c in goal_completions if c.completed])
        goal_rate = crud.get_completion_rate_from_first_completion(
            session=session, user_id=current_user.id, goal_id=goal.id
        )
        
        goal_streak = crud.get_user_streak(
            session=session, user_id=current_user.id, goal_id=goal.id
        )
        
        # Calculate this week and month completions
        # Adjust UTC time by timezone offset to get user's local time
        utc_now = datetime.now(timezone.utc)
        user_now = utc_now + timedelta(minutes=timezone_offset)
        
        week_start = (user_now - timedelta(days=user_now.weekday())).date()
        month_start = user_now.replace(day=1).date()
        
        # Debug logging
        print(f"DEBUG: Goal {goal.id}")
        print(f"  UTC now: {utc_now}")
        print(f"  User now: {user_now}")
        print(f"  Month start: {month_start}")
        print(f"  Month end: {user_now.date()}")
        print(f"  Timezone offset: {timezone_offset}")
        
        week_completions = crud.get_habit_completions_by_user(
            session=session,
            user_id=current_user.id,
            goal_id=goal.id,
            start_date=week_start.isoformat(),
            end_date=user_now.date().isoformat(),
        )
        week_count = len([c for c in week_completions if c.completed])
        
        month_completions = crud.get_habit_completions_by_user(
            session=session,
            user_id=current_user.id,
            goal_id=goal.id,
            start_date=month_start.isoformat(),
            end_date=user_now.date().isoformat(),
        )
        
        # Debug logging for month completions
        print(f"  Month query: {month_start.isoformat()} to {user_now.date().isoformat()}")
        print(f"  Month completions found: {len(month_completions)}")
        
        # Additional validation: ensure completions are actually in the current month
        current_month = user_now.month
        current_year = user_now.year
        valid_month_completions = []
        
        for completion in month_completions:
            if completion.completed:
                completion_date = datetime.fromisoformat(completion.date).date()
                completion_month = completion_date.month
                completion_year = completion_date.year
                
                print(f"    - {completion.date} (completed) -> month={completion_month}, year={completion_year}")
                
                # Only count if it's actually in the current month and year
                if completion_month == current_month and completion_year == current_year:
                    valid_month_completions.append(completion)
                    print(f"      -> VALID (in current month)")
                else:
                    print(f"      -> INVALID (not in current month)")
        
        month_count = len(valid_month_completions)
        
        goals_stats.append(
            GoalStatistics(
                goal=GoalPublic.model_validate(goal),
                total_completions=goal_total,
                completion_rate=goal_rate,
                current_streak=goal_streak["current_streak"],
                longest_streak=goal_streak["longest_streak"],
                this_week_completions=week_count,
                this_month_completions=month_count,
            )
        )
    
    return UserStatistics(
        total_goals=len(goals),
        active_goals=len(active_goals),
        total_completions=total_completions,
        overall_completion_rate=overall_completion_rate,
        current_streak=streak_data["current_streak"],
        longest_streak=streak_data["longest_streak"],
        goals_stats=goals_stats,
    )


@router.get("/progress-matrix", response_model=ProgressMatrix)
def get_progress_matrix(
    session: SessionDep,
    current_user: CurrentUser,
    days: int = Query(30, description="Number of days to include", ge=1, le=90),
    view_mode: str = Query("daily", description="View mode: 'daily' or 'weekly'"),
) -> Any:
    """
    Get progress matrix data with goals as rows and days/weeks as columns.
    """
    # Calculate date range
    end_date = datetime.now(timezone.utc).date()
    start_date = end_date - timedelta(days=days)
    
    # Get user's active goals
    goals = crud.get_goals_by_user(session=session, user_id=current_user.id)
    active_goals = [g for g in goals if g.is_active]
    
    # Get completions for the date range
    completions = crud.get_habit_completions_by_user(
        session=session,
        user_id=current_user.id,
        start_date=start_date.isoformat(),
        end_date=end_date.isoformat(),
    )
    
    # Create completion map: {goal_id: {date: completion}}
    completion_map = {}
    for completion in completions:
        goal_id = str(completion.goal_id)
        if goal_id not in completion_map:
            completion_map[goal_id] = {}
        completion_map[goal_id][completion.date] = completion
    
    # Generate column headers based on view mode
    columns = []
    if view_mode == "weekly":
        # Group by weeks
        current_date = start_date
        while current_date <= end_date:
            week_start = current_date - timedelta(days=current_date.weekday())
            week_end = min(week_start + timedelta(days=6), end_date)
            columns.append({
                "label": f"{week_start.strftime('%m/%d')} - {week_end.strftime('%m/%d')}",
                "start_date": week_start.isoformat(),
                "end_date": week_end.isoformat(),
            })
            current_date = week_end + timedelta(days=1)
    else:
        # Daily view
        current_date = start_date
        while current_date <= end_date:
            columns.append({
                "label": current_date.strftime("%m/%d"),
                "date": current_date.isoformat(),
            })
            current_date += timedelta(days=1)
    
    # Create goal progress rows
    goal_rows = []
    for goal in active_goals:
        goal_id = str(goal.id)
        goal_completions = completion_map.get(goal_id, {})
        
        # Create completion data for each column
        completion_data = []
        for column in columns:
            if view_mode == "weekly":
                # For weekly view, check if goal was completed any day in the week
                week_completions = []
                week_start = datetime.fromisoformat(column["start_date"]).date()
                week_end = datetime.fromisoformat(column["end_date"]).date()
                
                current_week_date = week_start
                while current_week_date <= week_end:
                    date_str = current_week_date.isoformat()
                    if date_str in goal_completions:
                        week_completions.append(goal_completions[date_str])
                    current_week_date += timedelta(days=1)
                
                # Calculate weekly completion status
                completed_count = len([c for c in week_completions if c.completed])
                completion_data.append({
                    "completed": completed_count > 0,
                    "count": completed_count,
                })
            else:
                # Daily view
                date_str = column["date"]
                completion = goal_completions.get(date_str)
                completion_data.append({
                    "completed": completion.completed if completion else False,
                    "count": 1 if completion and completion.completed else 0,
                })
        
        goal_rows.append(
            GoalProgressRow(
                goal=GoalPublic.model_validate(goal),
                completions=completion_data,
            )
        )
    
    return ProgressMatrix(
        columns=columns,
        goals=goal_rows,
        view_mode=view_mode,
        date_range={
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
        },
    )
