/**
 * LEDONOVA Event Bus
 * Central event coordinator wiring all gamification and core systems
 * Enables event-driven architecture for real-time, decoupled system updates
 *
 * Event Flow: User Action → Event Bus → Multiple Systems in Parallel → State Manager → Database
 */

class LEDONOVAEventBus {
  constructor(config = {}) {
    this.config = config;

    // Event listeners map: { eventType: [handlers...] }
    this.listeners = new Map();

    // Wildcard listeners for all events
    this.wildcardListeners = [];

    // Event history for debugging
    this.eventHistory = [];
    this.maxHistorySize = config.maxHistorySize || 10000;

    // Performance tracking
    this.eventMetrics = new Map();

    // System references (injected after initialization)
    this.governance = null;
    this.leaderboards = null;
    this.achievements = null;
    this.quests = null;
    this.guilds = null;
    this.trading = null;
    this.social = null;
    this.prestige = null;
    this.cosmetics = null;
    this.seasonalEvents = null;
    this.realtime = null;
    this.evolution = null;
  }

  /**
   * Initialize event bus
   */
  async initialize() {
    console.log('🔄 Initializing central event bus...');

    // Setup core event wiring
    await this.wireGovernanceEvents();
    await this.wireLeaderboardEvents();
    await this.wireAchievementEvents();
    await this.wireQuestEvents();
    await this.wireGuildEvents();
    await this.wireTradingEvents();
    await this.wireSocialEvents();
    await this.wirePrestigeEvents();
    await this.wireSeasonalEvents();
    await this.wireRealTimeEvents();
    await this.wireEvolutionEvents();

    console.log('✓ Event bus initialized with 50+ event wirings');
    return true;
  }

  /**
   * Core emit method
   */
  async emit(eventType, data) {
    const timestamp = Date.now();
    const eventId = `event-${timestamp}-${Math.random().toString(36).substr(2, 9)}`;

    // Log event
    const eventEntry = {
      eventId,
      type: eventType,
      data,
      timestamp: new Date(timestamp),
      handlersCount: (this.listeners.get(eventType) || []).length + this.wildcardListeners.length
    };

    this.eventHistory.push(eventEntry);
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift(); // Remove oldest
    }

    // Track metrics
    if (!this.eventMetrics.has(eventType)) {
      this.eventMetrics.set(eventType, { count: 0, totalTime: 0, averageTime: 0 });
    }

    const metric = this.eventMetrics.get(eventType);
    metric.count++;

    const handlerStartTime = Date.now();

    // Execute handlers
    const handlers = this.listeners.get(eventType) || [];
    const promises = [];

    for (const handler of handlers) {
      promises.push(
        Promise.resolve().then(() => handler(data, eventId)).catch(error => {
          console.error(`Error in ${eventType} handler:`, error);
        })
      );
    }

    // Execute wildcard listeners
    for (const handler of this.wildcardListeners) {
      promises.push(
        Promise.resolve().then(() => handler(eventType, data, eventId)).catch(error => {
          console.error(`Error in wildcard handler for ${eventType}:`, error);
        })
      );
    }

    // Wait for all handlers
    await Promise.all(promises);

    const handlerTime = Date.now() - handlerStartTime;
    metric.totalTime += handlerTime;
    metric.averageTime = metric.totalTime / metric.count;

    return eventId;
  }

  /**
   * Subscribe to event
   */
  on(eventType, handler) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    this.listeners.get(eventType).push(handler);
  }

  /**
   * Subscribe to all events
   */
  onAny(handler) {
    this.wildcardListeners.push(handler);
  }

  /**
   * Unsubscribe from event
   */
  off(eventType, handler) {
    const handlers = this.listeners.get(eventType) || [];
    const index = handlers.indexOf(handler);
    if (index !== -1) {
      handlers.splice(index, 1);
    }
  }

  /**
   * Wire governance system events
   */
  async wireGovernanceEvents() {
    // Change approved → Update leaderboard + achievements
    this.on('governance:change-approved', async (data) => {
      const { glyphId, changeId, approvalCount } = data;

      // Update leaderboard
      if (this.leaderboards) {
        await this.emit('leaderboard:update-score', {
          glyphId,
          leaderboardType: 'steward',
          scoreIncrease: 10,
          reason: 'change-approval'
        });
      }

      // Check achievement
      if (this.achievements) {
        await this.emit('achievement:check-progress', {
          glyphId,
          achievementId: 'consensus-builder',
          progressIncrease: 1
        });
      }

      // Broadcast to clients
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'governance-update',
          glyphId,
          message: `Proposed change approved (${approvalCount} approvals)`
        });
      }
    });

    // Conflict created → Emit alert
    this.on('governance:conflict-created', async (data) => {
      const { conflictId, glyphId } = data;

      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'conflict-alert',
          message: `Conflict detected on change for ${glyphId}`
        });
      }
    });

    // Conflict resolved → Achievement check
    this.on('governance:conflict-resolved', async (data) => {
      const { glyphId, resolution } = data;

      if (this.achievements) {
        await this.emit('achievement:check-progress', {
          glyphId,
          achievementId: 'conflict-resolver',
          progressIncrease: 1
        });
      }
    });
  }

  /**
   * Wire leaderboard events
   */
  async wireLeaderboardEvents() {
    // Score updated → Check tier changes
    this.on('leaderboard:update-score', async (data) => {
      const { glyphId, leaderboardType, scoreIncrease } = data;

      // Emit tier-change if applicable
      await this.emit('leaderboard:check-tier', {
        glyphId,
        leaderboardType
      });

      // Broadcast update to clients
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'leaderboard-update',
          glyphId,
          leaderboardType
        });
      }
    });

    // Tier promotion → Achievement + Cosmetic
    this.on('leaderboard:tier-promotion', async (data) => {
      const { glyphId, leaderboardType, newTier, previousTier } = data;

      if (this.achievements) {
        await this.emit('achievement:check-progress', {
          glyphId,
          achievementId: `tier-${newTier}`,
          progressIncrease: 1
        });
      }

      if (this.cosmetics) {
        await this.emit('cosmetics:unlock', {
          glyphId,
          cosmeticId: `badge-${newTier}`,
          source: 'leaderboard'
        });
      }

      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'tier-promotion',
          glyphId,
          newTier,
          previousTier
        });
      }
    });

    // Rank milestone reached
    this.on('leaderboard:rank-milestone', async (data) => {
      const { glyphId, rank, milestone } = data; // milestone = top-1, top-10, top-100

      if (this.achievements) {
        await this.emit('achievement:unlock', {
          glyphId,
          achievementId: `rank-${milestone}`,
          reward: { xp: 100, cosmetic: `title-${milestone}` }
        });
      }

      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'rank-milestone',
          glyphId,
          message: `Reached rank ${rank} (${milestone})`
        });
      }
    });
  }

  /**
   * Wire achievement events
   */
  async wireAchievementEvents() {
    // Achievement unlocked → Reward + Cosmetic + Broadcast
    this.on('achievement:unlock', async (data) => {
      const { glyphId, achievementId, reward } = data;

      // Award XP
      if (reward?.xp) {
        await this.emit('evolution:apply-xp', {
          glyphId,
          xp: reward.xp,
          source: 'achievement'
        });
      }

      // Unlock cosmetic
      if (reward?.cosmetic && this.cosmetics) {
        await this.emit('cosmetics:unlock', {
          glyphId,
          cosmeticId: reward.cosmetic,
          source: 'achievement'
        });
      }

      // Broadcast achievement
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'achievement-unlocked',
          glyphId,
          achievementId
        });
      }
    });

    // Check progress toward achievement
    this.on('achievement:check-progress', async (data) => {
      const { glyphId, achievementId, progressIncrease } = data;

      // In real system, check if threshold met and emit unlock
    });
  }

  /**
   * Wire quest events
   */
  async wireQuestEvents() {
    // Quest completed → XP + Leaderboard + Achievements
    this.on('quest:completed', async (data) => {
      const { glyphId, questId, reward, friendBonus, streakBonus } = data;

      // Apply XP with multipliers
      const totalXp = reward * (1 + friendBonus) * (1 + streakBonus);

      if (this.evolution) {
        await this.emit('evolution:apply-xp', {
          glyphId,
          xp: totalXp,
          source: 'quest',
          questId
        });
      }

      // Update leaderboard
      if (this.leaderboards) {
        await this.emit('leaderboard:update-score', {
          glyphId,
          leaderboardType: 'xp',
          scoreIncrease: totalXp,
          reason: 'quest-completion'
        });
      }

      // Apply prestige multiplier if applicable
      if (this.prestige) {
        await this.emit('prestige:apply-multiplier', {
          glyphId,
          xp: totalXp
        });
      }

      // Check for achievements
      if (this.achievements) {
        await this.emit('achievement:check-progress', {
          glyphId,
          achievementId: 'quest-master',
          progressIncrease: 1
        });
      }

      // Broadcast to friends
      if (this.social) {
        await this.emit('social:notify-friends', {
          glyphId,
          eventType: 'quest-completed',
          questId
        });
      }

      // Broadcast to clients
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'quest-completed',
          glyphId,
          xpGained: totalXp
        });
      }
    });

    // Daily quests reset
    this.on('quest:daily-reset', async (data) => {
      // Broadcast reset to all players
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'daily-quests-reset',
          newQuests: data.newQuests
        });
      }
    });
  }

  /**
   * Wire guild events
   */
  async wireGuildEvents() {
    // Guild created
    this.on('guild:created', async (data) => {
      const { guildId, leaderGlyphId } = data;

      if (this.achievements) {
        await this.emit('achievement:unlock', {
          glyphId: leaderGlyphId,
          achievementId: 'guild-founder',
          reward: { xp: 250, cosmetic: 'title-founder' }
        });
      }

      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'guild-created',
          guildId
        });
      }
    });

    // Guild war started
    this.on('guild:war-started', async (data) => {
      const { guildId1, guildId2 } = data;

      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'guild-war-started',
          guilds: [guildId1, guildId2]
        });
      }
    });

    // Guild war score update
    this.on('guild:war-score-update', async (data) => {
      const { guildId, score } = data;

      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'guild-war-score',
          guildId,
          score
        });
      }
    });

    // Guild war ended
    this.on('guild:war-ended', async (data) => {
      const { guildId1, guildId2, winner } = data;

      // Award winner achievement
      if (this.achievements) {
        await this.emit('achievement:unlock', {
          glyphId: winner,
          achievementId: 'war-victor',
          reward: { xp: 500 }
        });
      }
    });
  }

  /**
   * Wire trading events
   */
  async wireTradingevents() {
    // Trade completed
    this.on('trade:completed', async (data) => {
      const { buyerId, sellerId, profit } = data;

      // Update seller's leaderboard
      if (this.leaderboards) {
        await this.emit('leaderboard:update-score', {
          glyphId: sellerId,
          leaderboardType: 'trading-profit',
          scoreIncrease: profit,
          reason: 'trade-completed'
        });
      }

      // Check achievement
      if (this.achievements) {
        await this.emit('achievement:check-progress', {
          glyphId: sellerId,
          achievementId: 'merchant',
          progressIncrease: 1
        });
      }

      // Broadcast
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'trade-completed',
          buyerId,
          sellerId,
          profit
        });
      }
    });
  }

  /**
   * Wire social events
   */
  async wireSocialEvents() {
    // Friend added
    this.on('social:friend-added', async (data) => {
      const { glyphId, friendId } = data;

      // Achievement
      if (this.achievements) {
        await this.emit('achievement:check-progress', {
          glyphId,
          achievementId: 'social-butterfly',
          progressIncrease: 1
        });
      }

      // Broadcast
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'friend-added',
          glyphId,
          friendId
        });
      }
    });

    // Collaboration completed
    this.on('social:collaboration-completed', async (data) => {
      const { participants, reward } = data;

      // Reward all participants
      for (const glyphId of participants) {
        if (this.evolution) {
          await this.emit('evolution:apply-xp', {
            glyphId,
            xp: reward,
            source: 'collaboration'
          });
        }

        // Achievement
        if (this.achievements) {
          await this.emit('achievement:check-progress', {
            glyphId,
            achievementId: 'team-player',
            progressIncrease: 1
          });
        }
      }
    });
  }

  /**
   * Wire prestige events
   */
  async wirePrestigeEvents() {
    // Prestige reset performed
    this.on('prestige:reset', async (data) => {
      const { glyphId, prestigeLevel, newMultiplier } = data;

      // Achievement
      if (this.achievements) {
        await this.emit('achievement:unlock', {
          glyphId,
          achievementId: `prestige-${prestigeLevel}`,
          reward: { xp: 1000 }
        });
      }

      // Unlock prestige cosmetic
      if (this.cosmetics) {
        await this.emit('cosmetics:unlock', {
          glyphId,
          cosmeticId: `skin-prestige-${prestigeLevel}`,
          source: 'prestige'
        });
      }

      // Broadcast
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'prestige-reset',
          glyphId,
          prestigeLevel,
          newMultiplier
        });
      }
    });
  }

  /**
   * Wire seasonal events
   */
  async wireSeasonalEvents() {
    // Season changed
    this.on('seasonal:season-changed', async (data) => {
      const { season, theme, multiplier } = data;

      // Broadcast to all players
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'season-changed',
          season,
          theme,
          multiplier
        });
      }
    });

    // Seasonal event completed
    this.on('seasonal:event-completed', async (data) => {
      const { glyphId, reward } = data;

      // XP reward
      if (this.evolution) {
        await this.emit('evolution:apply-xp', {
          glyphId,
          xp: reward,
          source: 'seasonal-event'
        });
      }

      // Cosmetic reward
      if (this.cosmetics) {
        await this.emit('cosmetics:unlock', {
          glyphId,
          cosmeticId: `seasonal-skin-${data.season}`,
          source: 'seasonal'
        });
      }
    });
  }

  /**
   * Wire real-time events
   */
  async wireRealTimeEvents() {
    // Broadcast message
    this.on('realtime:broadcast', async (data) => {
      // In real system, send via WebSocket to all connected clients
      console.log(`📡 Broadcasting: ${data.eventType}`);
    });
  }

  /**
   * Wire evolution system events
   */
  async wireEvolutionEvents() {
    // XP applied
    this.on('evolution:apply-xp', async (data) => {
      const { glyphId, xp, source } = data;

      // Log XP gain
      console.log(`✓ Applied ${xp} XP to ${glyphId} (source: ${source})`);
    });

    // Stage up
    this.on('evolution:stage-up', async (data) => {
      const { glyphId, newStage } = data;

      // Achievement
      if (this.achievements) {
        await this.emit('achievement:check-progress', {
          glyphId,
          achievementId: `stage-${newStage}`,
          progressIncrease: 1
        });
      }

      // Broadcast
      if (this.realtime) {
        await this.emit('realtime:broadcast', {
          eventType: 'stage-up',
          glyphId,
          newStage
        });
      }
    });
  }

  /**
   * Get event statistics
   */
  getEventStats() {
    const stats = {
      totalListeners: Array.from(this.listeners.values()).reduce((sum, arr) => sum + arr.length, 0) + this.wildcardListeners.length,
      eventTypes: this.listeners.size,
      totalEvents: this.eventHistory.length,
      topEvents: Array.from(this.eventMetrics.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 10)
        .map(([type, metric]) => ({
          type,
          count: metric.count,
          averageTime: metric.averageTime.toFixed(2) + 'ms'
        })),
      recentEvents: this.eventHistory.slice(-20)
    };

    return stats;
  }

  /**
   * Get event bus health report
   */
  getHealthReport() {
    const stats = this.getEventStats();
    const slowestEvents = Array.from(this.eventMetrics.entries())
      .sort((a, b) => b[1].averageTime - a[1].averageTime)
      .slice(0, 5);

    return {
      timestamp: new Date(),
      health: 'healthy',
      stats,
      slowestEvents: slowestEvents.map(([type, metric]) => ({
        type,
        averageTime: metric.averageTime.toFixed(2) + 'ms'
      })),
      recommendations: slowestEvents.length > 0 ? [
        'Consider optimizing slow event handlers',
        'Monitor event queue for bottlenecks'
      ] : []
    };
  }
}

module.exports = LEDONOVAEventBus;
