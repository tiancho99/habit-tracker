
# Habit Tracker - Full Stack Application

A comprehensive habit tracking web application built with FastAPI (backend) and React (frontend), featuring GitHub-like activity visualization, multi-user dashboards, goal management, and statistics tracking.

## Features

### 🎯 Core Features
- **GitHub-like Activity Calendar**: Visual representation of habit completions with color-coded intensity
- **Goal Management**: Create, edit, and manage daily/weekly habits with categories
- **Multi-user Dashboard**: View your progress and compare with other users
- **Statistics & Analytics**: Track streaks, completion rates, and progress over time
- **Responsive Design**: Works seamlessly on desktop and mobile devices

### 📊 Analytics
- Current and longest streaks calculation
- Completion rate tracking
- Weekly and monthly statistics
- Goal-specific performance metrics

### 👥 Multi-user Support
- Individual user dashboards
- Community activity overview
- Different color themes for each user
- Secure user authentication with JWT

## Technology Stack

### Backend
- **FastAPI**: Modern Python web framework
- **SQLModel**: SQL databases with Python types
- **PostgreSQL**: Primary database
- **Alembic**: Database migrations
- **JWT Authentication**: Secure user sessions

### Frontend
- **React 18**: Modern React with hooks
- **TypeScript**: Type-safe JavaScript
- **Chakra UI**: Modern component library
- **TanStack Router**: Type-safe routing
- **TanStack Query**: Data fetching and caching
- **Framer Motion**: Animations (ready for implementation)

## Project Structure

```
habit_tracker/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── goals.py                 # Goal CRUD operations
│   │   │       ├── goal_categories.py       # Category management
│   │   │       ├── habit_completions.py     # Completion tracking
│   │   │       └── dashboard.py            # Analytics & dashboards
│   │   ├── models.py                       # Database models
│   │   ├── crud.py                        # Database operations
│   │   └── alembic/                       # Database migrations
│   ├── pyproject.toml                     # Python dependencies
│   └── docker files...
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── Habits/
    │   │       ├── ActivityCalendar.tsx    # GitHub-like calendar
    │   │       ├── GoalsList.tsx          # Goals management
    │   │       ├── AddGoal.tsx            # Create new goals
    │   │       ├── EditGoal.tsx           # Edit existing goals
    │   │       ├── DeleteGoal.tsx         # Delete goals
    │   │       ├── StatisticsCard.tsx     # Metrics display
    │   │       └── MultiUserActivityGrid.tsx # Community view
    │   └── routes/
    │       └── _layout/
    │           ├── dashboard.tsx          # Main dashboard
    │           └── habits.tsx             # Habits management
    └── package.json                      # Node.js dependencies
```

## Database Models

### Core Models
1. **Goal**: Habit/goal definition with title, description, frequency (daily/weekly)
2. **GoalCategory**: Categorization system with custom colors
3. **HabitCompletion**: Daily completion records with intensity levels
4. **User**: Enhanced with habit tracking relationships

### Key Features
- UUID primary keys for security
- Cascade deletes for data integrity
- Date-based completion tracking
- Intensity levels (0-4) for GitHub-like visualization
- Category-based filtering and organization

## API Endpoints

### Goals Management
- `GET /api/v1/goals/` - List user's goals with filtering
- `POST /api/v1/goals/` - Create new goal
- `PUT /api/v1/goals/{id}` - Update goal
- `DELETE /api/v1/goals/{id}` - Delete goal
- `GET /api/v1/goals/{id}/statistics` - Goal-specific analytics

### Goal Categories
- `GET /api/v1/goal-categories/` - List categories
- `POST /api/v1/goal-categories/` - Create category
- `PUT /api/v1/goal-categories/{id}` - Update category
- `DELETE /api/v1/goal-categories/{id}` - Delete category

### Habit Completions
- `GET /api/v1/habit-completions/` - List completions with date filtering
- `POST /api/v1/habit-completions/` - Create/update completion
- `POST /api/v1/habit-completions/toggle/{goal_id}` - Quick toggle completion

### Dashboard & Analytics
- `GET /api/v1/dashboard/activity-calendar` - Personal activity data
- `GET /api/v1/dashboard/multi-user` - Community dashboard
- `GET /api/v1/dashboard/statistics` - Comprehensive user stats

## Installation & Deployment

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local frontend development)
- Python 3.11+ (for local backend development)

### Quick Start with Docker

1. **Clone and Setup**
   ```bash
   cd habit_tracker
   cp .env.example .env
   # Edit .env with your configuration
   ```

2. **Start Services**
   ```bash
   docker compose up -d --build
   ```

3. **Access Application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs
   - Database Admin: http://localhost:8080

### Development Setup

#### Backend Development
```bash
cd backend
pip install -r requirements.txt
alembic upgrade head
fastapi dev app/main.py
```

#### Frontend Development
```bash
cd frontend
npm install
npm run dev
```

## Key Components Explained

### ActivityCalendar Component
- GitHub-inspired contribution graph
- Color-coded intensity based on completion count
- Hover tooltips with detailed information
- Responsive design for mobile/desktop
- Support for different user color themes

### Multi-User Dashboard
- Current user displayed first with highlight
- Other users shown with distinct color themes
- Comparative statistics display
- Community engagement features

### Goal Management System
- Flexible frequency settings (daily/weekly)
- Category-based organization with custom colors
- Target count settings for multiple completions per day
- Active/inactive status management

### Statistics & Analytics
- Streak calculation algorithms
- Completion rate analysis
- Time-based filtering (weekly/monthly/yearly)
- Goal-specific performance metrics

## Customization Options

### Adding New Goal Frequencies
Extend the `frequency` field in the Goal model to support custom frequencies like "weekdays-only" or "twice-weekly".

### Custom Color Themes
The system supports custom color themes for categories and users. Colors are stored as hex codes in the database.

### Additional Analytics
The CRUD system is designed to support additional analytics like:
- Habit difficulty scoring
- Time-of-day tracking
- Mood correlation
- Weather impact analysis

## Security Features

- JWT-based authentication
- User-specific data isolation
- SQL injection protection via SQLModel
- CORS configuration for cross-origin requests
- Environment-based configuration management

## Performance Considerations

- Database indexes on frequently queried fields (user_id, date ranges)
- Efficient streak calculation algorithms
- Frontend data caching with TanStack Query
- Lazy loading of activity calendar data
- Responsive image optimization

## Future Enhancements

1. **Notifications**: Email/push notifications for missed habits
2. **Social Features**: Friend connections and habit sharing
3. **Advanced Analytics**: ML-based habit prediction and recommendations
4. **Mobile Apps**: React Native or native mobile applications
5. **Integrations**: Fitness trackers, calendar apps, weather data
6. **Gamification**: Achievement badges, leaderboards, challenges

## Contributing

This application follows the FastAPI project template patterns and is designed for easy extension and customization. Key areas for contribution:

1. Additional analytics and visualizations
2. New goal types and tracking methods
3. Enhanced mobile experience
4. Integration with third-party services
5. Performance optimizations

## License

MIT License - Feel free to use this project as a foundation for your own habit tracking applications.
