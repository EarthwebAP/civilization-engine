/**
 * LEDONOVA Prestige & Progression System v1.0
 * Reset mechanics for hardcore players, with permanent rewards and escalating difficulty
 *
 * Features:
 * - Prestige reset mechanism
 * - Keep cosmetics/achievements on reset
 * - Prestige-exclusive cosmetics
 * - XP multipliers based on prestige level
 * - Prestige leaderboards
 * - Prestige-only content
 * - Escalating progression curves
 */

class PrestigeSystem {
  constructor(config = {}) {
    this.config = {
      prestigeRequirement: config.prestigeRequirement || 1000000, // XP needed
      basePrestigeReward: config.basePrestigeReward || 10000,
      maxPrestigeLevels: config.maxPrestigeLevels || 100,
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Player prestige data
    this.playerPrestige = new Map(); // glyphId -> { level, points, totalResets, xpMultiplier }

    // Prestige rewards
    this.prestigeRewards = new Map(); // prestige level -> reward definition

    // Prestige-exclusive cosmetics
    this.prestigeCosmetics = new Map(); // level -> cosmetic items

    // Prestige leaderboards
    this.prestigeLeaderboards = new Map();

    // Prestige progression curves
    this.progressionCurves = new Map();

    // Event handlers
    this.handlers = new Map();

    this.initializePrestige();
    this.log('Prestige System initialized');
  }

  /**
   * Initialize prestige system
   */
  initializePrestige() {
    this.definePrestigeRewards();
    this.definePrestigeCosmetics();
    this.defineProgressionCurves();
    this.initializeLeaderboards();
  }

  /**
   * Define prestige rewards by level
   */
  definePrestigeRewards() {
    const rewards = [
      // Prestige 1-5
      { level: 1, title: 'Prestige I', xpMultiplier: 1.10, cosmetic: 'prestige-1-skin', bonus: 5000 },
      { level: 2, title: 'Prestige II', xpMultiplier: 1.15, cosmetic: 'prestige-2-skin', bonus: 10000 },
      { level: 3, title: 'Prestige III', xpMultiplier: 1.20, cosmetic: 'prestige-3-skin', bonus: 15000 },
      { level: 4, title: 'Prestige IV', xpMultiplier: 1.25, cosmetic: 'prestige-4-skin', bonus: 20000 },
      { level: 5, title: 'Prestige V', xpMultiplier: 1.30, cosmetic: 'prestige-5-skin', bonus: 25000 },

      // Prestige 6-10
      { level: 6, title: 'Prestige VI', xpMultiplier: 1.35, cosmetic: 'prestige-6-skin', bonus: 30000 },
      { level: 7, title: 'Prestige VII', xpMultiplier: 1.40, cosmetic: 'prestige-7-skin', bonus: 35000 },
      { level: 8, title: 'Prestige VIII', xpMultiplier: 1.45, cosmetic: 'prestige-8-skin', bonus: 40000 },
      { level: 9, title: 'Prestige IX', xpMultiplier: 1.50, cosmetic: 'prestige-9-skin', bonus: 45000 },
      { level: 10, title: 'Prestige X', xpMultiplier: 1.60, cosmetic: 'prestige-10-skin', bonus: 50000, legendary: true },

      // Prestige 11-20
      { level: 11, title: 'Prestige XI', xpMultiplier: 1.70, cosmetic: 'prestige-11-skin', bonus: 60000 },
      { level: 12, title: 'Prestige XII', xpMultiplier: 1.80, cosmetic: 'prestige-12-skin', bonus: 70000 },
      { level: 13, title: 'Prestige XIII', xpMultiplier: 1.90, cosmetic: 'prestige-13-skin', bonus: 80000 },
      { level: 14, title: 'Prestige XIV', xpMultiplier: 2.00, cosmetic: 'prestige-14-skin', bonus: 90000 },
      { level: 15, title: 'Prestige XV', xpMultiplier: 2.15, cosmetic: 'prestige-15-skin', bonus: 100000 },

      // Prestige 20, 50, 100 (milestones)
      { level: 20, title: 'Prestige XX', xpMultiplier: 2.5, cosmetic: 'prestige-20-legendary-skin', bonus: 150000, legendary: true },
      { level: 50, title: 'Prestige L', xpMultiplier: 4.0, cosmetic: 'prestige-50-immortal-skin', bonus: 500000, immortal: true },
      { level: 100, title: 'Prestige C', xpMultiplier: 6.0, cosmetic: 'prestige-100-eternal-skin', bonus: 1000000, eternal: true }
    ];

    rewards.forEach(reward => {
      this.prestigeRewards.set(reward.level, reward);
    });
  }

  /**
   * Define prestige-exclusive cosmetics
   */
  definePrestigeCosmetics() {
    const cosmetics = {
      1: { skins: ['prestige-1-form'], titles: ['The Prestige'], badges: ['first-reset'] },
      2: { skins: ['prestige-2-form'], titles: ['Prestige Seeker'], badges: [] },
      3: { skins: ['prestige-3-form'], titles: ['Prestige Master'], badges: ['third-ascent'] },
      5: { skins: ['prestige-5-form'], titles: ['Eternal Seeker'], badges: ['prestige-badge-5'] },
      10: { skins: ['prestige-10-legendary-form'], titles: ['The Ascended X'], badges: ['prestige-legend-10'] },
      20: { skins: ['prestige-20-immortal-form'], titles: ['The Immortal'], badges: ['prestige-immortal-20'] },
      50: { skins: ['prestige-50-cosmic-form'], titles: ['The Cosmic One'], badges: ['prestige-cosmic-50'] },
      100: { skins: ['prestige-100-eternal-form'], titles: ['The Eternal'], badges: ['prestige-eternal-100'] }
    };

    cosmetics.forEach((items, level) => {
      this.prestigeCosmetics.set(level, items);
    });
  }

  /**
   * Define progression curves (XP needed per level)
   */
  defineProgressionCurves() {
    // Curve: exponential growth with prestige multiplier
    const baseCurve = (level) => {
      return Math.floor(100000 * Math.pow(1.2, level));
    };

    // Store for reference
    for (let i = 0; i <= this.config.maxPrestigeLevels; i++) {
      this.progressionCurves.set(i, baseCurve(i));
    }
  }

  /**
   * Initialize prestige leaderboards
   */
  initializeLeaderboards() {
    this.prestigeLeaderboards.set('level', {
      name: 'Prestige Level',
      entries: [],
      lastUpdated: Date.now()
    });

    this.prestigeLeaderboards.set('points', {
      name: 'Prestige Points',
      entries: [],
      lastUpdated: Date.now()
    });

    this.prestigeLeaderboards.set('resets', {
      name: 'Total Resets',
      entries: [],
      lastUpdated: Date.now()
    });
  }

  /**
   * Initialize player prestige data
   */
  initializePrestige(glyphId) {
    if (!this.playerPrestige.has(glyphId)) {
      this.playerPrestige.set(glyphId, {
        glyphId,
        level: 0,
        points: 0,
        totalResets: 0,
        xpMultiplier: 1.0,
        resets: [],
        prestigeExclusive: [],
        lastResetAt: null
      });
    }
  }

  /**
   * Check if player can prestige
   */
  canPrestige(glyphId, currentXp) {
    this.initializePrestige(glyphId);
    const prestige = this.playerPrestige.get(glyphId);

    if (prestige.level >= this.config.maxPrestigeLevels) {
      return { canPrestige: false, reason: 'Max prestige level reached' };
    }

    if (currentXp >= this.config.prestigeRequirement) {
      return { canPrestige: true, xpRequired: this.config.prestigeRequirement };
    }

    return {
      canPrestige: false,
      reason: 'Not enough XP',
      progress: (currentXp / this.config.prestigeRequirement * 100).toFixed(1) + '%',
      required: this.config.prestigeRequirement,
      current: currentXp
    };
  }

  /**
   * Perform prestige reset
   */
  prestigeReset(glyphId, currentXp, keepItems = {}) {
    const check = this.canPrestige(glyphId, currentXp);
    if (!check.canPrestige) {
      return { success: false, error: check.reason };
    }

    this.initializePrestige(glyphId);
    const prestige = this.playerPrestige.get(glyphId);

    // Increment level
    prestige.level++;

    // Award prestige points
    const prestigeReward = this.prestigeRewards.get(prestige.level);
    const baseReward = this.config.basePrestigeReward * prestige.level;
    prestige.points += baseReward;

    // Update XP multiplier
    if (prestigeReward) {
      prestige.xpMultiplier = prestigeReward.xpMultiplier;
    }

    // Record reset
    prestige.totalResets++;
    prestige.resets.push({
      level: prestige.level,
      resetAt: Date.now(),
      xpAtReset: currentXp,
      reward: baseReward
    });

    prestige.lastResetAt = Date.now();

    // Award prestige-exclusive cosmetics
    if (prestigeReward && prestigeReward.cosmetic) {
      prestige.prestigeExclusive.push({
        cosmetic: prestigeReward.cosmetic,
        level: prestige.level
      });
    }

    // Emit event
    this.emit('prestige-reset', {
      glyphId,
      newLevel: prestige.level,
      pointsEarned: baseReward,
      xpMultiplier: prestige.xpMultiplier,
      cosmetic: prestigeReward?.cosmetic,
      keepItems
    });

    this.log(`Prestige reset: ${glyphId} → Level ${prestige.level}`);

    return {
      success: true,
      newLevel: prestige.level,
      pointsEarned: baseReward,
      xpMultiplier: prestige.xpMultiplier,
      reward: prestigeReward,
      itemsToKeep: keepItems
    };
  }

  /**
   * Get prestige info
   */
  getPrestigeInfo(glyphId) {
    this.initializePrestige(glyphId);
    const prestige = this.playerPrestige.get(glyphId);

    const reward = this.prestigeRewards.get(prestige.level);
    const nextReward = this.prestigeRewards.get(prestige.level + 1);

    return {
      glyphId,
      level: prestige.level,
      points: prestige.points,
      totalResets: prestige.totalResets,
      xpMultiplier: prestige.xpMultiplier,
      title: reward?.title || 'Unprestiged',
      prestigeExclusive: prestige.prestigeExclusive,
      nextLevel: nextReward,
      resets: prestige.resets.slice(-5) // Last 5 resets
    };
  }

  /**
   * Get XP multiplier for player
   */
  getXpMultiplier(glyphId) {
    this.initializePrestige(glyphId);
    return this.playerPrestige.get(glyphId).xpMultiplier;
  }

  /**
   * Apply prestige multiplier to value
   */
  applyPrestigeMultiplier(glyphId, value) {
    const multiplier = this.getXpMultiplier(glyphId);
    return Math.floor(value * multiplier);
  }

  /**
   * Update prestige leaderboards
   */
  updateLeaderboards() {
    const levelBoard = this.prestigeLeaderboards.get('level');
    const pointsBoard = this.prestigeLeaderboards.get('points');
    const resetsBoard = this.prestigeLeaderboards.get('resets');

    const sorted = Array.from(this.playerPrestige.entries())
      .filter(([_, p]) => p.level > 0)
      .sort((a, b) => b[1].level - a[1].level);

    levelBoard.entries = sorted
      .slice(0, 100)
      .map(([glyphId, p], idx) => ({
        rank: idx + 1,
        glyphId,
        level: p.level,
        title: this.prestigeRewards.get(p.level)?.title || 'Unknown'
      }));

    pointsBoard.entries = Array.from(this.playerPrestige.entries())
      .sort((a, b) => b[1].points - a[1].points)
      .slice(0, 100)
      .map(([glyphId, p], idx) => ({
        rank: idx + 1,
        glyphId,
        points: p.points
      }));

    resetsBoard.entries = Array.from(this.playerPrestige.entries())
      .sort((a, b) => b[1].totalResets - a[1].totalResets)
      .slice(0, 100)
      .map(([glyphId, p], idx) => ({
        rank: idx + 1,
        glyphId,
        resets: p.totalResets
      }));
  }

  /**
   * Get prestige leaderboard
   */
  getLeaderboard(boardType = 'level', limit = 100) {
    const board = this.prestigeLeaderboards.get(boardType);
    return {
      type: boardType,
      entries: board.entries.slice(0, limit)
    };
  }

  /**
   * Get progression requirement for next level
   */
  getNextProgressionRequirement(currentLevel) {
    if (currentLevel >= this.config.maxPrestigeLevels) {
      return null;
    }

    return this.progressionCurves.get(currentLevel + 1);
  }

  /**
   * Get prestige statistics
   */
  getStats() {
    const prestigedPlayers = Array.from(this.playerPrestige.values()).filter(p => p.level > 0);

    return {
      totalPrestiges: this.playerPrestige.size,
      prestigedPlayers: prestigedPlayers.length,
      averagePrestigeLevel: (prestigedPlayers.reduce((sum, p) => sum + p.level, 0) / prestigedPlayers.length).toFixed(1),
      highestPrestige: prestigedPlayers.length > 0 ? Math.max(...prestigedPlayers.map(p => p.level)) : 0,
      totalResets: prestigedPlayers.reduce((sum, p) => sum + p.totalResets, 0),
      maxPrestigeLevels: this.config.maxPrestigeLevels
    };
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
      console.log('[Prestige System]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PrestigeSystem;
}
