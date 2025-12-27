# LEDONOVA System Initialization Guide

**Version**: 7.0.0 (Complete Cycle)
**Status**: Ready for Production
**Last Updated**: December 27, 2024

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [System Requirements](#system-requirements)
3. [Installation](#installation)
4. [Configuration](#configuration)
5. [Database Setup](#database-setup)
6. [Bootstrap Process](#bootstrap-process)
7. [Verification](#verification)
8. [Startup Commands](#startup-commands)
9. [Monitoring & Logs](#monitoring--logs)
10. [Troubleshooting](#troubleshooting)
11. [First Steps](#first-steps)

---

## Quick Start

```bash
# 1. Clone repository
git clone https://github.com/ledonova/civilization-engine.git
cd civilization-engine

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your settings

# 4. Start database
docker-compose up -d mongodb redis

# 5. Run bootstrap
npm start

# 6. Verify system
npm run health-check
```

---

## System Requirements

### Hardware (Minimum)
- **CPU**: 4 cores (8 recommended)
- **RAM**: 8GB (16GB recommended for production)
- **Storage**: 100GB SSD (for database and backups)
- **Network**: 1Gbps connection

### Software
- **Node.js**: v18.0.0 or higher
- **npm**: 8.0.0 or higher
- **MongoDB**: 5.0 or higher
- **Redis**: 6.0 or higher
- **Docker**: 20.10 or higher (optional, for containerization)

### Network Ports
- **3000**: Main API server
- **3001-3005**: Additional API servers (scaling)
- **4000-4005**: Microservices
- **27017**: MongoDB
- **6379**: Redis
- **8080**: WebSocket

---

## Installation

### 1. Clone Repository

```bash
git clone https://github.com/ledonova/civilization-engine.git
cd civilization-engine
```

### 2. Install Node Dependencies

```bash
npm install
```

This installs all 30+ dependencies including:
- Express.js (API framework)
- Socket.io (WebSocket)
- MongoDB/Mongoose (Database)
- Redis (Caching)
- JWT (Authentication)
- TensorFlow.js (ML models)
- Winston (Logging)

### 3. Create Environment File

```bash
cp .env.example .env
```

### 4. Install Docker (Optional)

For easy database setup:

```bash
# macOS
brew install docker docker-compose

# Ubuntu/Debian
sudo apt-get install docker.io docker-compose

# Windows
choco install docker-desktop
```

---

## Configuration

### Environment Variables (.env)

```env
# Environment
NODE_ENV=production
PORT=3000

# Database
MONGODB_URI=mongodb://localhost:27017/ledonova
MONGODB_REPLICA_SET=rs0
MONGODB_BACKUP_INTERVAL=3600000

# Cache
REDIS_URI=redis://localhost:6379
REDIS_TTL=300000

# Authentication
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRY=7d
API_KEY_PREFIX=pk_

# API Configuration
API_RATE_LIMIT=1000
API_RATE_WINDOW=3600000
ENABLE_PUBLIC_API=true

# Scaling
MAX_USERS_PER_SERVER=1000
LOAD_BALANCING_STRATEGY=round-robin
ENABLE_AUTO_SCALING=true

# ML Models
ENABLE_ML_MODELS=true
ML_TRAINING_INTERVAL=604800000
CHURN_PREDICTION_THRESHOLD=0.7

# Monitoring
ENABLE_HEALTH_CHECKS=true
HEALTH_CHECK_INTERVAL=60000
LOG_LEVEL=info

# Security
ENABLE_HTTPS=true
ENABLE_CORS=true
ENABLE_HELMET=true
ALLOWED_ORIGINS=https://ledonova.io,https://sandbox.ledonova.io

# Backup
ENABLE_BACKUPS=true
BACKUP_INTERVAL=3600000
BACKUP_LOCATIONS=local,aws,gcp

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# Analytics
ENABLE_ANALYTICS=true
ANALYTICS_UPDATE_INTERVAL=3600000

# Debug
DEBUG=ledonova:*
VERBOSE_LOGGING=true
```

### Configuration File (config.js)

```javascript
module.exports = {
  // Server
  server: {
    port: process.env.PORT || 3000,
    environment: process.env.NODE_ENV || 'development',
    cors: {
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000']
    }
  },

  // Database
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/ledonova',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000
    }
  },

  // Cache
  cache: {
    uri: process.env.REDIS_URI || 'redis://localhost:6379',
    ttl: parseInt(process.env.REDIS_TTL) || 300000
  },

  // API
  api: {
    rateLimit: parseInt(process.env.API_RATE_LIMIT) || 1000,
    rateLimitWindow: parseInt(process.env.API_RATE_WINDOW) || 3600000,
    enablePublicAPI: process.env.ENABLE_PUBLIC_API === 'true'
  },

  // Scaling
  scaling: {
    maxUsersPerServer: parseInt(process.env.MAX_USERS_PER_SERVER) || 1000,
    loadBalancingStrategy: process.env.LOAD_BALANCING_STRATEGY || 'round-robin',
    enableAutoScaling: process.env.ENABLE_AUTO_SCALING === 'true'
  }
};
```

---

## Database Setup

### Option 1: Docker Compose (Recommended)

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:5.0
    container_name: ledonova-db
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_DATABASE: ledonova
    volumes:
      - mongo-data:/data/db
    command: mongod --replSet rs0

  mongo-init:
    image: mongo:5.0
    depends_on:
      - mongodb
    entrypoint: >
      bash -c "mongosh --host mongodb:27017 --eval
      'rs.initiate({ _id: \"rs0\", members: [{ _id: 0, host: \"mongodb:27017\" }] })'"

  redis:
    image: redis:7.0
    container_name: ledonova-cache
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data

volumes:
  mongo-data:
  redis-data:
```

Start databases:

```bash
docker-compose up -d
```

### Option 2: Manual Installation

#### MongoDB

```bash
# macOS
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Ubuntu
wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
sudo apt-get install mongodb-org
sudo systemctl start mongod

# Verify
mongosh --eval "db.adminCommand('ping')"
```

#### Redis

```bash
# macOS
brew install redis
brew services start redis

# Ubuntu
sudo apt-get install redis-server
sudo systemctl start redis-server

# Verify
redis-cli ping
```

### Initialize Database Schema

```bash
npm run migrate:database
```

This creates all 14 MongoDB collections with proper indexes.

---

## Bootstrap Process

The bootstrap process initializes the system in 9 phases:

### Phase 1: Foundation Systems
- Configuration loading
- Logging initialization
- Environment validation

### Phase 2: Data Layer
- Database connection establishment
- Cache layer initialization
- Collection creation

### Phase 3: Core Systems
- Event bus initialization (50+ events)
- Unified API setup (40+ endpoints)
- WebSocket server start
- State manager initialization

### Phase 4: Gamification Systems
- Quest system
- Leaderboard system
- Achievement system
- Social gamification
- Prestige system
- Campaign system

### Phase 5: Governance Systems
- Democratic governance engine
- Constitution framework
- Governance rewards system
- Conflict arbitration

### Phase 6: Adaptive Intelligence
- Civilization analytics
- Adaptive quest generation
- Adaptive economy
- Emergent behavior detection
- ML model initialization

### Phase 7: Infrastructure
- Scaling architecture
- Public API initialization
- Developer tools

### Phase 8: Health Verification
- Database connectivity check
- Cache layer validation
- Event bus verification
- Module dependency check
- API endpoint validation

### Phase 9: Monitoring Start
- Health check scheduler
- Analytics update scheduler
- ML model training scheduler
- Performance monitoring

---

## Startup Commands

### Production Start

```bash
npm start
```

Runs bootstrap with production configuration.

### Development Start

```bash
npm run start:dev
```

Runs with verbose logging and hot-reload.

### Sandbox Start

```bash
npm run start:sandbox
```

Starts sandbox environment for testing (no production data).

### Seeding Initial Population

```bash
npm run seed:population
```

Creates Genesis Glyphs for initial civilization (100-1000 glyphs).

### Health Check

```bash
npm run health-check
```

Verifies all systems are running correctly.

### Database Migration

```bash
npm run migrate:database
```

Creates/updates database schema.

---

## Verification

### 1. Check Bootstrap Success

```bash
npm start
```

Look for output:
```
╔════════════════════════════════════════════════════════════════╗
║                  BOOTSTRAP COMPLETE ✅                         ║
╚════════════════════════════════════════════════════════════════╝
```

### 2. Health Check Endpoints

```bash
# API health
curl http://localhost:3000/health

# Database health
curl http://localhost:3000/health/database

# Cache health
curl http://localhost:3000/health/cache

# Full status
curl http://localhost:3000/status
```

### 3. API Verification

```bash
# Test public API
curl http://localhost:3000/api/v1/civilization/stats

# Test authentication
curl -H "Authorization: Bearer your-api-key" \
  http://localhost:3000/api/v1/glyphs/search
```

### 4. WebSocket Connection

```javascript
// JavaScript test
const socket = io('http://localhost:3000');
socket.on('connect', () => {
  console.log('✅ WebSocket connected');
});
```

---

## Monitoring & Logs

### View Logs

```bash
# View real-time logs
tail -f logs/ledonova.log

# View error logs
tail -f logs/error.log

# View with filtering
grep "ERROR" logs/ledonova.log
```

### Log Levels

- `error`: Critical errors
- `warn`: Warnings (degraded service)
- `info`: General information
- `debug`: Debug information
- `trace`: Detailed traces

### Monitoring Dashboard (Optional)

Install monitoring tools:

```bash
# Prometheus + Grafana
docker run -d -p 9090:9090 prom/prometheus
docker run -d -p 3001:3000 grafana/grafana
```

### Performance Monitoring

```bash
# CPU and Memory
top -p $(pgrep -f "node system-bootstrap")

# Connections
lsof -p $(pgrep -f "node system-bootstrap") | grep -i tcp

# Database performance
mongosh --eval "db.stats()" ledonova
```

---

## Troubleshooting

### Bootstrap Fails

**Problem**: Bootstrap exits with error

**Solutions**:
```bash
# Check Node version
node --version  # Should be >= 18.0.0

# Check dependencies
npm ls

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check environment variables
cat .env

# Check database connection
mongosh --eval "db.adminCommand('ping')"

# Check Redis connection
redis-cli ping
```

### Database Connection Error

```bash
# Verify MongoDB is running
mongosh --eval "db.adminCommand('ping')"

# Check connection string
echo $MONGODB_URI

# Test connection
npm run health-check
```

### High Memory Usage

```bash
# Check memory
ps aux | grep node

# Restart with memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm start
```

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or use different port
PORT=3001 npm start
```

### Slow Performance

```bash
# Check database indexes
mongosh ledonova --eval "db.collection.getIndexes()"

# Rebuild indexes
npm run migrate:database

# Check Redis connection
redis-cli info stats
```

---

## First Steps

### 1. Initialize Civilization

```bash
npm run seed:population
```

This creates:
- 100-1000 Genesis Glyphs
- 10-20 starter guilds
- Initial leaderboard rankings

### 2. Test Gameplay Loop

```javascript
// Create test glyph
const testGlyph = {
  glyphId: 'test-glyph-001',
  state: { xp: 0, stage: 1, activated: true }
};

// Complete quest
const quest = await questSystem.generateDailyQuests('test-glyph-001');

// Check achievements
const achievements = await achievementSystem.checkMilestones('test-glyph-001');
```

### 3. Create First Governance Event

```javascript
// Create proposal
const proposal = await governance.createProposal('test-glyph-001', {
  type: 'constitutional',
  title: 'Initial Constitution',
  description: 'Establish founding principles'
});
```

### 4. Launch Seasonal Event

```javascript
// Start first season
const season = await seasonalSystem.startSeason('Spring', {
  duration: 30 * 24 * 60 * 60 * 1000,
  questMultiplier: 1.5,
  theme: 'renewal'
});
```

### 5. Register First Developer App

```javascript
// Register third-party app
const app = await publicAPI.registerApplication('MyApp', 'Discord Bot', []);

console.log('API Key:', app.apiKey);
console.log('API Secret:', app.apiSecret);
```

---

## Production Deployment

### Pre-Deployment Checklist

- [ ] All tests passing (`npm test`)
- [ ] No vulnerabilities (`npm audit`)
- [ ] Environment variables configured
- [ ] Database backups configured
- [ ] Monitoring tools set up
- [ ] SSL/TLS certificates installed
- [ ] API documentation reviewed
- [ ] Rate limiting configured
- [ ] CORS origins whitelisted
- [ ] Emergency contacts configured

### Deployment Steps

```bash
# 1. Run final validation
npm run test:validation

# 2. Build and optimize
npm run build

# 3. Database migration
npm run migrate:database

# 4. Start with PM2 (process manager)
npm install -g pm2
pm2 start system-bootstrap.js --name ledonova --instances 4

# 5. Monitor
pm2 monit
```

### Zero-Downtime Deployment

```bash
# Graceful reload
pm2 gracefulReload ledonova

# Rolling restart
pm2 restart ledonova --wait-ready --listen-timeout 5000
```

---

## Support & Resources

- **Documentation**: https://docs.ledonova.io
- **API Reference**: https://docs.ledonova.io/api-reference
- **Community Forum**: https://community.ledonova.io
- **Status Page**: https://status.ledonova.io
- **Email Support**: support@ledonova.io

---

## Next Steps

Once the system is running:

1. **Onboard first players** - Use onboarding tutorial
2. **Monitor analytics** - Track civilization metrics
3. **Gather feedback** - Engage with community
4. **Iterate systems** - Adapt based on gameplay
5. **Enable governance** - Let glyphs vote on changes

---

*For more information, see the [complete documentation](https://docs.ledonova.io)*
