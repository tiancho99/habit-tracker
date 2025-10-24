from fastapi import APIRouter

from app.api.routes import login, private, users, goals, goal_categories, habit_completions, dashboard, utils
from app.core.config import settings

api_router = APIRouter()
api_router.include_router(login.router)
api_router.include_router(users.router)

# Habit Tracker routes
api_router.include_router(goals.router)
api_router.include_router(goal_categories.router)
api_router.include_router(habit_completions.router)
api_router.include_router(dashboard.router)
api_router.include_router(utils.router)

if settings.ENVIRONMENT == "local":
    api_router.include_router(private.router)
