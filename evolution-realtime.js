/**
 * LEDONOVA Real-Time Evolution Module v1.0
 * Real-time evolution updates via WebSocket
 *
 * Features:
 * - XP awards broadcast in real-time
 * - Stage-up celebrations with animations
 * - Feature unlock notifications
 * - Evolution multiplier updates
 * - Progress synchronized across tabs
 * - XP history tracking
 */

class EvolutionRealtimeModule {
  constructor(wsServer, syncManager, evolutionMonitor, config = {}) {
    this.wsServer = wsServer;
    this.syncManager = syncManager;
    this.evolutionMonitor = evolutionMonitor;

    this.config = {
      enableBroadcast: config.enableBroadcast !== false,
      enableCelebrations: config.enableCelebrations !== false,
      enableMultipliers: config.enableMultipliers !== false,
      ...config
    };

    // Track subscribers
    this.xpSubscribers = new Map(); // glyphId -> Set<clientId>
    this.stageSubscribers = new Map(); // glyphId -> Set<clientId>
    this.featureSubscribers = new Map(); // glyphId -> Set<clientId>

    this.statistics = {
      xpAwarded: 0,
      stageUps: 0,
      featuresUnlocked: 0,
      celebrationsTriggered: 0
    };
  }

  /**
   * Initialize real-time evolution
   */
  initialize() {
    if (!this.wsServer) return;

    // Register message handlers
    this.wsServer.registerHandler('evolution:subscribe', (clientId, message) => {
      this.handleSubscribe(clientId, message);
    });

    this.wsServer.registerHandler('evolution:xp-claim', (clientId, message) => {
      this.handleXPClaim(clientId, message);
    });

    console.log('[Evolution RT] Initialized');
  }

  /**
   * Handle client subscription to evolution updates
   */
  handleSubscribe(clientId, message) {
    const { glyphId, type } = message.data;

    if (!glyphId || !type) {
      return;
    }

    if (type === 'xp') {
      if (!this.xpSubscribers.has(glyphId)) {
        this.xpSubscribers.set(glyphId, new Set());
      }
      this.xpSubscribers.get(glyphId).add(clientId);

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'evolution:subscribed',
        timestamp: new Date().toISOString(),
        data: { glyphId, type: 'xp' }
      });
    }
    else if (type === 'stages') {
      if (!this.stageSubscribers.has(glyphId)) {
        this.stageSubscribers.set(glyphId, new Set());
      }
      this.stageSubscribers.get(glyphId).add(clientId);

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'evolution:subscribed',
        timestamp: new Date().toISOString(),
        data: { glyphId, type: 'stages' }
      });
    }
    else if (type === 'features') {
      if (!this.featureSubscribers.has(glyphId)) {
        this.featureSubscribers.set(glyphId, new Set());
      }
      this.featureSubscribers.get(glyphId).add(clientId);

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'evolution:subscribed',
        timestamp: new Date().toISOString(),
        data: { glyphId, type: 'features' }
      });
    }
  }

  /**
   * Handle XP claim request
   */
  async handleXPClaim(clientId, message) {
    const { glyphId, source, amount } = message.data;

    if (!glyphId || !source || !amount) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:invalid-xp-claim',
        timestamp: new Date().toISOString(),
        data: { error: 'Missing required fields' }
      });
      return;
    }

    try {
      // Award XP through evolution monitor
      const result = this.evolutionMonitor.awardXP(glyphId, amount, source);

      if (result.success) {
        // Broadcast XP award
        this.broadcastXPAward(glyphId, {
          amount,
          source,
          newTotal: result.newTotal,
          timestamp: Date.now(),
          clientId
        });

        // Check for stage up
        if (result.stageUp) {
          this.broadcastStageUp(glyphId, {
            previousStage: result.previousStage,
            newStage: result.newStage,
            rewards: result.rewards,
            timestamp: Date.now()
          });

          // Trigger celebration if enabled
          if (this.config.enableCelebrations) {
            this.broadcastCelebration(glyphId, {
              stage: result.newStage,
              stageData: result.stageData,
              timestamp: Date.now()
            });
            this.statistics.celebrationsTriggered++;
          }
        }

        // Check for feature unlocks
        if (result.featuresUnlocked && result.featuresUnlocked.length > 0) {
          result.featuresUnlocked.forEach(feature => {
            this.broadcastFeatureUnlock(glyphId, feature);
          });
        }

        this.wsServer.sendToClient(clientId, {
          id: message.id,
          type: 'evolution:xp-awarded',
          timestamp: new Date().toISOString(),
          data: {
            glyphId,
            xpAwarded: amount,
            newTotal: result.newTotal,
            stageUp: result.stageUp,
            newStage: result.newStage,
            featuresUnlocked: result.featuresUnlocked || []
          }
        });

        this.statistics.xpAwarded += amount;
      } else {
        this.wsServer.sendToClient(clientId, {
          id: message.id,
          type: 'evolution:xp-claim-failed',
          timestamp: new Date().toISOString(),
          data: {
            glyphId,
            reason: result.error || 'XP claim failed'
          }
        });
      }

    } catch (error) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:xp-claim-failed',
        timestamp: new Date().toISOString(),
        data: { error: error.message }
      });
    }
  }

  /**
   * Broadcast XP award to subscribers
   */
  broadcastXPAward(glyphId, xpData) {
    const subscribers = this.xpSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'evolution:xp-gained',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...xpData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Broadcast stage-up to subscribers
   */
  broadcastStageUp(glyphId, stageData) {
    const subscribers = this.stageSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'evolution:stage-up',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...stageData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });

    this.statistics.stageUps++;
  }

  /**
   * Broadcast feature unlock to subscribers
   */
  broadcastFeatureUnlock(glyphId, featureData) {
    const subscribers = this.featureSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'evolution:feature-unlock',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...featureData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });

    this.statistics.featuresUnlocked++;
  }

  /**
   * Broadcast stage-up celebration
   */
  broadcastCelebration(glyphId, celebrationData) {
    const subscribers = this.stageSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'evolution:celebration',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...celebrationData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Broadcast evolution progress update
   */
  broadcastProgressUpdate(glyphId, progressData) {
    const subscribers = this.xpSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'evolution:progress-updated',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...progressData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Broadcast multiplier update
   */
  broadcastMultiplierUpdate(glyphId, multiplier, source) {
    const subscribers = this.xpSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'evolution:multiplier-updated',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        multiplier,
        source
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Notify all subscribers of evolution state
   */
  notifyEvolutionState(glyphId, evolutionData) {
    const subscribers = this.xpSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'evolution:state-snapshot',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...evolutionData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Get real-time statistics
   */
  getStats() {
    return {
      ...this.statistics,
      xpSubscribers: this.xpSubscribers.size,
      stageSubscribers: this.stageSubscribers.size,
      featureSubscribers: this.featureSubscribers.size
    };
  }

  /**
   * Generate message ID
   */
  generateMessageId() {
    return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = EvolutionRealtimeModule;
}
