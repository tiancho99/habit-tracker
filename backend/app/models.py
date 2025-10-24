import uuid

from pydantic import EmailStr
from sqlmodel import Field, Relationship, SQLModel


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=40)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=40)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(UserBase):
    email: EmailStr | None = Field(default=None, max_length=255)  # type: ignore
    password: str | None = Field(default=None, min_length=8, max_length=40)


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=40)
    new_password: str = Field(min_length=8, max_length=40)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    items: list["Item"] = Relationship(back_populates="owner", cascade_delete=True)
    goals: list["Goal"] = Relationship(back_populates="user", cascade_delete=True)
    goal_categories: list["GoalCategory"] = Relationship(back_populates="user", cascade_delete=True)
    habit_completions: list["HabitCompletion"] = Relationship(back_populates="user", cascade_delete=True)


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(ItemBase):
    title: str | None = Field(default=None, min_length=1, max_length=255)  # type: ignore


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=40)


# Habit Tracker Models

# Shared properties for Goal Categories
class GoalCategoryBase(SQLModel):
    name: str = Field(min_length=1, max_length=100)
    color: str = Field(default="#4CAF50", max_length=7)  # hex color code
    description: str | None = Field(default=None, max_length=255)


class GoalCategoryCreate(GoalCategoryBase):
    pass


class GoalCategoryUpdate(GoalCategoryBase):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    color: str | None = Field(default=None, max_length=7)


# Database model for Goal Categories
class GoalCategory(GoalCategoryBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="user.id", nullable=False, ondelete="CASCADE")
    created_at: str = Field(default_factory=lambda: __import__("datetime").datetime.utcnow().isoformat())
    
    # Relationships
    user: User | None = Relationship(back_populates="goal_categories")
    goals: list["Goal"] = Relationship(back_populates="category", cascade_delete=True)


class GoalCategoryPublic(GoalCategoryBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: str


class GoalCategoriesPublic(SQLModel):
    data: list[GoalCategoryPublic]
    count: int


# Shared properties for Goals/Habits
class GoalBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=500)
    frequency: str = Field(default="daily")  # "daily" or "weekly"
    is_active: bool = Field(default=True)
    target_count: int = Field(default=1)  # How many times per day/week


class GoalCreate(GoalBase):
    category_id: uuid.UUID | None = Field(default=None)


class GoalUpdate(GoalBase):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    category_id: uuid.UUID | None = Field(default=None)


# Database model for Goals
class Goal(GoalBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="user.id", nullable=False, ondelete="CASCADE")
    category_id: uuid.UUID | None = Field(
        foreign_key="goalcategory.id", nullable=True, ondelete="SET NULL"
    )
    created_at: str = Field(default_factory=lambda: __import__("datetime").datetime.utcnow().isoformat())
    updated_at: str = Field(default_factory=lambda: __import__("datetime").datetime.utcnow().isoformat())
    
    # Relationships
    user: User | None = Relationship(back_populates="goals")
    category: GoalCategory | None = Relationship(back_populates="goals")
    completions: list["HabitCompletion"] = Relationship(back_populates="goal", cascade_delete=True)


class GoalPublic(GoalBase):
    id: uuid.UUID
    user_id: uuid.UUID
    category_id: uuid.UUID | None
    created_at: str
    updated_at: str
    category: GoalCategoryPublic | None = None


class GoalsPublic(SQLModel):
    data: list[GoalPublic]
    count: int


# Shared properties for Habit Completions
class HabitCompletionBase(SQLModel):
    date: str  # ISO date string (YYYY-MM-DD)
    completed: bool = Field(default=False)
    notes: str | None = Field(default=None, max_length=500)


class HabitCompletionCreate(HabitCompletionBase):
    goal_id: uuid.UUID


class HabitCompletionUpdate(SQLModel):
    completed: bool | None = Field(default=None)
    notes: str | None = Field(default=None, max_length=500)


# Database model for Habit Completions
class HabitCompletion(HabitCompletionBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    goal_id: uuid.UUID = Field(foreign_key="goal.id", nullable=False, ondelete="CASCADE")
    user_id: uuid.UUID = Field(foreign_key="user.id", nullable=False, ondelete="CASCADE")
    created_at: str = Field(default_factory=lambda: __import__("datetime").datetime.utcnow().isoformat())
    updated_at: str = Field(default_factory=lambda: __import__("datetime").datetime.utcnow().isoformat())
    
    # Relationships
    goal: Goal | None = Relationship(back_populates="completions")
    user: User | None = Relationship(back_populates="habit_completions")


class HabitCompletionPublic(HabitCompletionBase):
    id: uuid.UUID
    goal_id: uuid.UUID
    user_id: uuid.UUID
    created_at: str
    updated_at: str


class HabitCompletionsPublic(SQLModel):
    data: list[HabitCompletionPublic]
    count: int


# Activity Data for GitHub-like calendar
class ActivityData(SQLModel):
    date: str
    count: int
    goals: list[GoalPublic]


# Weekly Activity Data for weekly view
class WeeklyActivityData(SQLModel):
    week_start_date: str  # First day of the week (Monday)
    completed_days: int  # Number of completed days in this week
    total_days: int  # Total days in this week (usually 7)
    weekly_target: int  # Target count for this week (7 * target_count for daily goals, target_count for weekly goals)
    intensity: float  # completed_days / weekly_target
    goals: list[GoalPublic]


class GoalActivityRow(SQLModel):
    goal: GoalPublic
    daily_completions: list[ActivityData]  # One entry per day in the date range
    weekly_completions: list[WeeklyActivityData] | None = None  # One entry per week for weekly view


class UserActivityCalendar(SQLModel):
    user: UserPublic
    total_completions: int
    current_streak: int
    longest_streak: int
    activity_data: list[ActivityData]  # Keep for backward compatibility
    goal_rows: list[GoalActivityRow] | None = None  # New structure for multi-row view


class MultiUserDashboard(SQLModel):
    users: list[UserActivityCalendar]


# Statistics Models
class GoalStatistics(SQLModel):
    goal: GoalPublic
    total_completions: int
    completion_rate: float  # percentage
    current_streak: int
    longest_streak: int
    this_week_completions: int
    this_month_completions: int


class UserStatistics(SQLModel):
    total_goals: int
    active_goals: int
    total_completions: int
    overall_completion_rate: float
    current_streak: int
    longest_streak: int
    goals_stats: list[GoalStatistics]


# Progress Matrix Models
class CompletionData(SQLModel):
    completed: bool
    count: int  # number of completions for this period


class GoalProgressRow(SQLModel):
    goal: GoalPublic
    completions: list[CompletionData]


class ProgressMatrix(SQLModel):
    columns: list[dict]  # Column headers with date/week info
    goals: list[GoalProgressRow]
    view_mode: str  # "daily" or "weekly"
    date_range: dict  # start_date and end_date
