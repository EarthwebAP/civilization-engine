/**
 * LEDONOVA Civilization Analytics
 * Track civilization-wide patterns, trends, and metrics
 * Foundation for ML models and adaptive systems
 */

class CivilizationAnalytics {
  constructor(database, config = {}) {
    this.db = database;
    this.config = config;

    // Pattern tracking
    this.patterns = {
      popularQuests: new Map(),
      peakActivityHours: new Map(),
      successfulGuildStrategies: new Map(),
      tradingPatterns: new Map(),
      achievementUnlockRates: new Map(),
      seasonalEngagement: new Map()
    };

    // Metrics snapshots (hourly)
    this.metricSnapshots = [];

    // Trend analysis
    this.trends = {
      xpInflation: 0,
      economicHealth: 'stable',
      engagementRate: 0,
      retentionRate: 0,
      governanceParticipation: 0
    };
  }

  /**
   * Initialize analytics system
   */
  async initialize() {
    console.log('📊 Initializing civilization analytics...');

    // Start periodic analysis
    this.startAnalysisScheduler();

    console.log('✓ Civilization analytics initialized');
    return true;
  }

  /**
   * Analyze quest popularity
   */
  async analyzeQuestPopularity() {
    const questCollection = this.db.getCollection('questProgress');

    const quests = await questCollection.aggregate([
      { $group: { _id: '$questId', completions: { $sum: 1 }, avgProgress: { $avg: '$progress' } } },
      { $sort: { completions: -1 } },
      { $limit: 20 }
    ]).toArray();

    for (const quest of quests) {
      this.patterns.popularQuests.set(quest._id, {
        completions: quest.completions,
        averageProgress: quest.avgProgress.toFixed(2),
        popularity: quest.completions > 100 ? 'very-high' : quest.completions > 50 ? 'high' : 'medium'
      });
    }

    return quests;
  }

  /**
   * Analyze peak activity times
   */
  async analyzeActivityPatterns() {
    const auditCollection = this.db.getCollection('auditTrail');

    // Get hourly activity counts for past week
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const activities = await auditCollection.aggregate([
      { $match: { timestamp: { $gte: oneWeekAgo } } },
      {
        $group: {
          _id: { $hour: '$timestamp' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]).toArray();

    for (const activity of activities) {
      const hour = activity._id;
      this.patterns.peakActivityHours.set(hour, activity.count);
    }

    return {
      peakHours: activities.slice(0, 5).map(a => `${a._id}:00`),
      totalActivities: activities.reduce((sum, a) => sum + a.count, 0)
    };
  }

  /**
   * Analyze guild strategies
   */
  async analyzeGuildStrategies() {
    const guildCollection = this.db.getCollection('guilds');

    const guilds = await guildCollection.aggregate([
      { $match: { 'members': { $exists: true } } },
      {
        $group: {
          _id: '$guildId',
          memberCount: { $size: '$members' },
          treasury: '$treasury.totalXp',
          level: '$guildLevel'
        }
      },
      { $sort: { level: -1 } },
      { $limit: 10 }
    ]).toArray();

    for (const guild of guilds) {
      this.patterns.successfulGuildStrategies.set(guild._id, {
        members: guild.memberCount,
        treasury: guild.treasury,
        level: guild.level,
        successIndicator: guild.level > 5 ? 'very-successful' : 'developing'
      });
    }

    return guilds;
  }

  /**
   * Analyze trading patterns
   */
  async analyzeTradingPatterns() {
    const tradeCollection = this.db.getCollection('trades');

    const stats = await tradeCollection.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: null,
          totalTrades: { $sum: 1 },
          averagePrice: { $avg: '$totalPrice' },
          totalVolume: { $sum: '$totalPrice' }
        }
      }
    ]).toArray();

    const trading = stats[0] || { totalTrades: 0, averagePrice: 0, totalVolume: 0 };

    this.patterns.tradingPatterns.set('summary', {
      totalTrades: trading.totalTrades,
      averagePrice: trading.averagePrice.toFixed(2),
      totalVolume: trading.totalVolume,
      economicHealth: trading.totalTrades > 100 ? 'healthy' : 'developing'
    });

    return trading;
  }

  /**
   * Analyze achievement unlock rates
   */
  async analyzeAchievementUnlocks() {
    const achievementCollection = this.db.getCollection('achievements');
    const glyphCollection = this.db.getCollection('glyphs');

    const totalGlyphs = await glyphCollection.countDocuments();

    const achievements = await achievementCollection.aggregate([
      {
        $group: {
          _id: '$achievementId',
          unlockedCount: { $sum: 1 },
          rarity: { $first: '$rarity' }
        }
      },
      { $sort: { unlockedCount: -1 } }
    ]).toArray();

    for (const achievement of achievements) {
      const unlockRate = (achievement.unlockedCount / totalGlyphs * 100).toFixed(2);
      this.patterns.achievementUnlockRates.set(achievement._id, {
        unlockedCount: achievement.unlockedCount,
        unlockRate: unlockRate + '%',
        rarity: achievement.rarity,
        difficulty: unlockRate < 5 ? 'very-hard' : unlockRate < 25 ? 'hard' : 'medium'
      });
    }

    return achievements;
  }

  /**
   * Calculate engagement metrics
   */
  async calculateEngagementMetrics() {
    const glyphCollection = this.db.getCollection('glyphs');
    const questCollection = this.db.getCollection('questProgress');

    const totalGlyphs = await glyphCollection.countDocuments();
    const activeGlyphs = await glyphCollection.countDocuments({ 'state.activated': true });

    // Daily active glyphs
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const questsCompleted = await questCollection.countDocuments({ completedAt: { $gte: oneDayAgo } });

    const engagementRate = ((questsCompleted / totalGlyphs) * 100).toFixed(2);

    this.trends.engagementRate = parseFloat(engagementRate);

    return {
      totalGlyphs,
      activeGlyphs,
      activationRate: ((activeGlyphs / totalGlyphs) * 100).toFixed(2) + '%',
      dailyEngagement: engagementRate + '%',
      questsCompletedToday: questsCompleted
    };
  }

  /**
   * Calculate retention metrics
   */
  async calculateRetentionMetrics() {
    const glyphCollection = this.db.getCollection('glyphs');

    // Calculate 7-day and 30-day retention
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const createdLastMonth = await glyphCollection.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });
    const createdLastMonth7DayActive = await glyphCollection.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
      updatedAt: { $gte: sevenDaysAgo }
    });

    const retention = createdLastMonth > 0 ? ((createdLastMonth7DayActive / createdLastMonth) * 100).toFixed(2) : 0;

    this.trends.retentionRate = parseFloat(retention);

    return {
      month: 'Last 30 days',
      createdGlyphs: createdLastMonth,
      activeAt7Days: createdLastMonth7DayActive,
      retentionRate: retention + '%'
    };
  }

  /**
   * Analyze governance participation
   */
  async analyzeGovernanceParticipation() {
    const changesCollection = this.db.getCollection('changes');

    const stats = await changesCollection.aggregate([
      { $match: { type: 'governance' } },
      {
        $group: {
          _id: null,
          totalProposals: { $sum: 1 },
          approvedCount: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } }
        }
      }
    ]).toArray();

    const governance = stats[0] || { totalProposals: 0, approvedCount: 0 };
    const passRate = governance.totalProposals > 0 ? ((governance.approvedCount / governance.totalProposals) * 100).toFixed(2) : 0;

    this.trends.governanceParticipation = parseFloat(passRate);

    return {
      totalProposals: governance.totalProposals,
      approvedProposals: governance.approvedCount,
      passRate: passRate + '%'
    };
  }

  /**
   * Detect economic health issues
   */
  async analyzeEconomicHealth() {
    const tradeCollection = this.db.getCollection('trades');

    const stats = await tradeCollection.aggregate([
      {
        $group: {
          _id: null,
          avgPrice: { $avg: '$totalPrice' },
          medianPrice: { $push: '$totalPrice' },
          priceVolatility: { $stdDevSamp: '$totalPrice' }
        }
      }
    ]).toArray();

    const economic = stats[0] || { avgPrice: 0, priceVolatility: 0 };

    // Determine health based on price stability
    let health = 'stable';
    if (economic.priceVolatility > economic.avgPrice * 0.5) {
      health = 'unstable';
    } else if (economic.priceVolatility > economic.avgPrice * 0.3) {
      health = 'volatile';
    }

    this.trends.economicHealth = health;

    return {
      averagePrice: economic.avgPrice.toFixed(2),
      priceVolatility: economic.priceVolatility.toFixed(2),
      economicHealth: health
    };
  }

  /**
   * Generate comprehensive civilization report
   */
  async generateCivilizationReport() {
    const engagement = await this.calculateEngagementMetrics();
    const retention = await this.calculateRetentionMetrics();
    const governance = await this.analyzeGovernanceParticipation();
    const economy = await this.analyzeEconomicHealth();
    const quests = await this.analyzeQuestPopularity();
    const activity = await this.analyzeActivityPatterns();

    return {
      timestamp: new Date(),
      engagement,
      retention,
      governance,
      economy,
      topQuests: Array.from(this.patterns.popularQuests.entries()).slice(0, 5),
      peakActivityHours: Array.from(this.patterns.peakActivityHours.entries()).slice(0, 3),
      civilizationHealth: this.assessCivilizationHealth(engagement, retention, governance, economy)
    };
  }

  /**
   * Assess overall civilization health
   */
  assessCivilizationHealth(engagement, retention, governance, economy) {
    const scores = {
      engagement: Math.min(engagement.questsCompletedToday / 100 * 100, 100),
      retention: parseFloat(retention.retentionRate),
      governance: this.trends.governanceParticipation,
      economy: economy.economicHealth === 'stable' ? 100 : economy.economicHealth === 'volatile' ? 50 : 25
    };

    const avgScore = Object.values(scores).reduce((a, b) => a + b) / Object.keys(scores).length;

    let health = 'thriving';
    if (avgScore < 25) health = 'critical';
    else if (avgScore < 50) health = 'struggling';
    else if (avgScore < 75) health = 'stable';
    else if (avgScore < 90) health = 'healthy';

    return {
      overallHealth: health,
      healthScore: avgScore.toFixed(2),
      scores
    };
  }

  /**
   * Start periodic analysis scheduler
   */
  startAnalysisScheduler() {
    setInterval(async () => {
      try {
        await this.analyzeQuestPopularity();
        await this.analyzeActivityPatterns();
        await this.analyzeTradingPatterns();
        await this.analyzeAchievementUnlocks();
        await this.generateCivilizationReport();

        this.metricSnapshots.push({
          timestamp: new Date(),
          trends: JSON.parse(JSON.stringify(this.trends))
        });

        // Keep only last 168 snapshots (1 week hourly)
        if (this.metricSnapshots.length > 168) {
          this.metricSnapshots.shift();
        }
      } catch (error) {
        console.error('Analytics analysis failed:', error);
      }
    }, 60 * 60 * 1000); // Every hour
  }

  /**
   * Get civilization trends
   */
  getTrends() {
    return {
      timestamp: new Date(),
      ...this.trends,
      snapshots: this.metricSnapshots.slice(-24) // Last 24 hours
    };
  }
}

module.exports = CivilizationAnalytics;
