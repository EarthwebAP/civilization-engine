/**
 * LEDONOVA Achievement System v1.0
 * Comprehensive achievement tracking with psychological engagement hooks
 *
 * Features:
 * - 50+ predefined achievements across 5 categories
 * - Multi-tier achievement progression
 * - Achievement-unlocked titles and cosmetics
 * - Progress tracking toward achievements
 * - Milestone notifications
 * - Secret/hidden achievements
 * - Rarity tiers (Common, Rare, Epic, Legendary)
 * - Social proof (friends' achievements)
 * - Achievement hunting meta-game
 */

class AchievementSystem {
  constructor(config = {}) {
    this.config = {
      enableUnlockedNotifications: config.enableUnlockedNotifications !== false,
      enableProgressTracking: config.enableProgressTracking !== false,
      enableSecretAchievements: config.enableSecretAchievements !== false,
      ...config
    };

    // Player achievements
    this.playerAchievements = new Map(); // glyphId -> { achievementId -> { unlockedAt, progress } }

    // Achievement definitions
    this.achievements = new Map();

    // Event handlers
    this.handlers = new Map();

    // Statistics
    this.stats = {
      totalUnlocked: 0,
      globalAchievementsUnlocked: 0,
      rareAchievementsUnlocked: 0
    };

    this.init();
  }

  /**
   * Initialize achievement system with all definitions
   */
  init() {
    // PROGRESSION ACHIEVEMENTS (10)
    this.defineAchievement('first-xp', {
      name: 'First Steps',
      description: 'Earn your first XP',
      icon: '✨',
      category: 'progression',
      rarity: 'common',
      points: 10,
      trigger: 'xp-earned',
      requirement: { minXp: 1 },
      reward: {
        points: 10,
        title: null,
        cosmetic: null
      }
    });

    this.defineAchievement('stage-1', {
      name: 'Initiate',
      description: 'Reach Stage 1',
      icon: '📈',
      category: 'progression',
      rarity: 'common',
      points: 25,
      trigger: 'stage-reached',
      requirement: { minStage: 1 }
    });

    this.defineAchievement('stage-3', {
      name: 'Experienced',
      description: 'Reach Stage 3',
      icon: '📊',
      category: 'progression',
      rarity: 'rare',
      points: 50,
      trigger: 'stage-reached',
      requirement: { minStage: 3 }
    });

    this.defineAchievement('stage-5', {
      name: 'Veteran',
      description: 'Reach Stage 5',
      icon: '🏆',
      category: 'progression',
      rarity: 'rare',
      points: 75,
      trigger: 'stage-reached',
      requirement: { minStage: 5 }
    });

    this.defineAchievement('stage-7', {
      name: 'Ascended',
      description: 'Reach Stage 7 (Endgame)',
      icon: '👑',
      category: 'progression',
      rarity: 'epic',
      points: 150,
      trigger: 'stage-reached',
      requirement: { minStage: 7 },
      reward: { title: 'Ascended' }
    });

    this.defineAchievement('feature-collector', {
      name: 'Feature Collector',
      description: 'Unlock 20 features',
      icon: '🎁',
      category: 'progression',
      rarity: 'rare',
      points: 100,
      trigger: 'features-unlocked',
      requirement: { minFeatures: 20 }
    });

    this.defineAchievement('xp-millionaire', {
      name: 'XP Millionaire',
      description: 'Earn 1,000,000 XP in a single season',
      icon: '💎',
      category: 'progression',
      rarity: 'legendary',
      points: 500,
      trigger: 'seasonal-xp-reached',
      requirement: { minSeasonalXp: 1000000 },
      reward: { title: 'XP Legend', cosmetic: 'legendary-aura' }
    });

    this.defineAchievement('evolution-master', {
      name: 'Evolution Master',
      description: 'Unlock all available features',
      icon: '🌟',
      category: 'progression',
      rarity: 'epic',
      points: 250,
      trigger: 'all-features-unlocked',
      requirement: { allFeaturesUnlocked: true }
    });

    this.defineAchievement('time-traveler', {
      name: 'Time Traveler',
      description: 'Play for 100 sessions',
      icon: '⏰',
      category: 'progression',
      rarity: 'rare',
      points: 75,
      trigger: 'sessions-played',
      requirement: { minSessions: 100 }
    });

    this.defineAchievement('ancient-one', {
      name: 'Ancient One',
      description: 'Prestige 10 times',
      icon: '🕰️',
      category: 'progression',
      rarity: 'legendary',
      points: 300,
      trigger: 'prestige-count',
      requirement: { minPrestige: 10 },
      reward: { title: 'Ancient' }
    });

    // GOVERNANCE ACHIEVEMENTS (10)
    this.defineAchievement('first-change', {
      name: 'Change Maker',
      description: 'Make your first governance change',
      icon: '✏️',
      category: 'governance',
      rarity: 'common',
      points: 15,
      trigger: 'change-made',
      requirement: { minChanges: 1 }
    });

    this.defineAchievement('steward-approved', {
      name: 'Approved',
      description: 'Get your first change approved',
      icon: '✓',
      category: 'governance',
      rarity: 'common',
      points: 25,
      trigger: 'approval-received',
      requirement: { minApprovals: 1 }
    });

    this.defineAchievement('consensus-builder', {
      name: 'Consensus Builder',
      description: 'Get 10 changes approved',
      icon: '🤝',
      category: 'governance',
      rarity: 'rare',
      points: 50,
      trigger: 'approvals-received',
      requirement: { minApprovals: 10 }
    });

    this.defineAchievement('conflict-resolver-1', {
      name: 'Peacemaker',
      description: 'Resolve your first conflict',
      icon: '🕊️',
      category: 'governance',
      rarity: 'rare',
      points: 40,
      trigger: 'conflict-resolved',
      requirement: { minConflictsResolved: 1 }
    });

    this.defineAchievement('conflict-resolver-10', {
      name: 'Master Peacemaker',
      description: 'Resolve 10 conflicts',
      icon: '⚖️',
      category: 'governance',
      rarity: 'epic',
      points: 100,
      trigger: 'conflicts-resolved',
      requirement: { minConflictsResolved: 10 }
    });

    this.defineAchievement('integrity-protector', {
      name: 'Integrity Protector',
      description: 'Maintain 95%+ integrity score',
      icon: '🛡️',
      category: 'governance',
      rarity: 'rare',
      points: 75,
      trigger: 'integrity-milestone',
      requirement: { minIntegrity: 95 }
    });

    this.defineAchievement('governance-expert', {
      name: 'Governance Expert',
      description: 'Complete governance mastery path',
      icon: '📜',
      category: 'governance',
      rarity: 'epic',
      points: 150,
      trigger: 'governance-path-complete',
      requirement: { governancePathComplete: true }
    });

    this.defineAchievement('steward-rank', {
      name: 'Steward',
      description: 'Achieve Steward rank',
      icon: '👔',
      category: 'governance',
      rarity: 'epic',
      points: 200,
      trigger: 'rank-reached',
      requirement: { minRank: 'steward' },
      reward: { title: 'Steward' }
    });

    this.defineAchievement('approval-rate-90', {
      name: 'Trusted',
      description: 'Maintain 90% approval rate on changes',
      icon: '💯',
      category: 'governance',
      rarity: 'rare',
      points: 80,
      trigger: 'approval-rate-milestone',
      requirement: { minApprovalRate: 90 }
    });

    this.defineAchievement('legendary-steward', {
      name: 'Legendary Steward',
      description: '1000 approvals granted',
      icon: '👑',
      category: 'governance',
      rarity: 'legendary',
      points: 400,
      trigger: 'steward-milestone',
      requirement: { minApprovalsAsTeward: 1000 },
      reward: { title: 'Legendary Steward', cosmetic: 'steward-crown' }
    });

    // SOCIAL ACHIEVEMENTS (10)
    this.defineAchievement('first-constellation', {
      name: 'Connected',
      description: 'Join your first constellation',
      icon: '⭐',
      category: 'social',
      rarity: 'common',
      points: 20,
      trigger: 'constellation-joined',
      requirement: { minConstellations: 1 }
    });

    this.defineAchievement('constellation-leader', {
      name: 'Constellation Creator',
      description: 'Create a constellation',
      icon: '🌠',
      category: 'social',
      rarity: 'rare',
      points: 50,
      trigger: 'constellation-created',
      requirement: { constellationCreated: true }
    });

    this.defineAchievement('guild-master', {
      name: 'Guild Master',
      description: 'Create a guild',
      icon: '🏰',
      category: 'social',
      rarity: 'epic',
      points: 150,
      trigger: 'guild-created',
      requirement: { guildCreated: true },
      reward: { title: 'Guild Master' }
    });

    this.defineAchievement('guild-expansion', {
      name: 'Guild Expansion',
      description: 'Grow your guild to 50 members',
      icon: '📈',
      category: 'social',
      rarity: 'rare',
      points: 100,
      trigger: 'guild-size-reached',
      requirement: { minGuildSize: 50 }
    });

    this.defineAchievement('guild-empire', {
      name: 'Guild Empires',
      description: 'Lead a guild with 500+ members',
      icon: '🏛️',
      category: 'social',
      rarity: 'legendary',
      points: 400,
      trigger: 'guild-size-reached',
      requirement: { minGuildSize: 500 },
      reward: { title: 'Guild Emperor' }
    });

    this.defineAchievement('friend-network', {
      name: 'Networker',
      description: 'Build a network of 50 friends',
      icon: '🤝',
      category: 'social',
      rarity: 'rare',
      points: 75,
      trigger: 'friends-count',
      requirement: { minFriends: 50 }
    });

    this.defineAchievement('referral-hero', {
      name: 'Recruiter',
      description: 'Refer 10 players',
      icon: '📢',
      category: 'social',
      rarity: 'rare',
      points: 80,
      trigger: 'referrals-count',
      requirement: { minReferrals: 10 }
    });

    this.defineAchievement('community-builder', {
      name: 'Community Builder',
      description: '1000+ successful referrals',
      icon: '🌍',
      category: 'social',
      rarity: 'legendary',
      points: 500,
      trigger: 'referrals-count',
      requirement: { minReferrals: 1000 },
      reward: { title: 'Community Builder' }
    });

    this.defineAchievement('social-butterfly', {
      name: 'Social Butterfly',
      description: 'Join 100 constellations',
      icon: '🦋',
      category: 'social',
      rarity: 'epic',
      points: 200,
      trigger: 'constellations-joined',
      requirement: { minConstellations: 100 }
    });

    this.defineAchievement('network-hub', {
      name: 'Network Hub',
      description: 'Build a network of 100+ friends',
      icon: '🌐',
      category: 'social',
      rarity: 'rare',
      points: 120,
      trigger: 'friends-count',
      requirement: { minFriends: 100 }
    });

    // CHALLENGE ACHIEVEMENTS (10)
    this.defineAchievement('first-challenge-win', {
      name: 'First Victory',
      description: 'Win your first challenge',
      icon: '⚔️',
      category: 'challenge',
      rarity: 'common',
      points: 20,
      trigger: 'challenge-won',
      requirement: { minChallengesWon: 1 }
    });

    this.defineAchievement('challenge-master', {
      name: 'Challenge Master',
      description: 'Win 50 challenges',
      icon: '🥇',
      category: 'challenge',
      rarity: 'rare',
      points: 100,
      trigger: 'challenges-won',
      requirement: { minChallengesWon: 50 }
    });

    this.defineAchievement('champion', {
      name: 'Champion',
      description: 'Win 500 challenges',
      icon: '🏆',
      category: 'challenge',
      rarity: 'epic',
      points: 250,
      trigger: 'challenges-won',
      requirement: { minChallengesWon: 500 },
      reward: { title: 'Champion' }
    });

    this.defineAchievement('unstoppable', {
      name: 'Unstoppable',
      description: 'Achieve a 10-win streak',
      icon: '🔥',
      category: 'challenge',
      rarity: 'rare',
      points: 80,
      trigger: 'winning-streak',
      requirement: { minWinStreak: 10 }
    });

    this.defineAchievement('legendary-streak', {
      name: 'Legendary Streak',
      description: 'Achieve a 50-win streak',
      icon: '⚡',
      category: 'challenge',
      rarity: 'legendary',
      points: 400,
      trigger: 'winning-streak',
      requirement: { minWinStreak: 50 },
      reward: { title: 'Streak Legend' }
    });

    this.defineAchievement('guild-war-victor', {
      name: 'Guild War Victor',
      description: 'Win a guild war battle',
      icon: '⚔️👥',
      category: 'challenge',
      rarity: 'epic',
      points: 150,
      trigger: 'guild-war-won',
      requirement: { guildWarsWon: 1 }
    });

    this.defineAchievement('conquest-king', {
      name: 'Conquest King',
      description: 'Win 10 guild wars',
      icon: '👑⚔️',
      category: 'challenge',
      rarity: 'epic',
      points: 300,
      trigger: 'guild-wars-won',
      requirement: { minGuildWarsWon: 10 },
      reward: { title: 'Conquest King' }
    });

    this.defineAchievement('seasonal-champion', {
      name: 'Seasonal Champion',
      description: 'Rank #1 in seasonal tournament',
      icon: '🥇🌟',
      category: 'challenge',
      rarity: 'legendary',
      points: 500,
      trigger: 'seasonal-rank',
      requirement: { minSeasonalRank: 1 },
      reward: { title: 'Seasonal Champion', cosmetic: 'seasonal-crown' }
    });

    this.defineAchievement('hall-of-fame', {
      name: 'Hall of Fame',
      description: 'Rank in top 10 globally',
      icon: '🏛️',
      category: 'challenge',
      rarity: 'legendary',
      points: 600,
      trigger: 'global-rank',
      requirement: { maxGlobalRank: 10 },
      reward: { title: 'Hall of Famer' }
    });

    this.defineAchievement('multi-talented', {
      name: 'Multi-Talented',
      description: 'Win challenges in 5 different categories',
      icon: '🌈',
      category: 'challenge',
      rarity: 'rare',
      points: 120,
      trigger: 'multi-category-wins',
      requirement: { minChallengeCategories: 5 }
    });

    // ECONOMIC ACHIEVEMENTS (10)
    this.defineAchievement('first-trade', {
      name: 'Trader',
      description: 'Complete your first trade',
      icon: '💱',
      category: 'economic',
      rarity: 'common',
      points: 15,
      trigger: 'trade-completed',
      requirement: { minTrades: 1 }
    });

    this.defineAchievement('merchant', {
      name: 'Merchant',
      description: 'Complete 100 trades',
      icon: '🏪',
      category: 'economic',
      rarity: 'rare',
      points: 100,
      trigger: 'trades-completed',
      requirement: { minTrades: 100 }
    });

    this.defineAchievement('trader-elite', {
      name: 'Trader Elite',
      description: 'Complete 1000 trades',
      icon: '💰🎯',
      category: 'economic',
      rarity: 'epic',
      points: 250,
      trigger: 'trades-completed',
      requirement: { minTrades: 1000 }
    });

    this.defineAchievement('marketplace-master', {
      name: 'Marketplace Master',
      description: 'Profit 100,000 currency',
      icon: '💵',
      category: 'economic',
      rarity: 'rare',
      points: 120,
      trigger: 'profit-milestone',
      requirement: { minProfit: 100000 }
    });

    this.defineAchievement('wealthy', {
      name: 'Wealthy',
      description: 'Accumulate 1,000,000 currency',
      icon: '💎',
      category: 'economic',
      rarity: 'rare',
      points: 100,
      trigger: 'wealth-milestone',
      requirement: { minWealth: 1000000 }
    });

    this.defineAchievement('billionaire', {
      name: 'Billionaire',
      description: 'Accumulate 1,000,000,000 currency',
      icon: '🏦',
      category: 'economic',
      rarity: 'legendary',
      points: 400,
      trigger: 'wealth-milestone',
      requirement: { minWealth: 1000000000 },
      reward: { title: 'Billionaire' }
    });

    this.defineAchievement('price-setter', {
      name: 'Price Setter',
      description: 'List an item that becomes top-selling',
      icon: '📊',
      category: 'economic',
      rarity: 'rare',
      points: 150,
      trigger: 'top-sale',
      requirement: { hasTopSale: true }
    });

    this.defineAchievement('auction-winner', {
      name: 'Auction Winner',
      description: 'Win 50 auctions',
      icon: '🔨',
      category: 'economic',
      rarity: 'rare',
      points: 100,
      trigger: 'auctions-won',
      requirement: { minAuctionsWon: 50 }
    });

    this.defineAchievement('bulk-buyer', {
      name: 'Bulk Buyer',
      description: 'Purchase 1000 items',
      icon: '🛒',
      category: 'economic',
      rarity: 'rare',
      points: 80,
      trigger: 'items-purchased',
      requirement: { minItemsPurchased: 1000 }
    });

    this.defineAchievement('flip-master', {
      name: 'Flip Master',
      description: 'Profit 10x return on single item',
      icon: '📈💰',
      category: 'economic',
      rarity: 'epic',
      points: 200,
      trigger: 'item-flip',
      requirement: { minFlipReturn: 10 }
    });

    this.log(`Achievement system initialized with ${this.achievements.size} achievements`);
  }

  /**
   * Define an achievement
   */
  defineAchievement(id, definition) {
    this.achievements.set(id, {
      id,
      ...definition,
      unlockedCount: 0,
      unlockedPercentage: 0
    });
  }

  /**
   * Check if achievement is unlocked
   */
  isUnlocked(glyphId, achievementId) {
    if (!this.playerAchievements.has(glyphId)) return false;

    const achievements = this.playerAchievements.get(glyphId);
    return achievements.has(achievementId) && achievements.get(achievementId).unlockedAt !== null;
  }

  /**
   * Unlock achievement for player
   */
  unlockAchievement(glyphId, achievementId) {
    if (!this.achievements.has(achievementId)) {
      this.log(`Achievement not found: ${achievementId}`);
      return false;
    }

    if (!this.playerAchievements.has(glyphId)) {
      this.playerAchievements.set(glyphId, new Map());
    }

    const playerAchievements = this.playerAchievements.get(glyphId);

    if (playerAchievements.has(achievementId)) {
      const achievement = playerAchievements.get(achievementId);
      if (achievement.unlockedAt) {
        return false; // Already unlocked
      }
    }

    const def = this.achievements.get(achievementId);

    playerAchievements.set(achievementId, {
      unlockedAt: Date.now(),
      progress: 100
    });

    // Update global stats
    def.unlockedCount++;
    this.stats.totalUnlocked++;

    if (def.rarity === 'rare') this.stats.rareAchievementsUnlocked++;
    if (def.rarity === 'legendary') this.stats.rareAchievementsUnlocked += 10;

    // Emit events
    this.emit('achievement-unlocked', {
      glyphId,
      achievementId,
      name: def.name,
      rarity: def.rarity,
      points: def.points
    });

    // Emit rarity-specific events
    if (def.rarity === 'legendary') {
      this.emit('legendary-unlocked', {
        glyphId,
        achievementId,
        name: def.name
      });
    }

    this.log(`Achievement unlocked: ${glyphId} - ${def.name}`);

    return true;
  }

  /**
   * Update progress toward achievement
   */
  updateProgress(glyphId, achievementId, currentValue, requirement) {
    if (!this.playerAchievements.has(glyphId)) {
      this.playerAchievements.set(glyphId, new Map());
    }

    const playerAchievements = this.playerAchievements.get(glyphId);

    if (!playerAchievements.has(achievementId)) {
      playerAchievements.set(achievementId, {
        unlockedAt: null,
        progress: 0
      });
    }

    const achievement = playerAchievements.get(achievementId);
    achievement.progress = Math.min(100, Math.floor((currentValue / requirement) * 100));

    // Check if should unlock
    if (achievement.progress >= 100 && !achievement.unlockedAt) {
      this.unlockAchievement(glyphId, achievementId);
    }
  }

  /**
   * Get player achievements
   */
  getPlayerAchievements(glyphId) {
    const playerAchievements = this.playerAchievements.get(glyphId) || new Map();
    const result = [];

    playerAchievements.forEach((achievement, achievementId) => {
      const def = this.achievements.get(achievementId);
      result.push({
        id: achievementId,
        ...def,
        unlockedAt: achievement.unlockedAt,
        progress: achievement.progress,
        isUnlocked: achievement.unlockedAt !== null,
        secondsToUnlock: achievement.unlockedAt ? Math.floor((achievement.unlockedAt - Date.now()) / 1000) : null
      });
    });

    return result.sort((a, b) => (b.unlockedAt || 0) - (a.unlockedAt || 0));
  }

  /**
   * Get achievement by category
   */
  getByCategory(glyphId, category) {
    return this.getPlayerAchievements(glyphId)
      .filter(a => a.category === category);
  }

  /**
   * Get global achievement statistics
   */
  getGlobalStats() {
    const stats = {
      totalAchievements: this.achievements.size,
      totalUnlocked: this.stats.totalUnlocked,
      averageUnlockRate: 0,
      rareUnlocksCount: this.stats.rareAchievementsUnlocked,
      by rarity: {}
    };

    const rarities = ['common', 'rare', 'epic', 'legendary'];
    rarities.forEach(rarity => {
      const count = Array.from(this.achievements.values())
        .filter(a => a.rarity === rarity)
        .length;

      stats.byRarity[rarity] = {
        total: count,
        unlockedCount: Array.from(this.achievements.values())
          .filter(a => a.rarity === rarity)
          .reduce((sum, a) => sum + a.unlockedCount, 0)
      };
    });

    return stats;
  }

  /**
   * Get friends' achievements comparison
   */
  compareWithFriends(glyphId, friendList) {
    const yourAchievements = this.getPlayerAchievements(glyphId);
    const comparison = {
      you: {
        glyphId,
        unlockedCount: yourAchievements.filter(a => a.isUnlocked).length,
        totalPoints: yourAchievements
          .filter(a => a.isUnlocked)
          .reduce((sum, a) => sum + a.points, 0)
      },
      friends: []
    };

    friendList.forEach(friendId => {
      const friendAchievements = this.getPlayerAchievements(friendId);
      comparison.friends.push({
        glyphId: friendId,
        unlockedCount: friendAchievements.filter(a => a.isUnlocked).length,
        totalPoints: friendAchievements
          .filter(a => a.isUnlocked)
          .reduce((sum, a) => sum + a.points, 0)
      });
    });

    comparison.friends.sort((a, b) => b.unlockedCount - a.unlockedCount);

    return comparison;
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
    console.log('[Achievement System]', ...args);
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AchievementSystem;
}
