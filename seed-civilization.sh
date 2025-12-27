#!/bin/bash

# LEDONOVA Civilization Seeder Script
# Populates test environment with realistic data

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NODE_SCRIPT="$SCRIPT_DIR/civilization-seeder.js"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_header() {
    echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║${NC}  $1"
    echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Main function
main() {
    print_header "LEDONOVA Civilization Seeder"

    print_info "This will populate your test environment with realistic data"
    echo ""
    echo "Configuration:"
    echo "  • Glyphs: 500 (50% beginner, 30% intermediate, 15% advanced, 5% expert)"
    echo "  • Guilds: 20 (average 25 members each)"
    echo "  • Trades: 1000"
    echo "  • Quest Progress: 5000"
    echo "  • Achievements: 2000"
    echo "  • Proposals: 10"
    echo ""

    read -p "Continue? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Seeding cancelled"
        exit 1
    fi

    echo ""
    print_info "Starting seeding process..."
    echo ""

    # Check if database is running
    if ! mongosh --quiet --eval "db.adminCommand('ping')" 2>/dev/null; then
        echo -e "${YELLOW}⚠️  MongoDB is not running${NC}"
        read -p "Start MongoDB now? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            if command -v docker &> /dev/null; then
                docker-compose up -d mongodb
                sleep 5
            fi
        fi
    fi

    # Run seeding
    node "$NODE_SCRIPT"

    print_success "Seeding complete!"
    echo ""
    echo "Next steps:"
    echo "  1. Start the system: npm start"
    echo "  2. Check health: npm run health-check"
    echo "  3. View logs: tail -f logs/ledonova.log"
    echo ""
}

main "$@"
