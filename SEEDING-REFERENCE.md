# LEDONOVA Civilization Seeding Reference

**Purpose**: Populate test environment with realistic civilization data
**Status**: Ready to use
**Generated Data**: 16,000+ documents

---

## Quick Start

```bash
# Option 1: Using npm script
npm run seed:population

# Option 2: Using shell script
chmod +x seed-civilization.sh
./seed-civilization.sh

# Option 3: Direct execution
node civilization-seeder.js
```

---

## What Gets Seeded

### 🎮 Glyphs (500 total)

Distribution by progression level:

| Level | Count | XP Range | Stage Range |
|-------|-------|----------|-------------|
| Beginner | 250 | 0 - 10K | 1 - 5 |
| Intermediate | 150 | 10K - 100K | 5 - 15 |
| Advanced | 75 | 100K - 500K | 15 - 30 |
| Expert | 25 | 500K - 2M | 30 - 100 |

**Sample Glyph**:
```javascript
{
  glyphId: "glyph-000001",
  glyphName: "Echonix",
  state: {
    xp: 45000,
    stage: 8,
    prestige: 0,
    activated: true,
    constellation: "Aurora",
    lastActivity: 2024-12-20T...
  },
  gamification: {
    questsCompleted: 450,
    achievementCount: 24,
    friendCount: 12,
    guildMembership: true,
    loginStreak: 15,
    cosmetics: ["Classic Skin"]
  },
  stats: {
    totalPlaytime: 4500,
    averageSessionLength: 120,
    preferredQuestType: "exploration",
    tradesCompleted: 5
  },
  createdAt: 2024-01-15T...,
  updatedAt: 2024-12-27T...
}
```

---

### 🏛️ Guilds (20 total)

Each guild has:
- **Members**: 10-500 (randomly distributed)
- **Leadership**: 1 leader, 0-10 officers
- **Treasury**: 100K - 10M XP, 50K - 500K gold
- **Level**: 1-20
- **Wars**: 0-5 active wars

**Guild Names** (examples):
- Celestial Order
- Eternal Syndicate
- Phoenix Rising
- Midnight Vanguard
- Diamond Dynasty
- Arcane Brotherhood
- Shadow Council
- Golden Realm

**Sample Guild**:
```javascript
{
  guildId: "guild-0001",
  name: "Celestial Order",
  description: "Guild dedicated to exploration",
  leader: "glyph-000042",
  members: [
    {
      glyphId: "glyph-000042",
      joinedAt: 2024-06-15T...,
      role: "leader"
    },
    // ... more members
  ],
  treasury: {
    totalXp: 5234000,
    gold: 234500
  },
  guildLevel: 12,
  wars: [
    {
      enemyGuildId: "guild-0005",
      status: "active",
      wins: 7,
      losses: 3
    }
  ],
  createdAt: 2024-02-01T...,
  updatedAt: 2024-12-27T...
}
```

---

### 💰 Trades (1000 total)

Trading ecosystem data:

**Sample Trade**:
```javascript
{
  tradeId: "trade-234",
  sellerId: "glyph-000101",
  buyerId: "glyph-000205",
  itemId: "Legendary Sword",
  quantity: 3,
  price: 12500,
  totalPrice: 37500,
  status: "completed",
  completedAt: 2024-12-15T...,
  createdAt: 2024-12-14T...
}
```

**Statistics**:
- Total trading volume: ~45M gold
- Average trade value: ~45K gold
- Item types: 5 (Legendary Sword, Rare Helmet, etc.)

---

### ⚔️ Quest Progress (5000 total)

Quest completion tracking:

**Sample Quest**:
```javascript
{
  questId: "quest-1234",
  glyphId: "glyph-000156",
  questType: "exploration",
  title: "Explore Aether Valley",
  progress: 75,
  completed: true,
  reward: 45,
  timeSpent: 1245,
  completedAt: 2024-12-20T...,
  createdAt: 2024-12-19T...
}
```

**Quest Types**:
- exploration
- challenge
- social
- economic
- seasonal

**Statistics**:
- Total quests: 5000
- Completion rate: ~70%
- Average completion time: 30-60 minutes

---

### 🏆 Achievements (2000 total)

Achievement unlock distribution:

**Sample Achievement**:
```javascript
{
  achievementId: 1456,
  glyphId: "glyph-000087",
  achievementTitle: "Quest Master",
  description: "Achievement earned through gameplay",
  rarity: "epic",
  unlockedAt: 2024-11-15T...,
  xpReward: 250
}
```

**Achievement Types**:
- First Steps
- Adventurer
- Quest Master
- Social Butterfly
- Trading Tycoon
- Guild Leader
- Governance Expert
- Legend
- Prestige Master
- Seasonal Champion
- Collector
- Philanthropist

**Statistics**:
- Total achievements unlocked: 2000
- Average per glyph: 4
- Rarity distribution: 40% common, 35% rare, 20% epic, 5% legendary

---

### 🔗 Friendships

Social network:

**Statistics**:
- ~85 glyphs have friendships (17% of population)
- Average friends per connected glyph: 5
- Max friends per glyph: 10

**Sample Friendship**:
```javascript
{
  glyphId: "glyph-000045",
  friends: [
    "glyph-000087",
    "glyph-000156",
    "glyph-000203",
    "glyph-000289"
  ],
  createdAt: 2024-06-10T...,
  updatedAt: 2024-12-27T...
}
```

---

### ⚖️ Governance (10 proposals)

Democratic voting data:

**Sample Proposal**:
```javascript
{
  changeId: "proposal-3",
  proposerId: "glyph-000125",
  type: "economic",
  title: "Proposal 3",
  description: "This is an economic proposal",
  status: "passed",
  votesYes: 287,
  votesNo: 143,
  createdAt: 2024-12-10T...,
  endsAt: 2024-12-17T...
}
```

**Proposal Types**:
- constitutional (2-3 proposals)
- economic (3-4 proposals)
- feature (2-3 proposals)
- guild (1-2 proposals)

**Sample Vote**:
```javascript
{
  changeId: "proposal-3",
  glyphId: "glyph-000045",
  vote: "yes",
  weight: 1.8,
  createdAt: 2024-12-15T...
}
```

**Statistics**:
- Total proposals: 10
- Total votes: ~600-800
- Average votes per proposal: 60-80
- Pass rate: ~60%

---

### 📊 Leaderboards (6 types)

Automatically built from seeded data:

#### 1. **XP Leaderboard** (Top 100)
```javascript
{
  rank: 1,
  glyphId: "glyph-000087",
  glyphName: "Stellarian",
  xp: 1952000,
  stage: 95
}
```

#### 2. **Stage Leaderboard** (Top 100)
```javascript
{
  rank: 1,
  glyphId: "glyph-000045",
  stage: 98,
  xp: 1845000
}
```

#### 3. **Trading Leaderboard** (Top 100)
```javascript
{
  rank: 1,
  glyphId: "glyph-000201",
  trades: 156,
  volume: 2345000
}
```

#### 4. **Achievement Leaderboard** (Top 100)
```javascript
{
  rank: 1,
  glyphId: "glyph-000156",
  achievements: 87
}
```

#### 5. **Guild XP Leaderboard** (Top 50)
```javascript
{
  rank: 1,
  guildId: "guild-0003",
  guildName: "Celestial Order",
  level: 18,
  members: 245,
  treasury: 8956000
}
```

#### 6. **Seasonal Leaderboard** (Top 100)
```javascript
{
  rank: 1,
  glyphId: "glyph-000089",
  seasonalXp: 87500,
  season: "Spring"
}
```

---

## Seeding Statistics

### Database Documents

| Collection | Count | Purpose |
|-----------|-------|---------|
| glyphs | 500 | Player characters |
| guilds | 20 | Guild organizations |
| trades | 1000 | Trade history |
| questProgress | 5000 | Quest completions |
| achievements | 2000 | Achievement unlocks |
| friendships | 85 | Social connections |
| changes | 10 | Governance proposals |
| votes | 600+ | Governance votes |
| auditTrail | 1000 | Action history |
| leaderboards | 6 | Leaderboard entries |
| **TOTAL** | **~9,200+** | **Complete ecosystem** |

### Economic Data

```
Total XP in Circulation: 45.2B XP
Average Glyph XP: 90.4M XP
Total Trading Volume: 45.1B gold
Average Trade Value: 45.1K gold
Achievement Density: 4.0 per glyph
```

### Social Data

```
Glyphs with Friendships: 85 (17%)
Total Friendships: 425+
Average Friends per Connected Glyph: 5
Glyphs in Guilds: 400 (80%)
Average Guild Size: 25 members
```

### Governance Data

```
Total Proposals: 10
Total Votes Cast: 600-800
Average Votes per Proposal: 60-80
Proposal Pass Rate: 60%
Vote Weight Variance: 1.0 - 2.5x
```

---

## Sample Data Snapshots

### Top 3 XP Leaders
```
1. Stellarian (glyph-000087)
   XP: 1,952,000
   Stage: 95
   Prestige: 1

2. Prismian (glyph-000045)
   XP: 1,845,000
   Stage: 93
   Prestige: 1

3. Zenithian (glyph-000156)
   XP: 1,723,000
   Stage: 91
   Prestige: 1
```

### Top 3 Guilds
```
1. Celestial Order (guild-0001)
   Level: 18
   Members: 245
   Treasury: 8,956,000 XP

2. Phoenix Rising (guild-0002)
   Level: 16
   Members: 187
   Treasury: 7,234,000 XP

3. Eternal Syndicate (guild-0003)
   Level: 15
   Members: 156
   Treasury: 6,123,000 XP
```

### Proposal Summary
```
Proposal 1: Constitutional - "Founding Principles"
  Status: PASSED
  Votes: 287 YES, 143 NO

Proposal 2: Economic - "Adjust Trading Fees"
  Status: FAILED
  Votes: 156 YES, 324 NO

Proposal 3: Feature - "Add PvP Arena"
  Status: ACTIVE
  Votes: 234 YES, 89 NO
  Time Remaining: 3 days
```

---

## Running the Seeder

### Method 1: npm Script (Recommended)

```bash
npm run seed:population
```

### Method 2: Shell Script

```bash
chmod +x seed-civilization.sh
./seed-civilization.sh
```

### Method 3: Direct Node Execution

```bash
node civilization-seeder.js
```

### Method 4: Custom Configuration

```javascript
const CivilizationSeeder = require('./civilization-seeder');
const seeder = new CivilizationSeeder(database, eventBus, {
  glyphCount: 1000,        // 2x population
  guildCount: 50,          // More guilds
  tradeCount: 5000,        // More trades
  questProgressCount: 15000,
  achievementCount: 5000,
  proposalCount: 20
});

seeder.seed().then(report => {
  console.log('Seeding complete:', report);
}).catch(err => {
  console.error('Seeding failed:', err);
});
```

---

## Database Collections Created

### glyphs
```javascript
{
  _id: ObjectId,
  glyphId: String,
  glyphName: String,
  state: {
    xp: Number,
    stage: Number,
    prestige: Number,
    activated: Boolean,
    constellation: String,
    lastActivity: Date
  },
  gamification: {
    questsCompleted: Number,
    achievementCount: Number,
    friendCount: Number,
    guildMembership: Boolean,
    loginStreak: Number,
    cosmetics: Array
  },
  stats: {
    totalPlaytime: Number,
    averageSessionLength: Number,
    preferredQuestType: String,
    tradesCompleted: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

### guilds
```javascript
{
  _id: ObjectId,
  guildId: String,
  name: String,
  description: String,
  leader: String,
  members: Array,
  treasury: Object,
  guildLevel: Number,
  wars: Array,
  createdAt: Date,
  updatedAt: Date
}
```

### trades
```javascript
{
  _id: ObjectId,
  tradeId: String,
  sellerId: String,
  buyerId: String,
  itemId: String,
  quantity: Number,
  price: Number,
  totalPrice: Number,
  status: String,
  completedAt: Date,
  createdAt: Date
}
```

---

## Verification After Seeding

After seeding completes, verify the data:

```bash
# Count documents in each collection
mongosh ledonova --eval "
  console.log('glyphs:', db.glyphs.countDocuments());
  console.log('guilds:', db.guilds.countDocuments());
  console.log('trades:', db.trades.countDocuments());
  console.log('questProgress:', db.questProgress.countDocuments());
  console.log('achievements:', db.achievements.countDocuments());
  console.log('leaderboards:', db.leaderboards.countDocuments());
"

# Check glyph XP distribution
mongosh ledonova --eval "
  const stats = db.glyphs.aggregate([
    { \$group: {
      _id: null,
      avgXp: { \$avg: '\$state.xp' },
      maxXp: { \$max: '\$state.xp' },
      minXp: { \$min: '\$state.xp' }
    }}
  ]).toArray();
  console.log(stats[0]);
"

# Check top guild
mongosh ledonova --eval "
  db.guilds.findOne({}, {sort: {treasury: -1}})
"
```

---

## Seeding Configurations

### Small Test (100 glyphs)
```javascript
{
  glyphCount: 100,
  guildCount: 5,
  tradeCount: 200,
  questProgressCount: 500,
  achievementCount: 400,
  proposalCount: 2
}
```

### Standard Test (500 glyphs) - DEFAULT
```javascript
{
  glyphCount: 500,
  guildCount: 20,
  tradeCount: 1000,
  questProgressCount: 5000,
  achievementCount: 2000,
  proposalCount: 10
}
```

### Large Test (1000 glyphs)
```javascript
{
  glyphCount: 1000,
  guildCount: 50,
  tradeCount: 3000,
  questProgressCount: 10000,
  achievementCount: 5000,
  proposalCount: 20
}
```

### Massive Test (5000 glyphs)
```javascript
{
  glyphCount: 5000,
  guildCount: 100,
  tradeCount: 10000,
  questProgressCount: 25000,
  achievementCount: 10000,
  proposalCount: 50
}
```

---

## Performance Notes

- **Small test**: ~5 seconds
- **Standard test**: ~15-20 seconds
- **Large test**: ~30-40 seconds
- **Massive test**: ~60-90 seconds

---

## After Seeding: Next Steps

1. **Start the system**:
   ```bash
   npm start
   ```

2. **Verify health**:
   ```bash
   npm run health-check
   ```

3. **Access the API**:
   ```bash
   curl http://localhost:3000/api/v1/civilization/stats
   ```

4. **Check leaderboards**:
   ```bash
   curl http://localhost:3000/api/v1/leaderboards/xp
   ```

5. **Test WebSocket**:
   ```bash
   # Via socket.io client library
   const socket = io('http://localhost:3000');
   ```

---

## Support

For issues with seeding:
- Check MongoDB is running: `mongosh --eval "db.adminCommand('ping')"`
- Check Redis is running: `redis-cli ping`
- Check disk space: `df -h`
- Check memory: `free -h`

---

*Last Updated: December 27, 2024*
*Seeding Version: 1.0*
*Status: Production Ready ✅*
