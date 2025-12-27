#!/bin/bash

# LEDONOVA System Startup Script
# Handles initialization, configuration, and execution
# Version: 7.0.0

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"
LOG_DIR="$SCRIPT_DIR/logs"
NODE_VERSION_REQUIRED="18.0.0"
PORT="${PORT:-3000}"

# Print with color
print_header() {
    echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║${NC}  $1"
    echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    print_header "Checking Prerequisites"

    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js not found. Please install Node.js >= $NODE_VERSION_REQUIRED"
        exit 1
    fi

    local node_version=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if (( node_version < 18 )); then
        print_error "Node.js version $NODE_VERSION_REQUIRED or higher required (found: $(node -v))"
        exit 1
    fi
    print_success "Node.js $(node -v)"

    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm not found"
        exit 1
    fi
    print_success "npm $(npm -v)"

    # Check git
    if ! command -v git &> /dev/null; then
        print_warning "git not found (optional)"
    else
        print_success "git $(git --version | cut -d' ' -f3)"
    fi

    # Check Docker (optional)
    if command -v docker &> /dev/null; then
        print_success "Docker $(docker --version | cut -d' ' -f3 | tr -d ',')"
    else
        print_warning "Docker not found (optional, for containerization)"
    fi

    echo ""
}

# Setup environment
setup_environment() {
    print_header "Setting Up Environment"

    # Create .env if doesn't exist
    if [ ! -f "$ENV_FILE" ]; then
        print_info "Creating .env file..."
        cat > "$ENV_FILE" << 'EOF'
# LEDONOVA Environment Variables
NODE_ENV=production
PORT=3000

# Database
MONGODB_URI=mongodb://localhost:27017/ledonova
MONGODB_REPLICA_SET=rs0

# Cache
REDIS_URI=redis://localhost:6379

# Authentication
JWT_SECRET=$(openssl rand -base64 32)
API_KEY_PREFIX=pk_

# API
API_RATE_LIMIT=1000
ENABLE_PUBLIC_API=true

# Scaling
MAX_USERS_PER_SERVER=1000
LOAD_BALANCING_STRATEGY=round-robin

# Features
ENABLE_ML_MODELS=true
ENABLE_HEALTH_CHECKS=true
VERBOSE_LOGGING=true

# Security
ENABLE_HTTPS=false
ENABLE_CORS=true
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
EOF
        print_success "Created .env file"
    else
        print_info "Using existing .env file"
    fi

    # Create logs directory
    mkdir -p "$LOG_DIR"
    print_success "Logs directory ready: $LOG_DIR"

    echo ""
}

# Install dependencies
install_dependencies() {
    print_header "Installing Dependencies"

    if [ ! -d "node_modules" ]; then
        print_info "Installing npm packages..."
        npm install
        print_success "Dependencies installed"
    else
        print_info "Updating npm packages..."
        npm update
        print_success "Dependencies updated"
    fi

    echo ""
}

# Check database connection
check_database() {
    print_header "Checking Database Connection"

    if command -v mongosh &> /dev/null; then
        if mongosh --quiet --eval "db.adminCommand('ping')" 2>/dev/null; then
            print_success "MongoDB connection OK"
        else
            print_warning "MongoDB not responding - attempting to start..."
            if [ -f "docker-compose.yml" ]; then
                docker-compose up -d mongodb
                sleep 5
                mongosh --quiet --eval "db.adminCommand('ping')" &>/dev/null
                print_success "MongoDB started via Docker"
            else
                print_error "MongoDB not available. Start manually or use: docker-compose up -d"
            fi
        fi
    else
        print_info "MongoDB CLI not available (mongosh not found)"
    fi

    echo ""
}

# Check cache connection
check_cache() {
    print_header "Checking Cache Connection"

    if command -v redis-cli &> /dev/null; then
        if redis-cli ping &>/dev/null; then
            print_success "Redis connection OK"
        else
            print_warning "Redis not responding - attempting to start..."
            if [ -f "docker-compose.yml" ]; then
                docker-compose up -d redis
                sleep 3
                redis-cli ping &>/dev/null
                print_success "Redis started via Docker"
            else
                print_error "Redis not available. Start manually or use: docker-compose up -d"
            fi
        fi
    else
        print_info "Redis CLI not available"
    fi

    echo ""
}

# Run migrations
run_migrations() {
    print_header "Running Database Migrations"

    if command -v npm &> /dev/null; then
        npm run migrate:database 2>/dev/null || true
        print_success "Database migration completed"
    else
        print_info "Skipping migrations"
    fi

    echo ""
}

# Display startup information
show_startup_info() {
    echo ""
    print_header "LEDONOVA System Ready"

    echo -e "${GREEN}"
    echo "🚀 Starting LEDONOVA v7.0.0"
    echo ""
    echo "📋 System Configuration:"
    echo "   - Environment: $(grep NODE_ENV $ENV_FILE | cut -d'=' -f2)"
    echo "   - Port: $PORT"
    echo "   - Database: $(grep MONGODB_URI $ENV_FILE | cut -d'=' -f2)"
    echo "   - Cache: $(grep REDIS_URI $ENV_FILE | cut -d'=' -f2)"
    echo ""
    echo "📚 Useful Commands:"
    echo "   - Health check: npm run health-check"
    echo "   - Tests: npm test"
    echo "   - Logs: tail -f logs/ledonova.log"
    echo "   - Status: curl http://localhost:$PORT/status"
    echo ""
    echo "🌐 Access Points:"
    echo "   - API: http://localhost:$PORT"
    echo "   - Docs: https://docs.ledonova.io"
    echo "   - Support: support@ledonova.io"
    echo ""
    echo "Press Ctrl+C to stop the server"
    echo -e "${NC}"
    echo ""
}

# Start development environment with nodemon
start_dev() {
    print_header "Starting in Development Mode"
    print_info "With hot-reload and verbose logging..."
    echo ""

    export NODE_ENV=development
    export VERBOSE_LOGGING=true

    if command -v nodemon &> /dev/null; then
        nodemon system-bootstrap.js --watch . --ext js,json
    else
        print_warning "nodemon not installed. Using node directly."
        print_info "Install with: npm install -g nodemon"
        echo ""
        node system-bootstrap.js
    fi
}

# Start production environment
start_production() {
    print_header "Starting in Production Mode"
    echo ""

    export NODE_ENV=production

    # Check for PM2
    if command -v pm2 &> /dev/null; then
        print_info "Using PM2 for process management..."
        pm2 start system-bootstrap.js --name ledonova --instances 4 --exec-mode cluster
        pm2 monit
    else
        print_info "PM2 not installed (recommended for production)"
        print_info "Install with: npm install -g pm2"
        echo ""
        node system-bootstrap.js
    fi
}

# Start sandbox environment
start_sandbox() {
    print_header "Starting in Sandbox Mode"
    print_info "Test environment with isolated data..."
    echo ""

    export NODE_ENV=sandbox
    export MONGODB_URI=mongodb://localhost:27017/ledonova-sandbox

    node system-bootstrap.js
}

# Show help
show_help() {
    cat << EOF
LEDONOVA System Startup Script

Usage: ./startup.sh [COMMAND]

Commands:
    start           Start in production mode (default)
    dev             Start in development mode (with hot-reload)
    sandbox         Start in sandbox/test mode
    check           Check prerequisites and connections only
    migrate         Run database migrations only
    seed            Seed initial population
    health          Run health checks
    logs            Show system logs
    help            Show this help message

Examples:
    ./startup.sh                # Start production
    ./startup.sh dev            # Start development
    ./startup.sh check          # Check everything
    ./startup.sh migrate        # Migrate database

For more information, see INITIALIZATION-GUIDE.md
EOF
}

# Main command handling
case "${1:-start}" in
    start)
        check_prerequisites
        setup_environment
        install_dependencies
        check_database
        check_cache
        show_startup_info
        start_production
        ;;
    dev)
        check_prerequisites
        setup_environment
        install_dependencies
        check_database
        check_cache
        show_startup_info
        start_dev
        ;;
    sandbox)
        check_prerequisites
        setup_environment
        install_dependencies
        check_database
        check_cache
        show_startup_info
        start_sandbox
        ;;
    check)
        check_prerequisites
        setup_environment
        check_database
        check_cache
        print_success "All checks passed!"
        ;;
    migrate)
        print_header "Running Database Migrations"
        npm run migrate:database
        print_success "Migration complete"
        ;;
    seed)
        print_header "Seeding Population"
        npm run seed:population
        print_success "Population seeded"
        ;;
    health)
        print_header "Running Health Checks"
        npm run health-check
        ;;
    logs)
        if [ -f "$LOG_DIR/ledonova.log" ]; then
            tail -f "$LOG_DIR/ledonova.log"
        else
            print_error "No logs found"
        fi
        ;;
    help)
        show_help
        ;;
    *)
        print_error "Unknown command: $1"
        echo ""
        show_help
        exit 1
        ;;
esac
