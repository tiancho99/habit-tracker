
#!/bin/bash

# Habit Tracker - Deployment Script
# This script sets up and runs the complete habit tracker application

set -e

echo "🎯 Habit Tracker Deployment Script"
echo "=================================="

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Installing Docker..."
        curl -fsSL https://get.docker.com -o get-docker.sh
        sudo sh get-docker.sh
        sudo usermod -aG docker $USER
        print_warning "Docker installed. Please log out and back in, then run this script again."
        exit 1
    fi
    
    if ! command -v docker compose &> /dev/null; then
        print_error "Docker Compose is not available. Please install Docker Compose v2."
        exit 1
    fi
    
    print_success "Docker and Docker Compose are available"
}

# Generate secure keys
generate_keys() {
    print_status "Generating secure keys..."
    
    if [[ -f .env ]]; then
        print_warning ".env file already exists. Backing up to .env.backup"
        cp .env .env.backup
    fi
    
    # Generate secret keys
    SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
    POSTGRES_PASSWORD=$(python3 -c "import secrets; print(secrets.token_urlsafe(16))")
    FIRST_SUPERUSER_PASSWORD=$(python3 -c "import secrets; print(secrets.token_urlsafe(12))")
    
    # Create .env file
    cat > .env << EOF
# Habit Tracker Configuration
# Generated on $(date)

# Security
SECRET_KEY=${SECRET_KEY}
FIRST_SUPERUSER=admin@example.com
FIRST_SUPERUSER_PASSWORD=${FIRST_SUPERUSER_PASSWORD}

# Database
POSTGRES_SERVER=db
POSTGRES_PORT=5432
POSTGRES_DB=habittracker
POSTGRES_USER=postgres
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}

# Project Configuration
PROJECT_NAME="Habit Tracker"
STACK_NAME=habittracker
DOMAIN=localhost

# Frontend
VITE_API_URL=http://localhost:8000

# Backend CORS
BACKEND_CORS_ORIGINS=["http://localhost:5173","http://localhost:3000"]

# Environment
ENVIRONMENT=local
EOF

    print_success "Generated .env file with secure credentials"
    echo "📝 Default superuser credentials:"
    echo "   Email: admin@example.com"
    echo "   Password: ${FIRST_SUPERUSER_PASSWORD}"
    echo ""
}

# Build and start services
start_services() {
    print_status "Building and starting services..."
    
    # Build and start all services
    docker compose up -d --build
    
    # Wait for services to be ready
    print_status "Waiting for services to start..."
    sleep 10
    
    # Check if services are running
    if docker compose ps | grep -q "Up"; then
        print_success "Services are starting up"
    else
        print_error "Failed to start services"
        docker compose logs
        exit 1
    fi
}

# Initialize database
init_database() {
    print_status "Initializing database..."
    
    # Wait for database to be ready
    print_status "Waiting for database to be ready..."
    sleep 15
    
    # Run database migrations
    print_status "Running database migrations..."
    docker compose exec backend alembic upgrade head
    
    # Initialize data
    print_status "Creating initial data..."
    docker compose exec backend python -m app.initial_data
    
    print_success "Database initialized successfully"
}

# Generate frontend API client
generate_client() {
    print_status "Generating frontend API client..."
    
    # Wait for backend to be ready
    sleep 5
    
    # Generate client
    docker compose exec frontend npm run generate-client || {
        print_warning "Automatic client generation failed. You may need to run it manually later."
    }
    
    print_success "API client generation attempted"
}

# Display access information
show_access_info() {
    print_success "🎉 Habit Tracker deployment complete!"
    echo ""
    echo "📍 Access Points:"
    echo "  Frontend Application: http://localhost:5173"
    echo "  Backend API: http://localhost:8000"
    echo "  API Documentation: http://localhost:8000/docs"
    echo "  Database Admin (Adminer): http://localhost:8080"
    echo ""
    echo "👤 Default Login:"
    echo "  Email: admin@example.com"
    echo "  Password: $(grep FIRST_SUPERUSER_PASSWORD .env | cut -d'=' -f2)"
    echo ""
    echo "🔧 Management Commands:"
    echo "  View logs: docker compose logs"
    echo "  Stop services: docker compose down"
    echo "  Restart: docker compose restart"
    echo "  Update: docker compose up -d --build"
    echo ""
}

# Health check
health_check() {
    print_status "Performing health check..."
    
    # Check frontend
    if curl -s http://localhost:5173 > /dev/null; then
        print_success "Frontend is responding"
    else
        print_warning "Frontend may not be ready yet"
    fi
    
    # Check backend
    if curl -s http://localhost:8000/docs > /dev/null; then
        print_success "Backend API is responding"
    else
        print_warning "Backend API may not be ready yet"
    fi
    
    # Check database
    if docker compose exec -T db pg_isready -U postgres > /dev/null 2>&1; then
        print_success "Database is ready"
    else
        print_warning "Database may not be ready yet"
    fi
}

# Cleanup function
cleanup() {
    print_status "Cleaning up temporary files..."
    rm -f get-docker.sh
}

# Main deployment flow
main() {
    echo "Starting deployment process..."
    echo ""
    
    # Change to script directory
    cd "$(dirname "$0")"
    
    # Check prerequisites
    check_docker
    
    # Generate configuration
    generate_keys
    
    # Start services
    start_services
    
    # Initialize database
    init_database
    
    # Generate API client
    generate_client
    
    # Health check
    sleep 10
    health_check
    
    # Show access information
    show_access_info
    
    # Cleanup
    cleanup
    
    print_success "Deployment completed successfully! 🚀"
}

# Error handling
trap 'print_error "Deployment failed. Check the logs above for details."' ERR

# Run main function
main "$@"
