/**
 * LEDONOVA Seasonal Event Manager v1.0
 * Manages 12 seasonal themes, time-limited events, seasonal modifiers, and exclusive cosmetics
 *
 * Features:
 * - 12 seasonal themes (Spring Awakening through Ascension Month)
 * - 30-day seasonal rotation
 * - Seasonal modifiers (XP bonuses, reward multipliers)
 * - Time-limited events within seasons
 * - Exclusive cosmetics per season (FOMO-driven)
 * - Seasonal challenge tracks
 * - Season-specific leaderboards
 */

class SeasonalEventManager {
  constructor(config = {}) {
    this.config = {
      seasonDuration: config.seasonDuration || 30 * 24 * 60 * 60 * 1000, // 30 days
      maxConcurrentEvents: config.maxConcurrentEvents || 3,
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Season definitions (12 total)
    this.seasons = new Map();
    this.currentSeason = null;

    // Active events in current season
    this.activeEvents = new Map();

    // Event history
    this.eventHistory = new Map();

    // Player participation tracking
    this.playerParticipation = new Map(); // glyphId -> { seasonNumber, eventId, progress }

    // Seasonal modifiers
    this.modifiers = new Map();

    // Exclusive cosmetics per season
    this.seasonalCosmetics = new Map();

    // Event handlers
    this.handlers = new Map();

    this.init();
  }

  /**
   * Initialize seasonal system
   */
  init() {
    this.defineSeasonsAndThemes();
    this.defineSeasonalModifiers();
    this.defineSeasonalCosmetics();
    this.scheduleSeasonalRotation();
    this.log('Seasonal Event Manager initialized with 12 themes');
  }

  /**
   * Define all 12 seasonal themes
   */
  defineSeasonsAndThemes() {
    const themes = [
      {
        number: 1,
        name: 'Spring Awakening',
        theme: 'Growth & Renewal',
        color: '#7FBF7F',
        icon: '🌱',
        description: 'Glyphs awaken from winter slumber. Renewal energy flows.',
        eventTypes: ['Discovery', 'Growth', 'Renewal'],
        startDay: 80 // Approx March 21
      },
      {
        number: 2,
        name: 'Summer Conquest',
        theme: 'Power & Competition',
        color: '#FF6347',
        icon: '☀️',
        description: 'Peak power. Competition and conquest flourish.',
        eventTypes: ['Battle', 'Rivalry', 'Dominance'],
        startDay: 172 // Approx June 21
      },
      {
        number: 3,
        name: 'Autumn Harvest',
        theme: 'Abundance & Gathering',
        color: '#FFD700',
        icon: '🍂',
        description: 'Abundance season. Gather, trade, and prosper.',
        eventTypes: ['Gathering', 'Trading', 'Prosperity'],
        startDay: 265 // Approx Sept 22
      },
      {
        number: 4,
        name: 'Winter Festival',
        theme: 'Community & Reflection',
        color: '#4A90E2',
        icon: '❄️',
        description: 'Celebrate together. Reflect on the year passed.',
        eventTypes: ['Festival', 'Celebration', 'Reflection'],
        startDay: 355 // Approx Dec 21
      },
      {
        number: 5,
        name: 'Fire Season',
        theme: 'Intensity & Burning',
        color: '#FF4500',
        icon: '🔥',
        description: 'Intense flames of competition and power. +50% XP.',
        eventTypes: ['Burning', 'Conflict', 'Intensity'],
        modifier: { xpMultiplier: 1.5, questRewardMultiplier: 1.25 }
      },
      {
        number: 6,
        name: 'Water Season',
        theme: 'Fluidity & Adaptation',
        color: '#1E90FF',
        icon: '💧',
        description: 'Fluid trade flows. Adapt and evolve. +30% trading profit.',
        eventTypes: ['Trading', 'Adaptation', 'Flow'],
        modifier: { tradingProfitMultiplier: 1.3, socialBonusMultiplier: 1.2 }
      },
      {
        number: 7,
        name: 'Air Season',
        theme: 'Speed & Ascension',
        color: '#87CEEB',
        icon: '💨',
        description: 'Rapid ascension. Movement is swift. +40% stage progress.',
        eventTypes: ['Ascension', 'Movement', 'Speed'],
        modifier: { stageProgressMultiplier: 1.4, questCompletionBonus: 1.25 }
      },
      {
        number: 8,
        name: 'Earth Season',
        theme: 'Stability & Building',
        color: '#8B4513',
        icon: '🏔️',
        description: 'Build foundations. Stability yields rewards. +35% storage.',
        eventTypes: ['Building', 'Foundation', 'Stability'],
        modifier: { storageMultiplier: 1.35, wealthAccumulationMultiplier: 1.2 }
      },
      {
        number: 9,
        name: 'Chaos Month',
        theme: 'Unpredictability & Chance',
        color: '#9400D3',
        icon: '⚡',
        description: 'Chaos reigns. Random rewards and surprises everywhere.',
        eventTypes: ['Chaos', 'Chance', 'Random'],
        modifier: { randomEventChance: 1.5, surpriseRewardRate: 1.4, achievementUnlockChance: 1.2 }
      },
      {
        number: 10,
        name: 'Light Season',
        theme: 'Revelation & Truth',
        color: '#FFFF00',
        icon: '✨',
        description: 'Truth is revealed. Hidden achievements surface. Social +40%.',
        eventTypes: ['Revelation', 'Truth', 'Clarity'],
        modifier: { socialBonusMultiplier: 1.4, hiddenAchievementRevealChance: 1.0, friendBonusMultiplier: 1.35 }
      },
      {
        number: 11,
        name: 'Shadow Season',
        theme: 'Stealth & Cunning',
        color: '#2F4F4F',
        icon: '🌑',
        description: 'Masters of stealth thrive. Hidden paths yield rewards.',
        eventTypes: ['Stealth', 'Cunning', 'Secrets'],
        modifier: { secretQuestChance: 1.6, rareDropMultiplier: 1.3, hiddenLeaderboardBonus: 1.25 }
      },
      {
        number: 12,
        name: 'Ascension Month',
        theme: 'Pinnacle & Immortality',
        color: '#FFD700',
        icon: '👑',
        description: 'Reach your peak. Ascend to legend. Everything +25%.',
        eventTypes: ['Ascension', 'Legend', 'Immortality'],
        modifier: { globalMultiplier: 1.25, achievementPointsMultiplier: 1.3, prestigeBonus: 1.5 }
      }
    ];

    themes.forEach(theme => {
      this.seasons.set(theme.number, theme);
    });
  }

  /**
   * Define seasonal modifiers
   */
  defineSeasonalModifiers() {
    this.seasons.forEach((season, number) => {
      if (season.modifier) {
        this.modifiers.set(number, {
          seasonNumber: number,
          seasonName: season.name,
          effects: season.modifier,
          startTime: Date.now(),
          active: true
        });
      }
    });
  }

  /**
   * Define exclusive cosmetics per season
   */
  defineSeasonalCosmetics() {
    const cosmetics = {
      1: { // Spring Awakening
        skins: ['Spring Bud Glyph', 'Blooming Essence', 'Garden Spirit'],
        titles: ['The Awakened', 'Spring\'s Child', 'Growth Master'],
        badges: ['Spring Renewal', 'First Bloom'],
        emotes: ['🌱grow', '🌸bloom', '🌼flourish']
      },
      2: { // Summer Conquest
        skins: ['Flame Warrior', 'Solar Sentinel', 'Desert Nomad'],
        titles: ['Summer Champion', 'Conqueror', 'Solar Crown'],
        badges: ['Battle Scarred', 'Top Duelist'],
        emotes: ['⚔️clash', '💪dominate', '🏆victory']
      },
      3: { // Autumn Harvest
        skins: ['Harvest Guardian', 'Golden Merchant', 'Autumn Sage'],
        titles: ['Harvest King', 'Merchant Prince', 'Abundance Seeker'],
        badges: ['Golden Touch', 'Trade Master'],
        emotes: ['🌾reap', '💰profit', '🤝trade']
      },
      4: { // Winter Festival
        skins: ['Frost Dancer', 'Festival Guest', 'Blizzard Born'],
        titles: ['Winter\'s Joy', 'Festival Star', 'Community Heart'],
        badges: ['Celebration Spirit', 'Togetherness'],
        emotes: ['🎉party', '❤️love', '🎁gift']
      },
      5: { // Fire Season
        skins: ['Inferno Master', 'Phoenix Rising', 'Flame Avatar'],
        titles: ['Fire Lord', 'Phoenix Reborn', 'Eternal Flame'],
        badges: ['Scorching Streak', 'Wildfire'],
        emotes: ['🔥burn', '🌪️storm', '💥explode']
      },
      6: { // Water Season
        skins: ['Tidal Avatar', 'Deep Ocean', 'Flowing Spirit'],
        titles: ['Water Sage', 'Tidal Master', 'Current Walker'],
        badges: ['Flowing Trade', 'Liquid Wealth'],
        emotes: ['💧flow', '🌊surge', '🐚adapt']
      },
      7: { // Air Season
        skins: ['Sky Dancer', 'Wind Wanderer', 'Storm Chaser'],
        titles: ['Air Master', 'Sky Soarer', 'Storm Caller'],
        badges: ['Swift Ascension', 'Speed Demon'],
        emotes: ['💨zoom', '🌪️twist', '⬆️rise']
      },
      8: { // Earth Season
        skins: ['Stone Guardian', 'Mountain King', 'Terra Former'],
        titles: ['Earth Keeper', 'Mountain Lord', 'Foundation\'s Anchor'],
        badges: ['Rock Solid', 'Built to Last'],
        emotes: ['🏔️stand', '🪨solid', '🌍plant']
      },
      9: { // Chaos Month
        skins: ['Chaos Weaver', 'Reality Bender', 'Void Walker'],
        titles: ['Chaos Champion', 'Probability Breaker', 'Unpredictable'],
        badges: ['Lucky Streak', 'Chaos Aligned'],
        emotes: ['⚡wild', '🎲chance', '❓random']
      },
      10: { // Light Season
        skins: ['Radiant Ascendant', 'Divine Light', 'Truth Bearer'],
        titles: ['Light Bringer', 'Truth Speaker', 'Enlightened'],
        badges: ['Revelation', 'Hidden Seeker'],
        emotes: ['✨shine', '👁️see', '🔎reveal']
      },
      11: { // Shadow Season
        skins: ['Shadow Assassin', 'Dark Whisper', 'Night Stalker'],
        titles: ['Shadow Master', 'Silent Blade', 'Secret Keeper'],
        badges: ['Hidden Path', 'Stealth Expert'],
        emotes: ['🌑hide', '👻whisper', '🎭mask']
      },
      12: { // Ascension Month
        skins: ['Legendary Crown', 'Immortal Form', 'Ascended One'],
        titles: ['The Ascended', 'Legendary Being', 'Immortal Soul'],
        badges: ['Pinnacle Reached', 'Eternal Glory'],
        emotes: ['👑ascend', '⭐legendary', '🌟eternal']
      }
    };

    cosmetics.forEach((items, seasonNumber) => {
      this.seasonalCosmetics.set(seasonNumber, {
        seasonNumber,
        seasonName: this.seasons.get(seasonNumber).name,
        exclusive: true,
        limited: true,
        items
      });
    });
  }

  /**
   * Get current season info
   */
  getCurrentSeason() {
    return {
      season: this.currentSeason,
      modifiers: this.modifiers.get(this.currentSeason),
      cosmetics: this.seasonalCosmetics.get(this.currentSeason),
      activeEvents: this.getActiveEvents()
    };
  }

  /**
   * Get season info by number
   */
  getSeasonInfo(seasonNumber) {
    return {
      season: this.seasons.get(seasonNumber),
      modifiers: this.modifiers.get(seasonNumber),
      cosmetics: this.seasonalCosmetics.get(seasonNumber)
    };
  }

  /**
   * Create seasonal event
   */
  createSeasonalEvent(eventId, definition) {
    const event = {
      id: eventId,
      seasonNumber: this.currentSeason,
      name: definition.name,
      description: definition.description,
      type: definition.type,
      startTime: Date.now(),
      endTime: Date.now() + (definition.durationHours || 24) * 60 * 60 * 1000,
      rewards: definition.rewards,
      requirements: definition.requirements,
      participants: new Set(),
      progress: new Map(),
      status: 'active',
      rarity: definition.rarity || 'common' // common, rare, epic, legendary
    };

    this.activeEvents.set(eventId, event);

    this.emit('seasonal-event-created', {
      eventId,
      seasonNumber: this.currentSeason,
      name: definition.name
    });

    this.log(`Seasonal event created: ${definition.name}`);
    return event;
  }

  /**
   * Join seasonal event
   */
  joinEvent(glyphId, eventId) {
    const event = this.activeEvents.get(eventId);
    if (!event) return false;

    event.participants.add(glyphId);

    const participation = {
      glyphId,
      eventId,
      seasonNumber: this.currentSeason,
      joinedAt: Date.now(),
      progress: 0,
      completed: false
    };

    if (!this.playerParticipation.has(glyphId)) {
      this.playerParticipation.set(glyphId, []);
    }

    this.playerParticipation.get(glyphId).push(participation);

    this.emit('event-joined', { glyphId, eventId });
    return true;
  }

  /**
   * Update event progress
   */
  updateEventProgress(glyphId, eventId, progress, metadata = {}) {
    const event = this.activeEvents.get(eventId);
    if (!event) return false;

    event.progress.set(glyphId, {
      progress,
      percentage: (progress / (event.requirements?.target || 100)) * 100,
      lastUpdated: Date.now(),
      metadata
    });

    // Check if event completed
    if (progress >= (event.requirements?.target || 100)) {
      this.completeEvent(glyphId, eventId);
    }

    this.emit('event-progress-updated', { glyphId, eventId, progress });
    return true;
  }

  /**
   * Complete seasonal event
   */
  completeEvent(glyphId, eventId) {
    const event = this.activeEvents.get(eventId);
    if (!event) return false;

    const reward = event.rewards[event.rarity] || event.rewards.common;

    this.emit('event-completed', {
      glyphId,
      eventId,
      reward,
      rarity: event.rarity,
      seasonNumber: this.currentSeason
    });

    this.log(`Event completed: ${glyphId} finished ${event.name}`);
    return true;
  }

  /**
   * Get active events
   */
  getActiveEvents(limit = 10) {
    const active = Array.from(this.activeEvents.values()).filter(e => e.status === 'active');
    return active.slice(0, limit).map(e => ({
      id: e.id,
      name: e.name,
      type: e.type,
      description: e.description,
      rarity: e.rarity,
      participantCount: e.participants.size,
      timeRemaining: e.endTime - Date.now()
    }));
  }

  /**
   * Get player's seasonal cosmetics
   */
  getPlayerSeasonalCosmetics(glyphId, seasonNumber) {
    const cosmetics = this.seasonalCosmetics.get(seasonNumber);
    const participation = this.playerParticipation.get(glyphId) || [];

    const seasonEvents = participation.filter(p => p.seasonNumber === seasonNumber);

    return {
      season: seasonNumber,
      seasonName: this.seasons.get(seasonNumber).name,
      available: cosmetics.items,
      unlockedCount: seasonEvents.filter(p => p.completed).length,
      exclusive: cosmetics.exclusive,
      limited: cosmetics.limited
    };
  }

  /**
   * Apply seasonal modifier to value
   */
  applySeasonalModifier(value, modifierType) {
    const modifier = this.modifiers.get(this.currentSeason);
    if (!modifier) return value;

    const multiplier = modifier.effects[modifierType] || 1.0;
    return Math.floor(value * multiplier);
  }

  /**
   * Get seasonal modifier info
   */
  getSeasonalModifiers() {
    const current = this.modifiers.get(this.currentSeason);
    if (!current) return null;

    return {
      season: this.seasons.get(this.currentSeason).name,
      effects: current.effects,
      description: `Season of ${this.seasons.get(this.currentSeason).theme}`
    };
  }

  /**
   * Advance to next season
   */
  advanceSeason() {
    const currentNumber = this.currentSeason;
    const nextNumber = (currentNumber % 12) + 1;

    this.currentSeason = nextNumber;

    // Archive current season events
    this.activeEvents.forEach((event, id) => {
      if (!this.eventHistory.has(currentNumber)) {
        this.eventHistory.set(currentNumber, []);
      }
      this.eventHistory.get(currentNumber).push(event);
      this.activeEvents.delete(id);
    });

    const newSeason = this.seasons.get(nextNumber);

    this.emit('season-changed', {
      oldSeason: currentNumber,
      newSeason: nextNumber,
      name: newSeason.name,
      theme: newSeason.theme
    });

    this.log(`Season advanced: ${currentNumber} → ${nextNumber} (${newSeason.name})`);
  }

  /**
   * Schedule seasonal rotation (every 30 days)
   */
  scheduleSeasonalRotation() {
    // Initialize to season 1
    this.currentSeason = 1;

    // In production, this would be a cron job or scheduled task
    // For now, we'll expose it as a callable method
  }

  /**
   * Get all 12 seasons
   */
  getAllSeasons() {
    const seasons = [];
    this.seasons.forEach((season, number) => {
      seasons.push({
        number,
        name: season.name,
        theme: season.theme,
        icon: season.icon,
        color: season.color,
        description: season.description
      });
    });
    return seasons;
  }

  /**
   * Get season statistics
   */
  getStats() {
    return {
      currentSeason: this.currentSeason,
      currentSeasonName: this.seasons.get(this.currentSeason).name,
      totalSeasons: this.seasons.size,
      activeEvents: this.activeEvents.size,
      totalParticipants: this.playerParticipation.size,
      eventHistory: this.eventHistory.size,
      activeModifiers: this.modifiers.get(this.currentSeason) ? 1 : 0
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
      console.log('[Seasonal Event Manager]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SeasonalEventManager;
}
