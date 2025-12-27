/**
 * LEDONOVA Leaderboard System v1.0
 * Global rankings, seasonal leaderboards, category-specific rankings
 *
 * Features:
 * - Global leaderboards (all-time)
 * - Seasonal leaderboards (30-day reset)
 * - Category-specific leaderboards (XP, stage, trading, etc)
 * - Tier ranking system (Diamond, Platinum, Gold, Silver, Bronze)
 * - Rank change tracking
 * - Personal rank visibility
 * - Friend leaderboards
 */

class LeaderboardSystem {
  constructor(config = {}) {
    this.config = {
      maxLeaderboardSize: config.maxLeaderboardSize || 1000,
      topTierSize: config.topTierSize || 1, // Diamond tier
      tierSizes: config.tierSizes || {
        diamond: 1,
        platinum: 10,
        gold: 100,
        silver: 500,
        bronze: 1000
      },
      seasonDuration: config.seasonDuration || 30 * 24 * 60 * 60 * 1000, // 30 days
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Global leaderboards by type
    this.leaderboards = new Map();

    // Seasonal leaderboards (reset monthly)
    this.seasonalLeaderboards = new Map();

    // Current season info
    this.currentSeason = {
      number: 1,
      startTime: Date.now(),
      endTime: Date.now() + this.config.seasonDuration,
      theme: 'Spring Awakening'
    };

    // Rank history (track rank changes)
    this.rankHistory = new Map(); // glyphId -> { rank, tier, change, timestamp }

    // Leaderboard definitions
    this.definitions = new Map();

    // Event handlers
    this.handlers = new Map();

    this.init();
  }

  /**
   * Initialize leaderboard system
   */
  init() {
    // Create default leaderboards
    this.createLeaderboard('xp', {
      name: 'Experience',
      metric: 'xp',
      description: 'Ranked by total XP earned',
      icon: '⭐',
      rewardTier: 'prestige'
    });

    this.createLeaderboard('stage', {
      name: 'Stage Progress',
      metric: 'currentStage',
      description: 'Ranked by current stage reached',
      icon: '📈',
      rewardTier: 'speed'
    });

    this.createLeaderboard('constellation', {
      name: 'Constellation Leaders',
      metric: 'constellationSize',
      description: 'Largest constellations',
      icon: '⭐✨',
      rewardTier: 'social'
    });

    this.createLeaderboard('steward-approvals', {
      name: 'Steward Excellence',
      metric: 'approvalsCount',
      description: 'Most governance approvals',
      icon: '✓',
      rewardTier: 'governance'
    });

    this.createLeaderboard('conflicts-resolved', {
      name: 'Conflict Resolvers',
      metric: 'conflictsResolved',
      description: 'Most conflicts resolved',
      icon: '🛡️',
      rewardTier: 'governance'
    });

    this.createLeaderboard('net-worth', {
      name: 'Richest Glyphs',
      metric: 'netWorth',
      description: 'Highest net worth',
      icon: '💰',
      rewardTier: 'economic'
    });

    // Create seasonal versions
    this.createSeasonalLeaderboard('seasonal-xp', {
      name: 'Seasonal XP Race',
      metric: 'seasonalXpGain',
      description: 'Most XP gained this season',
      icon: '🔥',
      rewardTier: 'seasonal'
    });

    this.log('Leaderboard system initialized with 7 leaderboards');
  }

  /**
   * Create a leaderboard
   */
  createLeaderboard(id, definition) {
    this.definitions.set(id, definition);
    this.leaderboards.set(id, {
      id,
      entries: [], // Sorted array of { glyphId, score, rank, tier, change }
      lastUpdated: Date.now(),
      updateFrequency: 'realtime'
    });
  }

  /**
   * Create seasonal leaderboard
   */
  createSeasonalLeaderboard(id, definition) {
    this.definitions.set(id, definition);
    this.seasonalLeaderboards.set(id, {
      id,
      season: this.currentSeason.number,
      entries: [],
      lastUpdated: Date.now()
    });
  }

  /**
   * Update glyph score on leaderboard
   */
  updateGlyphScore(glyphId, leaderboardId, score, metadata = {}) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) {
      this.log(`Leaderboard not found: ${leaderboardId}`);
      return false;
    }

    // Find existing entry
    let entry = leaderboard.entries.find(e => e.glyphId === glyphId);
    const oldRank = entry ? entry.rank : null;

    if (entry) {
      // Update score
      entry.score = score;
      entry.lastUpdated = Date.now();
      entry.metadata = metadata;
    } else {
      // Create new entry
      entry = {
        glyphId,
        score,
        rank: leaderboard.entries.length + 1,
        tier: this.calculateTier(leaderboard.entries.length + 1),
        change: 0,
        firstAppearance: Date.now(),
        metadata
      };
      leaderboard.entries.push(entry);
    }

    // Resort leaderboard
    this.sortLeaderboard(leaderboardId);

    // Update rank and tier
    const newRank = leaderboard.entries.findIndex(e => e.glyphId === glyphId) + 1;
    entry.rank = newRank;
    entry.tier = this.calculateTier(newRank);
    entry.change = oldRank ? oldRank - newRank : 0; // Positive = up, negative = down

    // Trim to max size
    if (leaderboard.entries.length > this.config.maxLeaderboardSize) {
      leaderboard.entries = leaderboard.entries.slice(0, this.config.maxLeaderboardSize);
    }

    // Track rank change
    this.trackRankChange(glyphId, leaderboardId, newRank, entry.tier, entry.change);

    // Emit event
    this.emit('score-updated', {
      glyphId,
      leaderboardId,
      score,
      rank: newRank,
      tier: entry.tier,
      change: entry.change
    });

    return true;
  }

  /**
   * Update seasonal leaderboard
   */
  updateSeasonalScore(glyphId, leaderboardId, score, metadata = {}) {
    const leaderboard = this.seasonalLeaderboards.get(leaderboardId);
    if (!leaderboard) return false;

    // Find or create entry
    let entry = leaderboard.entries.find(e => e.glyphId === glyphId);

    if (entry) {
      entry.score = score;
      entry.metadata = metadata;
    } else {
      entry = {
        glyphId,
        score,
        tier: 'bronze',
        metadata
      };
      leaderboard.entries.push(entry);
    }

    // Resort
    this.sortLeaderboard(leaderboardId, true); // seasonal

    // Update ranks
    leaderboard.entries.forEach((e, idx) => {
      e.rank = idx + 1;
      e.tier = this.calculateTier(idx + 1);
    });

    this.emit('seasonal-score-updated', {
      glyphId,
      leaderboardId,
      season: this.currentSeason.number,
      score
    });

    return true;
  }

  /**
   * Sort leaderboard by score (descending)
   */
  sortLeaderboard(leaderboardId, isSeasonal = false) {
    const leaderboards = isSeasonal ? this.seasonalLeaderboards : this.leaderboards;
    const leaderboard = leaderboards.get(leaderboardId);

    if (!leaderboard) return;

    leaderboard.entries.sort((a, b) => b.score - a.score);
    leaderboard.lastUpdated = Date.now();
  }

  /**
   * Get leaderboard (top N entries)
   */
  getLeaderboard(leaderboardId, limit = 100) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    return {
      id: leaderboardId,
      name: this.definitions.get(leaderboardId).name,
      entries: leaderboard.entries.slice(0, limit).map((e, idx) => ({
        rank: idx + 1,
        glyphId: e.glyphId,
        score: e.score,
        tier: e.tier,
        change: e.change,
        metadata: e.metadata
      }))
    };
  }

  /**
   * Get seasonal leaderboard
   */
  getSeasonalLeaderboard(leaderboardId, limit = 100) {
    const leaderboard = this.seasonalLeaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    return {
      id: leaderboardId,
      season: leaderboard.season,
      name: this.definitions.get(leaderboardId).name,
      entries: leaderboard.entries.slice(0, limit).map((e, idx) => ({
        rank: idx + 1,
        glyphId: e.glyphId,
        score: e.score,
        tier: e.tier,
        metadata: e.metadata
      }))
    };
  }

  /**
   * Get glyph rank on leaderboard
   */
  getGlyphRank(glyphId, leaderboardId) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const entry = leaderboard.entries.find(e => e.glyphId === glyphId);
    if (!entry) return null;

    return {
      rank: entry.rank,
      tier: entry.tier,
      score: entry.score,
      change: entry.change,
      percentile: ((entry.rank / leaderboard.entries.length) * 100).toFixed(1) + '%'
    };
  }

  /**
   * Get friend leaderboard
   */
  getFriendLeaderboard(glyphId, friendList, leaderboardId, limit = 50) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const friendEntries = leaderboard.entries
      .filter(e => friendList.includes(e.glyphId) || e.glyphId === glyphId)
      .slice(0, limit);

    return {
      id: leaderboardId,
      yourRank: this.getGlyphRank(glyphId, leaderboardId),
      friends: friendEntries.map((e, idx) => ({
        rank: leaderboard.entries.indexOf(e) + 1,
        glyphId: e.glyphId,
        score: e.score,
        tier: e.tier,
        isFriend: friendList.includes(e.glyphId),
        isYou: e.glyphId === glyphId
      }))
    };
  }

  /**
   * Get glyph's all leaderboard positions
   */
  getGlyphAllPositions(glyphId) {
    const positions = {};

    this.leaderboards.forEach((leaderboard, leaderboardId) => {
      const rank = this.getGlyphRank(glyphId, leaderboardId);
      if (rank) {
        positions[leaderboardId] = rank;
      }
    });

    return positions;
  }

  /**
   * Calculate tier based on rank
   */
  calculateTier(rank) {
    const tierSizes = this.config.tierSizes;

    if (rank <= tierSizes.diamond) return 'diamond';
    if (rank <= tierSizes.diamond + tierSizes.platinum) return 'platinum';
    if (rank <= tierSizes.diamond + tierSizes.platinum + tierSizes.gold) return 'gold';
    if (rank <= tierSizes.diamond + tierSizes.platinum + tierSizes.gold + tierSizes.silver) return 'silver';
    if (rank <= this.config.maxLeaderboardSize) return 'bronze';

    return null; // Not ranked
  }

  /**
   * Get all leaderboards
   */
  getAllLeaderboards() {
    const result = [];

    this.leaderboards.forEach((leaderboard, id) => {
      result.push({
        id,
        name: this.definitions.get(id).name,
        description: this.definitions.get(id).description,
        icon: this.definitions.get(id).icon,
        size: leaderboard.entries.length,
        topScore: leaderboard.entries[0]?.score || 0
      });
    });

    return result;
  }

  /**
   * Track rank change for notifications
   */
  trackRankChange(glyphId, leaderboardId, newRank, tier, change) {
    const key = `${glyphId}-${leaderboardId}`;
    this.rankHistory.set(key, {
      rank: newRank,
      tier,
      change,
      timestamp: Date.now()
    });

    // Emit milestone events
    if (newRank === 1) {
      this.emit('milestone:rank-1', { glyphId, leaderboardId });
    } else if (newRank === 10) {
      this.emit('milestone:top-10', { glyphId, leaderboardId });
    } else if (newRank === 100) {
      this.emit('milestone:top-100', { glyphId, leaderboardId });
    }

    // Emit tier change
    if (change > 0) {
      this.emit('tier-promotion', { glyphId, leaderboardId, newTier: tier, change });
    } else if (change < 0) {
      this.emit('tier-demotion', { glyphId, leaderboardId, newTier: tier, change });
    }
  }

  /**
   * Reset seasonal leaderboard (monthly)
   */
  resetSeason() {
    const oldSeason = this.currentSeason.number;

    this.currentSeason = {
      number: oldSeason + 1,
      startTime: Date.now(),
      endTime: Date.now() + this.config.seasonDuration,
      theme: this.getSeasonTheme(oldSeason + 1)
    };

    // Create new seasonal leaderboards for new season
    this.seasonalLeaderboards.forEach((board, id) => {
      board.season = this.currentSeason.number;
      board.entries = [];
    });

    this.emit('season-reset', {
      oldSeason,
      newSeason: this.currentSeason.number,
      theme: this.currentSeason.theme
    });

    this.log(`Season reset: ${oldSeason} → ${this.currentSeason.number}`);
  }

  /**
   * Get season theme
   */
  getSeasonTheme(seasonNumber) {
    const themes = [
      'Spring Awakening',
      'Summer Conquest',
      'Autumn Harvest',
      'Winter Festival',
      'Fire Season',
      'Water Season',
      'Air Season',
      'Earth Season',
      'Chaos Month',
      'Light Season',
      'Shadow Season',
      'Ascension Month'
    ];

    return themes[(seasonNumber - 1) % themes.length];
  }

  /**
   * Get leaderboard statistics
   */
  getStats() {
    const stats = {
      totalLeaderboards: this.leaderboards.size,
      totalSeasonalLeaderboards: this.seasonalLeaderboards.size,
      totalRankedGlyphs: new Set([...this.leaderboards.values()].flatMap(lb => lb.entries.map(e => e.glyphId))).size,
      currentSeason: this.currentSeason.number,
      seasonTheme: this.currentSeason.theme,
      leaderboardStats: {}
    };

    this.leaderboards.forEach((board, id) => {
      stats.leaderboardStats[id] = {
        entries: board.entries.length,
        topScore: board.entries[0]?.score || 0,
        topGlyph: board.entries[0]?.glyphId || null
      };
    });

    return stats;
  }

  /**
   * Register event handler
   */
  on(event, handler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event).push(handler);
  }

  /**
   * Emit event
   */
  emit(event, data) {
    if (this.handlers.has(event)) {
      this.handlers.get(event).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          this.log(`Error in ${event} handler:`, error);
        }
      });
    }
  }

  /**
   * Logging utility
   */
  log(...args) {
    if (this.config.enableLogging) {
      console.log('[Leaderboard System]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LeaderboardSystem;
}
