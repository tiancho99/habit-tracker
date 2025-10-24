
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
    GoalCategory,
    GoalCategoryCreate,
    GoalCategoryUpdate,
    GoalCategoryPublic,
    GoalCategoriesPublic,
    Message,
)

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("/", response_model=GoalCategoriesPublic)
def read_goal_categories(
    session: SessionDep, current_user: CurrentUser, skip: int = 0, limit: int = 100
) -> Any:
    """
    Retrieve goal categories for the current user.
    """
    categories = crud.get_goal_categories_by_user(
        session=session, user_id=current_user.id, skip=skip, limit=limit
    )
    return GoalCategoriesPublic(data=categories, count=len(categories))


@router.post("/", response_model=GoalCategoryPublic)
def create_goal_category(
    *, session: SessionDep, current_user: CurrentUser, category_in: GoalCategoryCreate
) -> Any:
    """
    Create new goal category.
    """
    category = crud.create_goal_category(
        session=session, category_in=category_in, user_id=current_user.id
    )
    return category


@router.get("/{id}", response_model=GoalCategoryPublic)
def read_goal_category(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Any:
    """
    Get goal category by ID.
    """
    statement = select(GoalCategory).where(GoalCategory.id == id)
    category = session.exec(statement).first()
    if not category:
        raise HTTPException(status_code=404, detail="Goal category not found")
    if not current_user.is_superuser and (category.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    return category


@router.put("/{id}", response_model=GoalCategoryPublic)
def update_goal_category(
    *, 
    session: SessionDep, 
    current_user: CurrentUser, 
    id: uuid.UUID, 
    category_in: GoalCategoryUpdate
) -> Any:
    """
    Update a goal category.
    """
    statement = select(GoalCategory).where(GoalCategory.id == id)
    category = session.exec(statement).first()
    if not category:
        raise HTTPException(status_code=404, detail="Goal category not found")
    if not current_user.is_superuser and (category.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    updated_category = crud.update_goal_category(
        session=session, db_category=category, category_in=category_in
    )
    return updated_category


@router.delete("/{id}")
def delete_goal_category(
    session: SessionDep, current_user: CurrentUser, id: uuid.UUID
) -> Message:
    """
    Delete a goal category.
    """
    statement = select(GoalCategory).where(GoalCategory.id == id)
    category = session.exec(statement).first()
    if not category:
        raise HTTPException(status_code=404, detail="Goal category not found")
    if not current_user.is_superuser and (category.user_id != current_user.id):
        raise HTTPException(status_code=400, detail="Not enough permissions")
    
    crud.delete_goal_category(session=session, category=category)
    return Message(message="Goal category deleted successfully")
