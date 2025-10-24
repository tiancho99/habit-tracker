
# Habit Tracker - Complete Setup Guide

This guide provides step-by-step instructions for setting up and running the Habit Tracker application.

## ✅ Completed Implementation

### Backend Features ✓
- **Database Models**: Complete SQLModel models for goals, categories, and completions
- **API Routes**: Full CRUD operations for all entities
- **Authentication**: JWT-based user authentication with role-based access
- **Analytics Engine**: Streak calculation, completion rates, and statistics
- **Database Migrations**: Alembic migration for habit tracker tables
- **Multi-user Support**: Community dashboard and user comparisons

### Frontend Features ✓
- **GitHub-like Activity Calendar**: Visual representation with color intensity
- **Goal Management**: Add, edit, delete goals with category support
- **Dashboard Interface**: Personal and multi-user dashboard views
- **Statistics Display**: Cards showing key metrics and progress
- **Responsive Design**: Mobile-friendly interface with Chakra UI
- **Navigation**: Updated sidebar with habit tracking sections

## 🚀 Deployment Instructions

### Option 1: Docker Compose (Recommended)

1. **Prerequisites**
   ```bash
   # Install Docker and Docker Compose
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   sudo usermod -aG docker $USER
   # Log out and back in for group changes
   ```

2. **Environment Setup**
   ```bash
   cd habit_tracker
   cp .env .env.local
   
   # Generate secure keys
   python -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(32))"
   python -c "import secrets; print('POSTGRES_PASSWORD=' + secrets.token_urlsafe(32))"
   
   # Update .env file with generated values
   ```

3. **Start Services**
   ```bash
   docker compose up -d --build
   ```

4. **Initialize Database**
   ```bash
   # Run migrations
   docker compose exec backend alembic upgrade head
   
   # Create superuser (optional)
   docker compose exec backend python -m app.initial_data
   ```

5. **Access Application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs
   - Adminer (DB): http://localhost:8080

### Option 2: Local Development

#### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -e .

# Setup PostgreSQL database
export DATABASE_URL="postgresql://user:pass@localhost/habitdb"
alembic upgrade head

# Run development server
fastapi dev app/main.py
```

#### Frontend Setup
```bash
cd frontend
npm install

# Generate API client from backend
npm run generate-client

# Start development server
npm run dev
```

## 🧪 Testing the Application

### 1. User Registration & Login
- Navigate to http://localhost:5173/signup
- Create a new account or use the default test account:
  - Email: admin@example.com
  - Password: (check .env file for FIRST_SUPERUSER_PASSWORD)

### 2. Goal Creation
- Go to "My Habits" section
- Click "Add Goal"
- Create sample goals:
  - "Take a 10-minute walk every weekday before working"
  - "Read for 30 minutes daily"
  - "Drink 8 glasses of water daily"

### 3. Habit Completion
- Mark habits as complete for different days
- Vary the intensity (0-4) to see color variations
- Check the activity calendar for visual feedback

### 4. Dashboard Features
- View personal statistics on the Dashboard
- Check the activity calendar visualization
- Compare with other users (if multiple accounts created)

### 5. Category Management
- Create goal categories with custom colors
- Organize goals by categories
- Filter goals by category

## 🔧 Configuration Options

### Environment Variables (.env)
```env
# Security
SECRET_KEY=your-secret-key-here
FIRST_SUPERUSER=admin@example.com
FIRST_SUPERUSER_PASSWORD=your-admin-password

# Database
POSTGRES_SERVER=localhost
POSTGRES_PORT=5432
POSTGRES_DB=habittracker
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your-db-password

# Frontend
VITE_API_URL=http://localhost:8000

# Email (optional)
SMTP_HOST=
SMTP_USER=
SMTP_PASSWORD=
EMAILS_FROM_EMAIL=
```

### Database Configuration
The application uses PostgreSQL with the following key tables:
- `user`: User accounts and authentication
- `goalcategory`: Habit categories with colors
- `goal`: Individual habits/goals
- `habitcompletion`: Daily completion records

### Frontend Configuration
- **API Base URL**: Configured via VITE_API_URL
- **Theme**: Chakra UI with dark/light mode support
- **Responsive Breakpoints**: Mobile-first design

## 📊 Data Models Overview

### Goal Model
```python
class Goal:
    title: str              # "Take a 10-minute walk"
    description: str        # Optional detailed description
    frequency: str          # "daily" or "weekly"
    target_count: int       # How many times per frequency
    is_active: bool         # Whether goal is currently active
    category_id: UUID       # Optional category reference
    user_id: UUID           # Owner of the goal
```

### Habit Completion Model
```python
class HabitCompletion:
    date: str              # ISO date string (YYYY-MM-DD)
    completed: bool        # Whether habit was completed
    intensity: int         # 0-4 scale for visual representation
    notes: str             # Optional completion notes
    goal_id: UUID          # Reference to goal
    user_id: UUID          # Reference to user
```

## 🎨 UI Components

### Activity Calendar
- **GitHub-style Grid**: 7 days x 52 weeks
- **Color Coding**: Intensity-based coloring
- **Interactive Tooltips**: Hover for details
- **Responsive Design**: Adapts to screen size

### Statistics Cards
- **Current Streak**: Consecutive days of completion
- **Completion Rate**: Percentage of successful days
- **Total Goals**: Active and inactive count
- **Monthly Progress**: Current month statistics

### Goal Management
- **CRUD Operations**: Create, read, update, delete
- **Category Filtering**: Filter by goal category
- **Quick Actions**: Toggle completion, edit, delete
- **Progress Tracking**: Visual progress bars

## 🔍 Troubleshooting

### Common Issues

1. **Database Connection Errors**
   ```bash
   # Check PostgreSQL is running
   docker compose ps
   
   # View logs
   docker compose logs db
   ```

2. **API Client Generation Issues**
   ```bash
   # Regenerate API client
   cd frontend
   npm run generate-client
   ```

3. **Port Conflicts**
   ```bash
   # Change ports in docker-compose.yml
   # Default ports: 5173 (frontend), 8000 (backend), 5432 (db)
   ```

4. **Permission Errors**
   ```bash
   # Fix Docker permissions
   sudo chown -R $USER:$USER .
   ```

### Development Tips

1. **Hot Reload**: Both frontend and backend support hot reloading
2. **API Documentation**: Available at http://localhost:8000/docs
3. **Database Admin**: Use Adminer at http://localhost:8080
4. **Logs**: Use `docker compose logs [service]` to debug

## 🚀 Production Deployment

### Docker Production Setup
```bash
# Use production docker-compose file
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Or use environment variables
export ENVIRONMENT=production
export DOMAIN=your-domain.com
docker compose up -d
```

### Environment Considerations
- Use strong secret keys in production
- Configure proper database backups
- Set up SSL/TLS certificates
- Configure monitoring and logging
- Use environment-specific configuration files

## 📈 Monitoring & Analytics

### Built-in Analytics
- User activity patterns
- Goal completion trends
- Streak analysis
- Community engagement metrics

### Extensibility
The system is designed to support additional analytics:
- Custom date ranges
- Goal difficulty scoring
- Habit correlation analysis
- Predictive modeling

## 🔒 Security Features

- **JWT Authentication**: Secure token-based auth
- **User Isolation**: Data is user-specific
- **SQL Injection Protection**: SQLModel parameterized queries
- **CORS Configuration**: Proper cross-origin handling
- **Environment Variables**: Secure configuration management

This completes the comprehensive setup guide for the Habit Tracker application. The system is production-ready and fully functional with all requested features implemented.
