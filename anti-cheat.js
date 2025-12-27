/**
 * LEDONOVA Anti-Cheat System
 * Detects and prevents XP manipulation, leaderboard hacking, trading exploits,
 * achievement spoofing, prestige abuse, and bot-like behavior
 */

class AntiCheatSystem {
  constructor(database, config = {}) {
    this.db = database;
    this.glyphCollection = database.getCollection('glyphs');
    this.leaderboardCollection = database.getCollection('leaderboards');
    this.achievementCollection = database.getCollection('achievements');
    this.tradeCollection = database.getCollection('trades');
    this.activityCollection = database.getCollection('suspiciousActivity');
    this.auditCollection = database.getCollection('auditTrail');

    // Configuration
    this.config = {
      xpAnomalyThreshold: config.xpAnomalyThreshold || 1000, // Max XP in 1 hour
      rapidLevelingMultiplier: config.rapidLevelingMultiplier || 5, // 5x normal speed
      tradeValueThreshold: config.tradeValueThreshold || 100000, // High-value trade alert
      prestigeResetMultiplier: config.prestigeResetMultiplier || 2, // 2x speedup detector
      achievementUnlockThreshold: config.achievementUnlockThreshold || 5, // 5 achievements in 1 hour
      duplicateDetectionEnabled: config.duplicateDetectionEnabled !== false,
      behaviorAnalysisEnabled: config.behaviorAnalysisEnabled !== false,
      autoActionThreshold: config.autoActionThreshold || 'medium',
      ...config
    };

    this.behaviorProfiles = new Map(); // Track normal behavior per glyph
    this.anomalyLog = new Map(); // Log detected anomalies
    this.flaggedUsers = new Set(); // Users currently flagged for investigation
  }

  /**
   * Initialize anti-cheat system
   */
  async initialize() {
    console.log('🛡️ Initializing anti-cheat system...');

    // Load existing behavior profiles
    await this.loadBehaviorProfiles();

    console.log('✓ Anti-cheat system initialized');
    return true;
  }

  /**
   * Validate XP gain (server-side calculation)
   */
  async validateXpGain(glyphId, questId, claimedXp, questType = 'daily') {
    console.log(`✓ Validating XP gain: ${glyphId} claimed ${claimedXp} XP`);

    // Get quest definition (from quest system)
    const expectedXpRange = this.getExpectedXpRange(questType);

    // Check if claimed XP is within expected range
    if (claimedXp < expectedXpRange.min || claimedXp > expectedXpRange.max) {
      await this.flagAnomaly(glyphId, 'xp-anomaly', {
        questId,
        claimedXp,
        expectedRange: expectedXpRange,
        severity: Math.abs(claimedXp - expectedXpRange.max) > 100 ? 'high' : 'medium'
      });

      return {
        valid: false,
        reason: 'XP claim outside expected range',
        correctedXp: Math.min(claimedXp, expectedXpRange.max)
      };
    }

    // Check for rapid XP gain pattern
    const rapidGainResult = await this.checkRapidXpGain(glyphId, claimedXp);
    if (!rapidGainResult.allowed) {
      return {
        valid: false,
        reason: 'Rapid XP gain detected',
        ...rapidGainResult
      };
    }

    return {
      valid: true,
      xp: claimedXp,
      verified: true
    };
  }

  /**
   * Check for rapid XP gain pattern
   */
  async checkRapidXpGain(glyphId, xpGain) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    // Get recent XP gains from audit log
    const recentGains = await this.auditCollection
      .find({
        glyphId,
        actionType: 'xp-gain',
        timestamp: { $gte: oneHourAgo }
      })
      .toArray();

    const totalXpLastHour = recentGains.reduce((sum, entry) => {
      return sum + (entry.details?.xp || 0);
    }, 0) + xpGain;

    if (totalXpLastHour > this.config.xpAnomalyThreshold) {
      const severity = totalXpLastHour > this.config.xpAnomalyThreshold * 2 ? 'critical' : 'high';

      await this.flagAnomaly(glyphId, 'rapid-leveling', {
        xpLastHour: totalXpLastHour,
        threshold: this.config.xpAnomalyThreshold,
        severity
      });

      return {
        allowed: false,
        reason: 'Rapid XP gain detected',
        totalXpLastHour,
        severity
      };
    }

    return { allowed: true };
  }

  /**
   * Validate leaderboard score update
   */
  async validateLeaderboardScore(glyphId, leaderboardType, newScore) {
    console.log(`✓ Validating leaderboard score: ${glyphId} on ${leaderboardType}`);

    // Get current score
    const leaderboard = await this.leaderboardCollection.findOne({
      type: leaderboardType
    });

    if (!leaderboard) {
      return { valid: false, reason: 'Leaderboard not found' };
    }

    const entry = leaderboard.entries.find(e => e.glyphId === glyphId);
    const currentScore = entry?.score || 0;

    // Calculate expected score increase
    const maxScoreIncrease = this.getMaxScoreIncrease(leaderboardType);
    const scoreIncrease = newScore - currentScore;

    if (scoreIncrease > maxScoreIncrease) {
      await this.flagAnomaly(glyphId, 'score-spike', {
        leaderboardType,
        currentScore,
        newScore,
        increase: scoreIncrease,
        maxExpected: maxScoreIncrease
      });

      return {
        valid: false,
        reason: 'Score increase exceeds expected amount',
        correctedScore: currentScore + maxScoreIncrease
      };
    }

    return {
      valid: true,
      score: newScore,
      verified: true
    };
  }

  /**
   * Validate achievement unlock
   */
  async validateAchievementUnlock(glyphId, achievementId) {
    console.log(`✓ Validating achievement unlock: ${glyphId} -> ${achievementId}`);

    // Check if glyph already has achievement
    const existing = await this.achievementCollection.findOne({
      playerId: glyphId,
      achievementId
    });

    if (existing) {
      return {
        valid: false,
        reason: 'Achievement already unlocked'
      };
    }

    // Check unlock conditions
    const achievement = this.getAchievementDefinition(achievementId);
    if (!achievement) {
      return {
        valid: false,
        reason: 'Achievement not found'
      };
    }

    const conditionsMet = await this.verifyAchievementConditions(glyphId, achievement);
    if (!conditionsMet) {
      await this.flagAnomaly(glyphId, 'duplicate-achievement', {
        achievementId,
        unmetConditions: true
      });

      return {
        valid: false,
        reason: 'Achievement unlock conditions not met'
      };
    }

    // Check for rapid achievement unlocking
    const rapidUnlock = await this.checkRapidAchievementUnlock(glyphId);
    if (!rapidUnlock.allowed) {
      return {
        valid: false,
        reason: 'Rapid achievement unlock detected',
        ...rapidUnlock
      };
    }

    return {
      valid: true,
      achievementId,
      verified: true
    };
  }

  /**
   * Check for rapid achievement unlocking
   */
  async checkRapidAchievementUnlock(glyphId) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recentUnlocks = await this.achievementCollection
      .find({
        playerId: glyphId,
        unlockedAt: { $gte: oneHourAgo }
      })
      .toArray();

    if (recentUnlocks.length > this.config.achievementUnlockThreshold) {
      await this.flagAnomaly(glyphId, 'achievement-spoof', {
        unlocksLastHour: recentUnlocks.length,
        threshold: this.config.achievementUnlockThreshold
      });

      return {
        allowed: false,
        reason: 'Too many achievements unlocked recently',
        unlocksLastHour: recentUnlocks.length
      };
    }

    return { allowed: true };
  }

  /**
   * Validate trade transaction
   */
  async validateTrade(buyerId, sellerId, items, price) {
    console.log(`✓ Validating trade: ${buyerId} -> ${sellerId}`);

    // Check for item duplication
    const duplicationCheck = await this.checkItemDuplication(sellerId, items);
    if (!duplicationCheck.valid) {
      await this.flagAnomaly(sellerId, 'duplicate-item', {
        items,
        reason: duplicationCheck.reason
      });

      return {
        valid: false,
        reason: 'Item duplication detected',
        ...duplicationCheck
      };
    }

    // Verify buyer has sufficient currency
    const buyer = await this.glyphCollection.findOne({ glyphId: buyerId });
    if (!buyer || !this.hasSufficientCurrency(buyer, price)) {
      return {
        valid: false,
        reason: 'Buyer insufficient funds'
      };
    }

    // Check for suspicious trade patterns
    const suspiciousPattern = await this.checkSuspiciousTradePattern(buyerId, sellerId, price);
    if (suspiciousPattern.suspicious) {
      await this.flagAnomaly(buyerId, 'trade-manipulation', {
        pattern: suspiciousPattern.pattern,
        frequency: suspiciousPattern.frequency
      });

      if (suspiciousPattern.severity === 'critical') {
        return {
          valid: false,
          reason: 'Suspicious trading pattern detected',
          ...suspiciousPattern
        };
      }
    }

    // Check for high-value trade alerts
    if (price > this.config.tradeValueThreshold) {
      await this.flagAnomaly(buyerId, 'high-value-trade', {
        price,
        threshold: this.config.tradeValueThreshold
      }, 'medium');
    }

    return {
      valid: true,
      verified: true
    };
  }

  /**
   * Check for item duplication
   */
  async checkItemDuplication(glyphId, items) {
    // Verify seller has all items they claim to sell
    const glyph = await this.glyphCollection.findOne({ glyphId });

    if (!glyph) {
      return { valid: false, reason: 'Glyph not found' };
    }

    // This is simplified - in real system, check inventory
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    if (itemCount > 100) { // Arbitrary sanity check
      return { valid: false, reason: 'Suspiciously large quantity' };
    }

    return { valid: true };
  }

  /**
   * Check for suspicious trading patterns
   */
  async checkSuspiciousTradePattern(buyerId, sellerId, price) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const recentTrades = await this.tradeCollection
      .find({
        $or: [
          { buyerId, sellerId },
          { buyerId: sellerId, sellerId: buyerId }
        ],
        timestamp: { $gte: oneDayAgo }
      })
      .toArray();

    // Pattern: Circular trading (A -> B -> A)
    if (recentTrades.length > 3) {
      return {
        suspicious: true,
        pattern: 'Circular trading detected',
        frequency: recentTrades.length,
        severity: 'high'
      };
    }

    // Pattern: Same seller repeatedly at high prices
    const salesByCurrentSeller = recentTrades.filter(t => t.sellerId === sellerId);
    if (salesByCurrentSeller.length > 5 && price > this.config.tradeValueThreshold) {
      return {
        suspicious: true,
        pattern: 'Repeated high-value sales',
        frequency: salesByCurrentSeller.length,
        severity: 'medium'
      };
    }

    return { suspicious: false };
  }

  /**
   * Validate prestige reset
   */
  async validatePrestigeReset(glyphId) {
    console.log(`✓ Validating prestige reset: ${glyphId}`);

    const glyph = await this.glyphCollection.findOne({ glyphId });

    if (!glyph) {
      return { valid: false, reason: 'Glyph not found' };
    }

    // Check if glyph meets prestige requirements
    const xpRequired = 1000000; // Standard prestige requirement
    if (glyph.state.xp < xpRequired) {
      return {
        valid: false,
        reason: 'Insufficient XP for prestige reset',
        xp: glyph.state.xp,
        required: xpRequired
      };
    }

    // Check for prestige abuse (too frequent resets)
    const prestigeHistory = await this.auditCollection
      .find({
        glyphId,
        actionType: 'prestige-reset',
        timestamp: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
      })
      .toArray();

    if (prestigeHistory.length > 3) { // Max 3 resets per month
      await this.flagAnomaly(glyphId, 'prestige-abuse', {
        resets: prestigeHistory.length,
        maxAllowed: 3
      });

      return {
        valid: false,
        reason: 'Too many prestige resets in short time',
        resets: prestigeHistory.length
      };
    }

    return {
      valid: true,
      verified: true
    };
  }

  /**
   * Detect bot-like behavior
   */
  async detectBotBehavior(glyphId) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recentActions = await this.auditCollection
      .find({
        glyphId,
        timestamp: { $gte: oneHourAgo }
      })
      .toArray();

    const botSignals = {
      perfectTiming: 0,
      repetitiveActions: 0,
      nonHumanPatterns: 0,
      totalActions: recentActions.length
    };

    // Check for perfect timing (same action every N seconds)
    const actionTimestamps = recentActions.map(a => a.timestamp.getTime());
    const intervals = [];
    for (let i = 1; i < actionTimestamps.length; i++) {
      intervals.push(actionTimestamps[i] - actionTimestamps[i - 1]);
    }

    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length || 0;
    const intervalVariance = this.calculateVariance(intervals);

    if (intervalVariance < 1000) { // Very regular intervals
      botSignals.perfectTiming = intervals.length;
    }

    // Check for repetitive action types
    const actionTypes = {};
    for (const action of recentActions) {
      actionTypes[action.actionType] = (actionTypes[action.actionType] || 0) + 1;
    }

    const dominantAction = Math.max(...Object.values(actionTypes));
    if (dominantAction > recentActions.length * 0.8) { // 80% same action
      botSignals.repetitiveActions = dominantAction;
    }

    // Calculate bot score
    const botScore = (botSignals.perfectTiming + botSignals.repetitiveActions) / botSignals.totalActions;

    if (botScore > 0.7) { // 70% bot likelihood
      await this.flagAnomaly(glyphId, 'bot-behavior', {
        botScore: (botScore * 100).toFixed(2) + '%',
        signals: botSignals
      }, 'high');

      return {
        likelyBot: true,
        botScore,
        signals: botSignals
      };
    }

    return {
      likelyBot: false,
      botScore
    };
  }

  /**
   * Flag anomaly for investigation
   */
  async flagAnomaly(glyphId, type, details = {}, severity = 'medium') {
    const anomalyId = `anomaly-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const anomaly = {
      activityId: anomalyId,
      glyphId,
      type,
      severity,
      details,
      flaggedAt: new Date(),
      status: 'flagged',
      investigated: false
    };

    await this.activityCollection.insertOne(anomaly);
    this.flaggedUsers.add(glyphId);

    console.log(`⚠️ Anomaly flagged: ${type} (${severity}) for ${glyphId}`);

    return anomaly;
  }

  /**
   * Helper: Get expected XP range for quest type
   */
  getExpectedXpRange(questType) {
    const ranges = {
      daily: { min: 1, max: 50 },
      weekly: { min: 50, max: 200 },
      campaign: { min: 100, max: 500 },
      seasonal: { min: 200, max: 1000 }
    };

    return ranges[questType] || ranges.daily;
  }

  /**
   * Helper: Get max score increase per update
   */
  getMaxScoreIncrease(leaderboardType) {
    const increases = {
      xp: 1000,
      stage: 1,
      constellation: 50,
      'trading-profit': 100000,
      'guild-xp': 5000
    };

    return increases[leaderboardType] || 100;
  }

  /**
   * Helper: Get achievement definition
   */
  getAchievementDefinition(achievementId) {
    // Simplified - in real system, load from database
    const achievements = {
      'first-quest': { name: 'First Quest', conditions: ['completedAnyQuest'] },
      'quest-master': { name: 'Quest Master', conditions: ['completedQuests:100'] },
      'consensus-builder': { name: 'Consensus Builder', conditions: ['approvals:10'] }
    };

    return achievements[achievementId];
  }

  /**
   * Helper: Verify achievement conditions
   */
  async verifyAchievementConditions(glyphId, achievement) {
    // Simplified condition checking
    const glyph = await this.glyphCollection.findOne({ glyphId });

    if (!glyph) {
      return false;
    }

    // In real system, check each condition
    return true;
  }

  /**
   * Helper: Check if glyph has sufficient currency
   */
  hasSufficientCurrency(glyph, amount) {
    // Simplified - actual currency tracked in glyph data
    return true;
  }

  /**
   * Helper: Calculate variance of values
   */
  calculateVariance(values) {
    if (values.length === 0) return 0;

    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squareDiffs = values.map(v => Math.pow(v - mean, 2));
    const variance = squareDiffs.reduce((a, b) => a + b, 0) / values.length;

    return Math.sqrt(variance); // Standard deviation
  }

  /**
   * Load existing behavior profiles
   */
  async loadBehaviorProfiles() {
    // Load profiles from database for analysis
    console.log('📊 Loading behavior profiles...');
  }

  /**
   * Get anti-cheat report
   */
  async getAntiCheatReport() {
    const flaggedActivities = await this.activityCollection
      .find({})
      .toArray();

    const bySeverity = {
      low: flaggedActivities.filter(a => a.severity === 'low').length,
      medium: flaggedActivities.filter(a => a.severity === 'medium').length,
      high: flaggedActivities.filter(a => a.severity === 'high').length,
      critical: flaggedActivities.filter(a => a.severity === 'critical').length
    };

    const byType = {};
    for (const activity of flaggedActivities) {
      byType[activity.type] = (byType[activity.type] || 0) + 1;
    }

    return {
      timestamp: new Date(),
      flaggedGlyphs: this.flaggedUsers.size,
      totalActivities: flaggedActivities.length,
      bySeverity,
      byType,
      recentFlags: flaggedActivities.slice(-20),
      recommendations: [
        'Review critical severity activities immediately',
        'Investigate bot-like behavior patterns',
        'Monitor rapid progression glyphs',
        'Verify all high-value trades'
      ]
    };
  }
}

module.exports = AntiCheatSystem;
