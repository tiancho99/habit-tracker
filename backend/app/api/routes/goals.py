
import uuid
from typing import Any

from fastapi import APIRouter, HTTPException, Depends
from sqlmodel import Session, select

from app.api.deps import (
    CurrentUser,
    SessionDep,
    get_current_active_superuser,
)
from app import crud
from app.models import (
    Goal,
    GoalCreate,
    GoalUpdate,
    GoalPublic,
    GoalsPublic,
    Message,
    HabitCompletion,
    HabitCompletionCreate,
    HabitCompletionPublic,
    HabitCompletionsPublic,
)

router = APIRouter(prefix="/goals", tags=["goals"])


@router.get("/", response_model=GoalsPublic)
def read_goals(
    session: SessionDep, 
    current_user: CurrentUser, 
    skip: int = 0, 
    limit: int = 100,
    category_id: uuid.UUID | None = None,
    is_active: bool | None = None,
) -> Any:
    """
    Retrieve goals for the current user.
    """
    goals = crud.get_goals_by_user(
        session=session, 
        user_id=current_user.id, 
        skip=skip, 
        limit=limit,
        category_id=category_id,
        is_active=is_active
    )
    return GoalsPublic(data=goals, count=len(goals))


@router.post("/", response_model=GoalPublic)
def create_goal(*, session: SessionDep, current_user: CurrentUser, goal_in: GoalCreate) -> Any:
    """
    Create new goal.
    """
    goal = crud.create_goal(session=session, goal_in=goal_in, user_id=current_user.id)
    return goal


@router.get("/{id}", response_model=GoalPublic)
def read_goal(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Any:
    """
    Get goal by ID.
    """
    statement = select(Goal).where(Goal.id == id)
    goal = session.exec(statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if not current_user.is_superuser and (goal.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    return goal


@router.put("/{id}", response_model=GoalPublic)
def update_goal(
    *, session: SessionDep, current_user: CurrentUser, id: uuid.UUID, goal_in: GoalUpdate
) -> Any:
    """
    Update a goal.
    """
    statement = select(Goal).where(Goal.id == id)
    goal = session.exec(statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if not current_user.is_superuser and (goal.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    updated_goal = crud.update_goal(session=session, db_goal=goal, goal_in=goal_in)
    return updated_goal


@router.delete("/{id}")
def delete_goal(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Message:
    """
    Delete a goal.
    """
    statement = select(Goal).where(Goal.id == id)
    goal = session.exec(statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if not current_user.is_superuser and (goal.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    crud.delete_goal(session=session, goal=goal)
    return Message(message="Goal deleted successfully")


@router.get("/{id}/statistics")
def get_goal_statistics(
    session: SessionDep, current_user: CurrentUser, id: uuid.UUID
) -> Any:
    """
    Get statistics for a specific goal.
    """
    statement = select(Goal).where(Goal.id == id)
    goal = session.exec(statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if not current_user.is_superuser and (goal.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    streak_data = crud.get_user_streak(session=session, user_id=current_user.id, goal_id=id)
    completion_rate = crud.get_completion_rate_from_first_completion(session=session, user_id=current_user.id, goal_id=id)
    
    return {
        "goal": goal,
        "current_streak": streak_data["current_streak"],
        "longest_streak": streak_data["longest_streak"],
        "completion_rate": completion_rate,
    }


@router.get("/{id}/completions", response_model=HabitCompletionsPublic)
def read_goal_completions(
    session: SessionDep, 
    current_user: CurrentUser, 
    id: uuid.UUID,
    skip: int = 0, 
    limit: int = 100
) -> Any:
    """
    Get completions for a specific goal.
    """
    statement = select(Goal).where(Goal.id == id)
    goal = session.exec(statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if not current_user.is_superuser and (goal.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    completions = crud.get_completions_by_goal(
        session=session, 
        goal_id=id, 
        skip=skip, 
        limit=limit
    )
    return HabitCompletionsPublic(data=completions, count=len(completions))


@router.post("/{id}/completions", response_model=HabitCompletionPublic)
def create_goal_completion(
    *, 
    session: SessionDep, 
    current_user: CurrentUser, 
    id: uuid.UUID,
    completion_in: HabitCompletionCreate
) -> Any:
    """
    Create a completion for a specific goal.
    """
    statement = select(Goal).where(Goal.id == id)
    goal = session.exec(statement).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if not current_user.is_superuser and (goal.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    completion = crud.create_habit_completion(
        session=session, 
        completion_in=completion_in, 
        user_id=current_user.id,
        goal_id=id
    )
    return completion
