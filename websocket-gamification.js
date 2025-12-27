/**
 * LEDONOVA WebSocket Gamification Handler
 * Real-time communication for leaderboards, achievements, guild wars, friend activity
 * Target: < 50ms latency, supports 1000+ concurrent users
 */

class WebSocketGamificationHandler {
  constructor(config = {}) {
    this.config = {
      maxConnections: config.maxConnections || 10000,
      messageQueueSize: config.messageQueueSize || 100,
      connectionTimeout: config.connectionTimeout || 30 * 60 * 1000, // 30 minutes
      targetLatency: config.targetLatency || 50, // milliseconds
      ...config
    };

    // Connection management
    this.connections = new Map(); // { glyphId: { socket, subscriptions, lastActivity } }
    this.subscriptions = new Map(); // { topic: Set(glyphIds) }
    this.messageQueues = new Map(); // { glyphId: [] }

    // Metrics
    this.metrics = {
      totalConnections: 0,
      activeConnections: 0,
      messagesSent: 0,
      messagesReceived: 0,
      averageLatency: 0,
      errors: 0
    };

    // Message types
    this.messageTypes = {
      leaderboard: 'leaderboard:update',
      achievement: 'achievement:unlocked',
      guildWar: 'guild:war-score',
      friendActivity: 'friend:activity',
      questReset: 'quest:reset',
      seasonChanged: 'seasonal:changed',
      notification: 'notification:general'
    };
  }

  /**
   * Initialize WebSocket handler
   */
  async initialize() {
    console.log('📡 Initializing WebSocket gamification handler...');

    // Setup subscription topics
    this.setupTopics();

    // Start cleanup scheduler
    this.startCleanupScheduler();

    console.log('✓ WebSocket handler initialized');
    return true;
  }

  /**
   * Setup subscription topics
   */
  setupTopics() {
    const topics = [
      'leaderboard:global',
      'leaderboard:xp',
      'leaderboard:stage',
      'leaderboard:constellation',
      'leaderboard:steward',
      'achievements',
      'guilds',
      'friends',
      'notifications',
      'quests',
      'seasonal',
      'trading'
    ];

    for (const topic of topics) {
      this.subscriptions.set(topic, new Set());
    }

    console.log(`✓ ${topics.length} subscription topics created`);
  }

  /**
   * Handle new WebSocket connection
   */
  async handleConnection(glyphId, socket) {
    console.log(`🔌 New WebSocket connection: ${glyphId}`);

    // Check connection limit
    if (this.connections.size >= this.config.maxConnections) {
      socket.close(1008, 'Server at capacity');
      return;
    }

    // Create connection entry
    this.connections.set(glyphId, {
      socket,
      subscriptions: new Set(),
      lastActivity: Date.now(),
      messageQueue: [],
      latencies: [] // Track latencies for averaging
    });

    this.messageQueues.set(glyphId, []);

    this.metrics.totalConnections++;
    this.metrics.activeConnections = this.connections.size;

    // Auto-subscribe to personal channels
    this.subscribe(glyphId, `user:${glyphId}`);
    this.subscribe(glyphId, 'notifications');

    // Setup message handler
    socket.on('message', (data) => this.handleMessage(glyphId, data));

    // Setup disconnect handler
    socket.on('close', () => this.handleDisconnection(glyphId));

    // Setup error handler
    socket.on('error', (error) => this.handleError(glyphId, error));

    // Send connection confirmation
    await this.sendMessage(glyphId, {
      type: 'connection:confirmed',
      glyphId,
      timestamp: new Date()
    });
  }

  /**
   * Handle incoming message
   */
  async handleMessage(glyphId, rawData) {
    const messageStartTime = Date.now();

    try {
      const data = JSON.parse(rawData);
      const { type, payload } = data;

      this.metrics.messagesReceived++;

      // Update last activity
      const connection = this.connections.get(glyphId);
      if (connection) {
        connection.lastActivity = Date.now();
      }

      // Handle message types
      switch (type) {
        case 'subscribe':
          this.subscribe(glyphId, payload.topic);
          break;

        case 'unsubscribe':
          this.unsubscribe(glyphId, payload.topic);
          break;

        case 'ping':
          await this.sendMessage(glyphId, {
            type: 'pong',
            timestamp: new Date(),
            clientTimestamp: payload.timestamp
          });
          break;

        case 'get-leaderboard':
          await this.sendLeaderboard(glyphId, payload.type);
          break;

        case 'get-achievements':
          await this.sendAchievements(glyphId);
          break;

        case 'get-friend-activity':
          await this.sendFriendActivity(glyphId);
          break;

        default:
          console.warn(`Unknown message type: ${type}`);
      }

      // Track latency
      const latency = Date.now() - messageStartTime;
      if (connection) {
        connection.latencies.push(latency);
        if (connection.latencies.length > 100) {
          connection.latencies.shift();
        }

        // Update average latency
        const avgLatency = connection.latencies.reduce((a, b) => a + b, 0) / connection.latencies.length;
        this.metrics.averageLatency = (this.metrics.averageLatency + avgLatency) / 2;
      }
    } catch (error) {
      console.error(`Message handling error for ${glyphId}:`, error);
      this.metrics.errors++;
    }
  }

  /**
   * Subscribe to topic
   */
  subscribe(glyphId, topic) {
    const topicSubscribers = this.subscriptions.get(topic);

    if (topicSubscribers) {
      topicSubscribers.add(glyphId);

      const connection = this.connections.get(glyphId);
      if (connection) {
        connection.subscriptions.add(topic);
      }

      console.log(`✓ ${glyphId} subscribed to ${topic} (${topicSubscribers.size} subscribers)`);
    } else {
      console.warn(`Topic not found: ${topic}`);
    }
  }

  /**
   * Unsubscribe from topic
   */
  unsubscribe(glyphId, topic) {
    const topicSubscribers = this.subscriptions.get(topic);

    if (topicSubscribers) {
      topicSubscribers.delete(glyphId);

      const connection = this.connections.get(glyphId);
      if (connection) {
        connection.subscriptions.delete(topic);
      }

      console.log(`✓ ${glyphId} unsubscribed from ${topic}`);
    }
  }

  /**
   * Send message to specific user
   */
  async sendMessage(glyphId, messageData) {
    const connection = this.connections.get(glyphId);

    if (!connection) {
      console.warn(`Connection not found: ${glyphId}`);
      return false;
    }

    try {
      const message = JSON.stringify({
        ...messageData,
        timestamp: new Date(),
        sequence: this.metrics.messagesSent++
      });

      connection.socket.send(message);
      return true;
    } catch (error) {
      console.error(`Error sending message to ${glyphId}:`, error);
      this.metrics.errors++;
      return false;
    }
  }

  /**
   * Broadcast message to topic subscribers
   */
  async broadcast(topic, messageData) {
    const subscribers = this.subscriptions.get(topic);

    if (!subscribers || subscribers.size === 0) {
      return 0;
    }

    let sentCount = 0;

    for (const glyphId of subscribers) {
      const sent = await this.sendMessage(glyphId, {
        type: topic,
        ...messageData
      });

      if (sent) sentCount++;
    }

    console.log(`📤 Broadcasted ${topic} to ${sentCount} users`);
    return sentCount;
  }

  /**
   * Handle leaderboard update
   */
  async broadcastLeaderboardUpdate(leaderboardType, topEntries) {
    const topicMap = {
      xp: 'leaderboard:xp',
      stage: 'leaderboard:stage',
      constellation: 'leaderboard:constellation',
      steward: 'leaderboard:steward',
      trading: 'leaderboard:trading'
    };

    const topic = topicMap[leaderboardType] || 'leaderboard:global';

    return await this.broadcast(topic, {
      leaderboardType,
      entries: topEntries,
      updatedAt: new Date()
    });
  }

  /**
   * Handle achievement unlock notification
   */
  async broadcastAchievementUnlock(glyphId, achievement) {
    // Broadcast to user's channel
    await this.broadcast(`user:${glyphId}`, {
      type: 'achievement:unlocked',
      achievement,
      glyphId,
      notificationType: 'achievement'
    });

    // Broadcast to global achievements channel
    return await this.broadcast('achievements', {
      glyphId,
      achievementId: achievement.achievementId,
      rarity: achievement.rarity,
      timestamp: new Date()
    });
  }

  /**
   * Handle guild war score update
   */
  async broadcastGuildWarScore(guildId, score, opponent) {
    return await this.broadcast('guilds', {
      type: 'guild:war-score',
      guildId,
      score,
      opponent,
      updatedAt: new Date()
    });
  }

  /**
   * Send leaderboard data to user
   */
  async sendLeaderboard(glyphId, leaderboardType = 'xp') {
    const leaderboardData = {
      type: 'leaderboard:data',
      leaderboardType,
      entries: this.getMockLeaderboardEntries(leaderboardType),
      timestamp: new Date()
    };

    await this.sendMessage(glyphId, leaderboardData);
  }

  /**
   * Send achievements to user
   */
  async sendAchievements(glyphId) {
    const achievementData = {
      type: 'achievements:data',
      achievements: this.getMockAchievements(glyphId),
      timestamp: new Date()
    };

    await this.sendMessage(glyphId, achievementData);
  }

  /**
   * Send friend activity to user
   */
  async sendFriendActivity(glyphId) {
    const activityData = {
      type: 'friend:activity',
      activities: this.getMockFriendActivity(glyphId),
      timestamp: new Date()
    };

    await this.sendMessage(glyphId, activityData);
  }

  /**
   * Handle disconnection
   */
  async handleDisconnection(glyphId) {
    console.log(`🔌 WebSocket disconnection: ${glyphId}`);

    const connection = this.connections.get(glyphId);

    if (connection) {
      // Remove all subscriptions
      for (const topic of connection.subscriptions) {
        this.unsubscribe(glyphId, topic);
      }

      // Remove connection
      this.connections.delete(glyphId);
      this.messageQueues.delete(glyphId);

      this.metrics.activeConnections = this.connections.size;
    }
  }

  /**
   * Handle error
   */
  handleError(glyphId, error) {
    console.error(`WebSocket error for ${glyphId}:`, error);
    this.metrics.errors++;
  }

  /**
   * Start cleanup scheduler (remove idle connections)
   */
  startCleanupScheduler() {
    setInterval(() => {
      const now = Date.now();
      const toRemove = [];

      for (const [glyphId, connection] of this.connections.entries()) {
        if (now - connection.lastActivity > this.config.connectionTimeout) {
          toRemove.push(glyphId);
        }
      }

      for (const glyphId of toRemove) {
        this.handleDisconnection(glyphId);
        console.log(`🧹 Cleaned up idle connection: ${glyphId}`);
      }
    }, 60 * 1000); // Every minute
  }

  /**
   * Mock helper: Get leaderboard entries
   */
  getMockLeaderboardEntries(type) {
    return [
      { rank: 1, glyphId: 'glyph-1', score: 50000, tier: 'diamond' },
      { rank: 2, glyphId: 'glyph-2', score: 45000, tier: 'diamond' },
      { rank: 3, glyphId: 'glyph-3', score: 40000, tier: 'platinum' }
    ];
  }

  /**
   * Mock helper: Get achievements
   */
  getMockAchievements(glyphId) {
    return [
      { achievementId: 'first-quest', name: 'First Quest', category: 'progression' },
      { achievementId: 'quest-master', name: 'Quest Master', category: 'progression' },
      { achievementId: 'social-butterfly', name: 'Social Butterfly', category: 'social' }
    ];
  }

  /**
   * Mock helper: Get friend activity
   */
  getMockFriendActivity(glyphId) {
    return [
      { friendId: 'glyph-100', action: 'completed-quest', timestamp: new Date() },
      { friendId: 'glyph-101', action: 'tier-promotion', timestamp: new Date() },
      { friendId: 'glyph-102', action: 'achievement-unlock', timestamp: new Date() }
    ];
  }

  /**
   * Broadcast daily quest reset
   */
  async broadcastDailyQuestReset(newQuests) {
    return await this.broadcast('quests', {
      type: 'quest:daily-reset',
      newQuests,
      resetAt: new Date()
    });
  }

  /**
   * Broadcast seasonal event start
   */
  async broadcastSeasonalEventStart(season, theme, multiplier) {
    return await this.broadcast('seasonal', {
      type: 'seasonal:event-started',
      season,
      theme,
      multiplier,
      startedAt: new Date()
    });
  }

  /**
   * Broadcast quest completion notification to friends
   */
  async notifyFriendQuestCompletion(glyphId, friendIds, questId) {
    for (const friendId of friendIds) {
      await this.sendMessage(friendId, {
        type: 'friend:activity',
        eventType: 'quest-completed',
        glyphId,
        questId,
        timestamp: new Date()
      });
    }
  }

  /**
   * Get real-time metrics
   */
  getMetrics() {
    return {
      timestamp: new Date(),
      activeConnections: this.metrics.activeConnections,
      totalConnections: this.metrics.totalConnections,
      messagesSent: this.metrics.messagesSent,
      messagesReceived: this.metrics.messagesReceived,
      averageLatency: this.metrics.averageLatency.toFixed(2) + 'ms',
      latencyTarget: this.config.targetLatency + 'ms',
      latencyStatus: this.metrics.averageLatency <= this.config.targetLatency ? 'healthy' : 'degraded',
      errors: this.metrics.errors,
      subscriptionTopics: this.subscriptions.size,
      totalSubscribers: Array.from(this.subscriptions.values()).reduce((sum, set) => sum + set.size, 0)
    };
  }

  /**
   * Get connection information
   */
  getConnectionInfo(glyphId) {
    const connection = this.connections.get(glyphId);

    if (!connection) {
      return { connected: false };
    }

    const latencies = connection.latencies;
    const avgLatency = latencies.length > 0 ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0;

    return {
      connected: true,
      glyphId,
      subscriptions: Array.from(connection.subscriptions),
      lastActivity: connection.lastActivity,
      averageLatency: avgLatency.toFixed(2) + 'ms',
      messageQueueSize: connection.messageQueue.length,
      uptime: Date.now() - connection.lastActivity
    };
  }

  /**
   * Broadcast leaderboard rank change to user and friends
   */
  async broadcastRankChange(glyphId, oldRank, newRank, leaderboardType) {
    await this.broadcast(`user:${glyphId}`, {
      type: 'leaderboard:rank-changed',
      leaderboardType,
      oldRank,
      newRank,
      promoted: newRank < oldRank,
      timestamp: new Date()
    });

    // Broadcast rank milestone achievement
    if (newRank === 1) {
      return await this.broadcast('leaderboard:global', {
        type: 'milestone:rank-1',
        glyphId,
        leaderboardType
      });
    } else if (newRank <= 10) {
      return await this.broadcast('leaderboard:global', {
        type: 'milestone:top-10',
        glyphId,
        leaderboardType
      });
    }
  }

  /**
   * Health check
   */
  getHealthReport() {
    const metrics = this.getMetrics();

    return {
      timestamp: new Date(),
      status: this.metrics.activeConnections > 0 ? 'healthy' : 'idle',
      metrics,
      recommendations: this.metrics.averageLatency > this.config.targetLatency ? [
        'Consider scaling WebSocket servers',
        'Check message queue sizes',
        'Profile slow message handlers'
      ] : []
    };
  }
}

module.exports = WebSocketGamificationHandler;
