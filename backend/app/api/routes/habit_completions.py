
import uuid
from typing import Any
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Query
from sqlmodel import Session, select

from app.api.deps import CurrentUser, SessionDep
from app import crud
from app.models import (
    HabitCompletion,
    HabitCompletionCreate,
    HabitCompletionUpdate,
    HabitCompletionPublic,
    HabitCompletionsPublic,
    Message,
    Goal,
)

router = APIRouter(prefix="/completions", tags=["completions"])


@router.get("/", response_model=HabitCompletionsPublic)
def read_habit_completions(
    session: SessionDep,
    current_user: CurrentUser,
    start_date: str | None = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: str | None = Query(None, description="End date (YYYY-MM-DD)"),
    goal_id: uuid.UUID | None = Query(None, description="Filter by goal ID"),
) -> Any:
    """
    Retrieve habit completions for the current user.
    """
    completions = crud.get_habit_completions_by_user(
        session=session,
        user_id=current_user.id,
        start_date=start_date,
        end_date=end_date,
        goal_id=goal_id,
    )
    return HabitCompletionsPublic(data=completions, count=len(completions))


@router.post("/", response_model=HabitCompletionPublic)
def create_habit_completion(
    *, session: SessionDep, current_user: CurrentUser, completion_in: HabitCompletionCreate
) -> Any:
    """
    Create or update habit completion for a specific date.
    """
    # Check if goal exists and belongs to current user
    goal_statement = select(Goal).where(Goal.id == completion_in.goal_id)
    goal = session.exec(goal_statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if goal.user_id != current_user.id:
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    # Check if completion already exists for this date
    existing_completion = crud.get_habit_completion_by_date(
        session=session, goal_id=completion_in.goal_id, date=completion_in.date
    )
    
    if existing_completion:
        # Update existing completion
        update_data = HabitCompletionUpdate(
            completed=completion_in.completed,
            notes=completion_in.notes,
        )
        completion = crud.update_habit_completion(
            session=session, db_completion=existing_completion, completion_in=update_data
        )
    else:
        # Create new completion
        completion = crud.create_habit_completion(
            session=session, completion_in=completion_in, user_id=current_user.id
        )
    
    return completion


@router.get("/{id}", response_model=HabitCompletionPublic)
def read_habit_completion(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Any:
    """
    Get habit completion by ID.
    """
    statement = select(HabitCompletion).where(HabitCompletion.id == id)
    completion = session.exec(statement).first()
    if not completion:
        raise HTTPException(status_code=404, detail="Habit completion not found")
    if completion.user_id != current_user.id:
        raise HTTPException(status_code=400, detail="Not enough permissions")
    return completion


@router.put("/{id}", response_model=HabitCompletionPublic)
def update_habit_completion(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    id: uuid.UUID,
    completion_in: HabitCompletionUpdate,
) -> Any:
    """
    Update a habit completion.
    """
    statement = select(HabitCompletion).where(HabitCompletion.id == id)
    completion = session.exec(statement).first()
    if not completion:
        raise HTTPException(status_code=404, detail="Habit completion not found")
    if completion.user_id != current_user.id:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    updated_completion = crud.update_habit_completion(
        session=session, db_completion=completion, completion_in=completion_in
    )
    return updated_completion


@router.delete("/{id}")
def delete_habit_completion(
    session: SessionDep, current_user: CurrentUser, id: uuid.UUID
) -> Message:
    """
    Delete a habit completion.
    """
    statement = select(HabitCompletion).where(HabitCompletion.id == id)
    completion = session.exec(statement).first()
    if not completion:
        raise HTTPException(status_code=404, detail="Habit completion not found")
    if completion.user_id != current_user.id:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    crud.delete_habit_completion(session=session, completion=completion)
    return Message(message="Habit completion deleted successfully")


@router.post("/toggle/{goal_id}")
def toggle_habit_completion(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    goal_id: uuid.UUID,
    date: str = Query(..., description="Date (YYYY-MM-DD)"),
) -> HabitCompletionPublic:
    """
    Toggle habit completion for a specific goal and date.
    """
    # Check if goal exists and belongs to current user
    goal_statement = select(Goal).where(Goal.id == goal_id)
    goal = session.exec(goal_statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if goal.user_id != current_user.id:
        raise HTTPException(status_code=400, detail="Not enough permissions")

    # Check if completion already exists for this date
    existing_completion = crud.get_habit_completion_by_date(
        session=session, goal_id=goal_id, date=date
    )

    print(f"Toggle request: goal_id={goal_id}, date={date}")
    print(f"Date type: {type(date)}")
    print(f"Date length: {len(date)}")
    print(f"Date repr: {repr(date)}")
    print(f"Existing completion: {existing_completion}")

    if existing_completion:
        # Toggle the completion status
        new_completed = not existing_completion.completed
        print(f"Updating: completed={new_completed}")
        
        update_data = HabitCompletionUpdate(
            completed=new_completed,
        )
        completion = crud.update_habit_completion(
            session=session, db_completion=existing_completion, completion_in=update_data
        )
    else:
        # Create new completion as completed
        print(f"Creating new: completed=True")
        completion_data = HabitCompletionCreate(
            goal_id=goal_id, date=date, completed=True
        )
        completion = crud.create_habit_completion(
            session=session, completion_in=completion_data, user_id=current_user.id
        )
    
    print(f"Result: completed={completion.completed}")
    print(f"Stored date: {completion.date}")
    print(f"Stored date type: {type(completion.date)}")
    print(f"Stored date repr: {repr(completion.date)}")

    return completion
