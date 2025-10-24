import uuid
from typing import Any
from datetime import datetime, timedelta

from sqlmodel import Session, select, and_, or_

from app.core.security import get_password_hash, verify_password
from app.models import (
    Item, ItemCreate, User, UserCreate, UserUpdate,
    Goal, GoalCreate, GoalUpdate,
    GoalCategory, GoalCategoryCreate, GoalCategoryUpdate,
    HabitCompletion, HabitCompletionCreate, HabitCompletionUpdate
)


def create_user(*, session: Session, user_create: UserCreate) -> User:
    db_obj = User.model_validate(
        user_create, update={"hashed_password": get_password_hash(user_create.password)}
    )
    session.add(db_obj)
    session.commit()
    session.refresh(db_obj)
    return db_obj


def update_user(*, session: Session, db_user: User, user_in: UserUpdate) -> Any:
    user_data = user_in.model_dump(exclude_unset=True)
    extra_data = {}
    if "password" in user_data:
        password = user_data["password"]
        hashed_password = get_password_hash(password)
        extra_data["hashed_password"] = hashed_password
    db_user.sqlmodel_update(user_data, update=extra_data)
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user


def get_user_by_email(*, session: Session, email: str) -> User | None:
    statement = select(User).where(User.email == email)
    session_user = session.exec(statement).first()
    return session_user


def authenticate(*, session: Session, email: str, password: str) -> User | None:
    db_user = get_user_by_email(session=session, email=email)
    if not db_user:
        return None
    if not verify_password(password, db_user.hashed_password):
        return None
    return db_user


def create_item(*, session: Session, item_in: ItemCreate, owner_id: uuid.UUID) -> Item:
    db_item = Item.model_validate(item_in, update={"owner_id": owner_id})
    session.add(db_item)
    session.commit()
    session.refresh(db_item)
    return db_item


# Goal Category CRUD operations
def create_goal_category(
    *, session: Session, category_in: GoalCategoryCreate, user_id: uuid.UUID
) -> GoalCategory:
    db_category = GoalCategory.model_validate(category_in, update={"user_id": user_id})
    session.add(db_category)
    session.commit()
    session.refresh(db_category)
    return db_category


def get_goal_categories_by_user(
    *, session: Session, user_id: uuid.UUID, skip: int = 0, limit: int = 100
) -> list[GoalCategory]:
    statement = select(GoalCategory).where(GoalCategory.user_id == user_id).offset(skip).limit(limit)
    return session.exec(statement).all()


def update_goal_category(
    *, session: Session, db_category: GoalCategory, category_in: GoalCategoryUpdate
) -> Any:
    category_data = category_in.model_dump(exclude_unset=True)
    db_category.sqlmodel_update(category_data)
    session.add(db_category)
    session.commit()
    session.refresh(db_category)
    return db_category


def delete_goal_category(*, session: Session, category: GoalCategory) -> None:
    session.delete(category)
    session.commit()


# Goal CRUD operations
def create_goal(*, session: Session, goal_in: GoalCreate, user_id: uuid.UUID) -> Goal:
    goal_data = goal_in.model_dump()
    goal_data["user_id"] = user_id
    goal_data["updated_at"] = datetime.utcnow().isoformat()
    db_goal = Goal.model_validate(goal_data)
    session.add(db_goal)
    session.commit()
    session.refresh(db_goal)
    return db_goal


def get_goals_by_user(
    *, session: Session, user_id: uuid.UUID, skip: int = 0, limit: int = 100,
    category_id: uuid.UUID | None = None, is_active: bool | None = None
) -> list[Goal]:
    statement = select(Goal).where(Goal.user_id == user_id)
    
    if category_id:
        statement = statement.where(Goal.category_id == category_id)
    
    if is_active is not None:
        statement = statement.where(Goal.is_active == is_active)
    
    # Order by created_at to ensure consistent ordering
    statement = statement.order_by(Goal.created_at.asc())
    statement = statement.offset(skip).limit(limit)
    return session.exec(statement).all()


def update_goal(*, session: Session, db_goal: Goal, goal_in: GoalUpdate) -> Any:
    goal_data = goal_in.model_dump(exclude_unset=True)
    goal_data["updated_at"] = datetime.utcnow().isoformat()
    db_goal.sqlmodel_update(goal_data)
    session.add(db_goal)
    session.commit()
    session.refresh(db_goal)
    return db_goal


def delete_goal(*, session: Session, goal: Goal) -> None:
    session.delete(goal)
    session.commit()


# Habit Completion CRUD operations
def create_habit_completion(
    *, session: Session, completion_in: HabitCompletionCreate, user_id: uuid.UUID
) -> HabitCompletion:
    completion_data = completion_in.model_dump()
    completion_data["user_id"] = user_id
    completion_data["updated_at"] = datetime.utcnow().isoformat()
    db_completion = HabitCompletion.model_validate(completion_data)
    session.add(db_completion)
    session.commit()
    session.refresh(db_completion)
    return db_completion


def get_habit_completion_by_date(
    *, session: Session, goal_id: uuid.UUID, date: str
) -> HabitCompletion | None:
    statement = select(HabitCompletion).where(
        and_(HabitCompletion.goal_id == goal_id, HabitCompletion.date == date)
    )
    return session.exec(statement).first()


def get_habit_completions_by_user(
    *, session: Session, user_id: uuid.UUID, 
    start_date: str | None = None, end_date: str | None = None,
    goal_id: uuid.UUID | None = None
) -> list[HabitCompletion]:
    statement = select(HabitCompletion).where(HabitCompletion.user_id == user_id)
    
    if start_date:
        statement = statement.where(HabitCompletion.date >= start_date)
    
    if end_date:
        statement = statement.where(HabitCompletion.date <= end_date)
    
    if goal_id:
        statement = statement.where(HabitCompletion.goal_id == goal_id)
    
    return session.exec(statement).all()


def update_habit_completion(
    *, session: Session, db_completion: HabitCompletion, completion_in: HabitCompletionUpdate
) -> Any:
    completion_data = completion_in.model_dump(exclude_unset=True)
    completion_data["updated_at"] = datetime.utcnow().isoformat()
    db_completion.sqlmodel_update(completion_data)
    session.add(db_completion)
    session.commit()
    session.refresh(db_completion)
    return db_completion


def delete_habit_completion(*, session: Session, completion: HabitCompletion) -> None:
    session.delete(completion)
    session.commit()


# Statistics and Analytics
def get_user_streak(*, session: Session, user_id: uuid.UUID, goal_id: uuid.UUID | None = None) -> dict:
    """Calculate current and longest streak for a user or specific goal"""
    statement = select(HabitCompletion).where(HabitCompletion.user_id == user_id)
    
    if goal_id:
        statement = statement.where(HabitCompletion.goal_id == goal_id)
    
    statement = statement.where(HabitCompletion.completed == True).order_by(HabitCompletion.date)
    completions = session.exec(statement).all()
    
    if not completions:
        return {"current_streak": 0, "longest_streak": 0}
    
    # Calculate streaks
    current_streak = 0
    longest_streak = 0
    temp_streak = 0
    
    dates = [datetime.fromisoformat(c.date).date() for c in completions]
    today = datetime.utcnow().date()
    
    # Calculate current streak (backwards from today)
    current_date = today
    for i in range(len(dates)):
        if current_date in dates:
            current_streak += 1
            current_date -= timedelta(days=1)
        else:
            break
    
    # Calculate longest streak
    if len(dates) > 0:
        temp_streak = 1
        longest_streak = 1
        
        for i in range(1, len(dates)):
            if (dates[i] - dates[i-1]).days == 1:
                temp_streak += 1
                longest_streak = max(longest_streak, temp_streak)
            else:
                temp_streak = 1
    
    return {"current_streak": current_streak, "longest_streak": longest_streak}


def get_first_completion_date(
    *, session: Session, user_id: uuid.UUID, goal_id: uuid.UUID | None = None
) -> str | None:
    """Get the first completion date for a user or specific goal"""
    statement = select(HabitCompletion).where(
        and_(
            HabitCompletion.user_id == user_id,
            HabitCompletion.completed == True
        )
    )
    
    if goal_id:
        statement = statement.where(HabitCompletion.goal_id == goal_id)
    
    statement = statement.order_by(HabitCompletion.date)
    first_completion = session.exec(statement).first()
    
    return first_completion.date if first_completion else None


def get_completion_rate(
    *, session: Session, user_id: uuid.UUID, goal_id: uuid.UUID | None = None,
    days: int = 30
) -> float:
    """Calculate completion rate for the last N days"""
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days)
    
    statement = select(HabitCompletion).where(
        and_(
            HabitCompletion.user_id == user_id,
            HabitCompletion.date >= start_date.isoformat(),
            HabitCompletion.date <= end_date.isoformat()
        )
    )
    
    if goal_id:
        statement = statement.where(HabitCompletion.goal_id == goal_id)
    
    completions = session.exec(statement).all()
    
    if not completions:
        return 0.0
    
    completed = len([c for c in completions if c.completed])
    total = len(completions)
    
    return (completed / total) * 100 if total > 0 else 0.0


def get_completion_rate_from_first_completion(
    *, session: Session, user_id: uuid.UUID, goal_id: uuid.UUID | None = None
) -> float:
    """Calculate completion rate based on average weekly completion against target count"""
    # Get the first completion date
    first_completion_date = get_first_completion_date(
        session=session, user_id=user_id, goal_id=goal_id
    )
    
    if not first_completion_date:
        return 0.0
    
    # Calculate days from first completion to today
    first_date = datetime.fromisoformat(first_completion_date).date()
    today = datetime.utcnow().date()
    total_days = (today - first_date).days + 1  # +1 to include both start and end dates
    
    # Get all completions from first completion date to today
    statement = select(HabitCompletion).where(
        and_(
            HabitCompletion.user_id == user_id,
            HabitCompletion.date >= first_completion_date,
            HabitCompletion.date <= today.isoformat()
        )
    )
    
    if goal_id:
        statement = statement.where(HabitCompletion.goal_id == goal_id)
    
    completions = session.exec(statement).all()
    
    if not completions:
        return 0.0
    
    # If we have a specific goal, get its frequency and target_count
    if goal_id:
        goal_statement = select(Goal).where(Goal.id == goal_id)
        goal = session.exec(goal_statement).first()
        if not goal:
            return 0.0
        
        frequency = goal.frequency
        target_count = goal.target_count
        
        # Calculate number of weeks from first completion to today
        weeks = (total_days + 6) // 7  # Round up to include partial weeks
        
        if weeks == 0:
            return 0.0
        
        # Count actual completions
        actual_completions = len([c for c in completions if c.completed])
        
        # Calculate average weekly completion
        average_weekly_completion = actual_completions / weeks
        
        # Calculate completion rate based on target count
        if frequency == "daily":
            # For daily goals, target_count is per day, so weekly target is 7 * target_count
            weekly_target = 7 * target_count
        elif frequency == "weekly":
            # For weekly goals, target_count is per week
            weekly_target = target_count
        else:
            # Default to daily if frequency is unknown
            weekly_target = 7 * target_count
        
        return (average_weekly_completion / weekly_target) * 100 if weekly_target > 0 else 0.0
    
    else:
        # For overall user statistics, we need to consider all goals
        # Get all user's goals
        goals_statement = select(Goal).where(Goal.user_id == user_id)
        goals = session.exec(goals_statement).all()
        
        if not goals:
            return 0.0
        
        # Calculate number of weeks from first completion to today
        weeks = (total_days + 6) // 7
        
        if weeks == 0:
            return 0.0
        
        total_weekly_target = 0
        total_actual_completions = 0
        
        for goal in goals:
            # Get completions for this specific goal
            goal_completions = [c for c in completions if str(c.goal_id) == str(goal.id)]
            goal_actual = len([c for c in goal_completions if c.completed])
            
            # Calculate weekly target for this goal
            if goal.frequency == "daily":
                goal_weekly_target = 7 * goal.target_count
            elif goal.frequency == "weekly":
                goal_weekly_target = goal.target_count
            else:
                goal_weekly_target = 7 * goal.target_count
            
            total_weekly_target += goal_weekly_target
            total_actual_completions += goal_actual
        
        # Calculate average weekly completion across all goals
        average_weekly_completion = total_actual_completions / weeks
        
        return (average_weekly_completion / total_weekly_target) * 100 if total_weekly_target > 0 else 0.0
