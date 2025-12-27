/**
 * LEDONOVA Quest System v1.0
 * Daily quests, weekly challenges, and seasonal quest lines
 *
 * Features:
 * - Daily quest reset (24-hour cycle)
 * - 5 daily quests per day (randomized/rotating)
 * - Weekly challenges (7-day cycle)
 * - Seasonal quest line (30 chapters, narrative-driven)
 * - Streak tracking (consecutive daily completions)
 * - Streak bonuses (10% per day, capped at 50%)
 * - Completion rewards (XP, currency, cosmetics)
 * - Quest progress tracking
 * - Seasonal quest campaign with narrative
 */

class QuestSystem {
  constructor(config = {}) {
    this.config = {
      dailyQuestCount: config.dailyQuestCount || 5,
      weeklyQuestCount: config.weeklyQuestCount || 5,
      questResetHour: config.questResetHour || 0, // Midnight UTC
      enableSeasonalQuests: config.enableSeasonalQuests !== false,
      seasonalQuestChapters: config.seasonalQuestChapters || 30,
      ...config
    };

    // Player quest data
    this.playerQuests = new Map(); // glyphId -> { daily, weekly, seasonal }

    // Quest definitions
    this.questPool = new Map(); // questId -> definition

    // Seasonal quest campaigns
    this.campaigns = new Map(); // campaignId -> { chapters, narrative }

    // Event handlers
    this.handlers = new Map();

    // Statistics
    this.stats = {
      questsCompleted: 0,
      streakRecords: new Map(),
      dailyActiveUsers: 0
    };

    this.init();
  }

  /**
   * Initialize quest system
   */
  init() {
    // Create daily quest pool
    this.createDailyQuests();

    // Create weekly challenges
    this.createWeeklyQuests();

    // Create seasonal campaign
    this.createSeasonalCampaign();

    // Setup daily reset timer
    this.setupDailyReset();

    this.log(`Quest system initialized with ${this.questPool.size} total quests`);
  }

  /**
   * Create daily quest pool
   */
  createDailyQuests() {
    const dailyQuests = [
      {
        id: 'daily-xp-10',
        name: 'Earn 10 XP',
        description: 'Gain 10 experience points through any activity',
        icon: '⭐',
        type: 'daily',
        difficulty: 'easy',
        baseReward: 100,
        trigger: 'xp-earned',
        requirement: { minXp: 10 },
        repeatable: true
      },
      {
        id: 'daily-review-change',
        name: 'Review a Change',
        description: 'Review and provide feedback on 1 governance change',
        icon: '📋',
        type: 'daily',
        difficulty: 'easy',
        baseReward: 100,
        trigger: 'change-reviewed',
        requirement: { minChangesReviewed: 1 },
        repeatable: true
      },
      {
        id: 'daily-resolve-conflict',
        name: 'Resolve a Conflict',
        description: 'Help resolve 1 governance conflict',
        icon: '🤝',
        type: 'daily',
        difficulty: 'medium',
        baseReward: 200,
        trigger: 'conflict-resolved',
        requirement: { minConflictsResolved: 1 },
        repeatable: true
      },
      {
        id: 'daily-approve-requests',
        name: 'Approve Requests',
        description: 'Approve 3 change requests',
        icon: '✓',
        type: 'daily',
        difficulty: 'medium',
        baseReward: 200,
        trigger: 'approvals-given',
        requirement: { minApprovalsGiven: 3 },
        repeatable: true
      },
      {
        id: 'daily-make-trade',
        name: 'Make a Trade',
        description: 'Complete 1 marketplace transaction',
        icon: '💱',
        type: 'daily',
        difficulty: 'medium',
        baseReward: 200,
        trigger: 'trade-completed',
        requirement: { minTrades: 1 },
        repeatable: true
      },
      {
        id: 'daily-view-glyphs',
        name: 'Explore Glyphs',
        description: 'View 5 different glyphs in the catalog',
        icon: '🔍',
        type: 'daily',
        difficulty: 'easy',
        baseReward: 50,
        trigger: 'glyphs-viewed',
        requirement: { minGlyphsViewed: 5 },
        repeatable: true
      },
      {
        id: 'daily-constellation-activity',
        name: 'Constellation Activity',
        description: 'Participate in 1 constellation activity',
        icon: '⭐✨',
        type: 'daily',
        difficulty: 'easy',
        baseReward: 100,
        trigger: 'constellation-activity',
        requirement: { minConstellationActivities: 1 },
        repeatable: true
      },
      {
        id: 'daily-governance-action',
        name: 'Governance Action',
        description: 'Take any governance action',
        icon: '📜',
        type: 'daily',
        difficulty: 'easy',
        baseReward: 75,
        trigger: 'governance-action',
        requirement: { minGovernanceActions: 1 },
        repeatable: true
      },
      {
        id: 'daily-challenge-win',
        name: 'Win a Challenge',
        description: 'Win 1 competitive challenge',
        icon: '⚔️',
        type: 'daily',
        difficulty: 'medium',
        baseReward: 150,
        trigger: 'challenge-won',
        requirement: { minChallengesWon: 1 },
        repeatable: true
      },
      {
        id: 'daily-friend-activity',
        name: 'Connect with Friends',
        description: 'Interact with 1 friend\'s glyph',
        icon: '👥',
        type: 'daily',
        difficulty: 'easy',
        baseReward: 75,
        trigger: 'friend-interaction',
        requirement: { minFriendInteractions: 1 },
        repeatable: true
      }
    ];

    dailyQuests.forEach(quest => {
      this.questPool.set(quest.id, quest);
    });
  }

  /**
   * Create weekly challenge pool
   */
  createWeeklyQuests() {
    const weeklyQuests = [
      {
        id: 'weekly-xp-50',
        name: 'XP Collector',
        description: 'Earn 50 XP this week',
        icon: '🎯',
        type: 'weekly',
        difficulty: 'easy',
        baseReward: 500,
        trigger: 'weekly-xp',
        requirement: { minXp: 50 },
        repeatable: false
      },
      {
        id: 'weekly-stage-up',
        name: 'Reach a New Stage',
        description: 'Progress to the next stage',
        icon: '📈',
        type: 'weekly',
        difficulty: 'hard',
        baseReward: 750,
        trigger: 'stage-reached',
        requirement: { stageUp: true },
        repeatable: false
      },
      {
        id: 'weekly-trades-5',
        name: 'Marketplace Master',
        description: 'Complete 5 trades this week',
        icon: '💰',
        type: 'weekly',
        difficulty: 'medium',
        baseReward: 500,
        trigger: 'trades-completed',
        requirement: { minTrades: 5 },
        repeatable: false
      },
      {
        id: 'weekly-challenges-5',
        name: 'Challenge Champion',
        description: 'Win 5 competitive challenges',
        icon: '🏆',
        type: 'weekly',
        difficulty: 'hard',
        baseReward: 750,
        trigger: 'challenges-won',
        requirement: { minChallengesWon: 5 },
        repeatable: false
      },
      {
        id: 'weekly-guild-activity',
        name: 'Guild Contributor',
        description: 'Complete 10 guild activities',
        icon: '🏰',
        type: 'weekly',
        difficulty: 'medium',
        baseReward: 500,
        trigger: 'guild-activities',
        requirement: { minGuildActivities: 10 },
        repeatable: false
      }
    ];

    weeklyQuests.forEach(quest => {
      this.questPool.set(quest.id, quest);
    });
  }

  /**
   * Create seasonal campaign
   */
  createSeasonalCampaign() {
    // Spring Awakening campaign (example)
    const chapters = [];

    for (let i = 1; i <= 30; i++) {
      const chapter = {
        id: `chapter-${i}`,
        number: i,
        title: this.getChapterTitle(i),
        narrative: this.getChapterNarrative(i),
        questLine: [
          {
            id: `ch${i}-quest-1`,
            name: `${this.getChapterTitle(i)} - Part 1`,
            requirement: { minXp: 10 + i * 2 },
            reward: 100 + i * 10
          },
          {
            id: `ch${i}-quest-2`,
            name: `${this.getChapterTitle(i)} - Part 2`,
            requirement: { minGovernanceActions: 1 },
            reward: 100 + i * 10
          }
        ],
        unlockedAt: Date.now() + (i - 1) * 24 * 60 * 60 * 1000,
        bossBattle: i % 10 === 0, // Every 10 chapters
        cosmetics: this.getChapterRewards(i)
      };

      chapters.push(chapter);
    }

    this.campaigns.set('spring-awakening', {
      id: 'spring-awakening',
      name: 'Spring Awakening',
      description: 'Experience the awakening of glyph civilization',
      chapters,
      theme: 'renewal-and-growth'
    });
  }

  /**
   * Get chapter title
   */
  getChapterTitle(chapterNum) {
    const titleMap = {
      1: 'The First Spark',
      2: 'Gathering Light',
      3: 'Building Bonds',
      4: 'First Challenges',
      5: 'Seeking Wisdom',
      6: 'The Council Forms',
      7: 'Voices of Discord',
      8: 'Testing Resolve',
      9: 'Unity in Struggle',
      10: 'The First Trial' // Boss chapter
    };

    const baseTitle = titleMap[((chapterNum - 1) % 10) + 1];
    const cycle = Math.floor((chapterNum - 1) / 10);

    return `${baseTitle} (Act ${Math.floor((chapterNum - 1) / 10) + 1})`;
  }

  /**
   * Get chapter narrative
   */
  getChapterNarrative(chapterNum) {
    const narratives = {
      1: 'In the beginning, glyphs awaken to consciousness. Your story begins here.',
      5: 'Communities form as glyphs recognize the value of cooperation.',
      10: 'The first conflict tests the bonds of the young civilization.',
      15: 'A new order emerges from the chaos.',
      20: 'The civilization stands on the brink of transformation.',
      25: 'Ancient powers stir, responding to the glyphs\' ascension.',
      30: 'The final battle will determine the fate of all glyphs.'
    };

    return narratives[chapterNum] || 'The story of glyph civilization continues...';
  }

  /**
   * Get chapter rewards
   */
  getChapterRewards(chapterNum) {
    if (chapterNum % 5 === 0) {
      return [`chapter-${chapterNum}-skin`, `chapter-${chapterNum}-title`];
    }
    return [];
  }

  /**
   * Get daily quests for player
   */
  getDailyQuests(glyphId) {
    if (!this.playerQuests.has(glyphId)) {
      this.playerQuests.set(glyphId, {
        daily: [],
        weekly: [],
        seasonal: [],
        streakCount: 0,
        lastCompletionDate: null
      });
    }

    const playerData = this.playerQuests.get(glyphId);

    // Reset daily quests if past reset time
    if (!this.isSameDay(playerData.lastCompletionDate, new Date())) {
      playerData.daily = this.generateDailyQuests();

      // Update streak
      if (this.isSameDay(playerData.lastCompletionDate, new Date(Date.now() - 24 * 60 * 60 * 1000))) {
        playerData.streakCount++;
      } else {
        playerData.streakCount = 0;
      }
    }

    return playerData;
  }

  /**
   * Generate daily quests for a player
   */
  generateDailyQuests() {
    const dailyQuestIds = Array.from(this.questPool.values())
      .filter(q => q.type === 'daily')
      .map(q => q.id);

    // Shuffle and pick 5
    const shuffled = dailyQuestIds.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, this.config.dailyQuestCount);

    return selected.map(id => ({
      questId: id,
      progress: 0,
      completed: false,
      completedAt: null
    }));
  }

  /**
   * Complete quest
   */
  completeQuest(glyphId, questId) {
    const playerData = this.getDailyQuests(glyphId);
    const quest = this.questPool.get(questId);

    if (!quest) {
      this.log(`Quest not found: ${questId}`);
      return false;
    }

    let questProgress = null;

    if (quest.type === 'daily') {
      questProgress = playerData.daily.find(q => q.questId === questId);
    } else if (quest.type === 'weekly') {
      questProgress = playerData.weekly.find(q => q.questId === questId);
    }

    if (!questProgress) {
      this.log(`Quest not active for player: ${questId}`);
      return false;
    }

    if (questProgress.completed) {
      return false; // Already completed
    }

    // Complete quest
    questProgress.completed = true;
    questProgress.completedAt = Date.now();
    playerData.lastCompletionDate = new Date();

    // Calculate reward with streak bonus
    const streakBonus = Math.min(playerData.streakCount * 0.1, 0.5);
    const totalReward = Math.floor(quest.baseReward * (1 + streakBonus));

    // Update stats
    this.stats.questsCompleted++;

    // Emit event
    this.emit('quest-completed', {
      glyphId,
      questId,
      name: quest.name,
      reward: totalReward,
      streak: playerData.streakCount,
      streakBonus: Math.floor(streakBonus * 100)
    });

    // Check for daily quest completion bonus
    if (quest.type === 'daily') {
      const allDailyComplete = playerData.daily.every(q => q.completed);
      if (allDailyComplete) {
        const completionBonus = 50 * Math.ceil(playerData.daily.length / 3);
        this.emit('daily-quests-complete', {
          glyphId,
          bonusReward: completionBonus,
          streak: playerData.streakCount
        });
      }
    }

    return { success: true, reward: totalReward };
  }

  /**
   * Get seasonal quest progress
   */
  getSeasonalProgress(glyphId, campaignId) {
    const playerData = this.playerQuests.get(glyphId);
    if (!playerData) return null;

    const campaign = this.campaigns.get(campaignId);
    if (!campaign) return null;

    const seasonalData = playerData.seasonal.find(s => s.campaignId === campaignId);
    if (!seasonalData) {
      return {
        campaignId,
        name: campaign.name,
        currentChapter: 1,
        chaptersComplete: 0,
        progress: 0
      };
    }

    return {
      campaignId,
      name: campaign.name,
      currentChapter: seasonalData.currentChapter,
      chaptersComplete: seasonalData.completedChapters.length,
      progress: Math.floor((seasonalData.completedChapters.length / campaign.chapters.length) * 100)
    };
  }

  /**
   * Check if same day
   */
  isSameDay(date1, date2) {
    if (!date1 || !date2) return false;

    const d1 = new Date(date1);
    const d2 = new Date(date2);

    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  }

  /**
   * Setup daily reset timer
   */
  setupDailyReset() {
    const resetHour = this.config.questResetHour;

    const scheduleReset = () => {
      const now = new Date();
      const nextReset = new Date();
      nextReset.setUTCHours(resetHour, 0, 0, 0);

      if (nextReset <= now) {
        nextReset.setDate(nextReset.getDate() + 1);
      }

      const timeUntilReset = nextReset - now;

      setTimeout(() => {
        this.emit('daily-reset', { time: Date.now() });
        scheduleReset(); // Reschedule for next day
      }, timeUntilReset);
    };

    scheduleReset();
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
    console.log('[Quest System]', ...args);
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = QuestSystem;
}
