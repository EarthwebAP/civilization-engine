/**
 * LEDONOVA Network Synchronization v1.0
 * Real-time network state synchronization and visualization updates
 *
 * Features:
 * - Real-time node data updates
 * - Activation event broadcast
 * - Constellation formation tracking
 * - Network metrics synchronization
 * - Synchronized playback position across clients
 * - Semantic gravity visualization updates
 */

class NetworkSyncModule {
  constructor(wsServer, syncManager, config = {}) {
    this.wsServer = wsServer;
    this.syncManager = syncManager;

    this.config = {
      enableNodeSync: config.enableNodeSync !== false,
      enableConstellationSync: config.enableConstellationSync !== false,
      enableMetricsSync: config.enableMetricsSync !== false,
      broadcastInterval: config.broadcastInterval || 1000,
      ...config
    };

    // Network state
    this.nodeStates = new Map(); // nodeId -> { position, data, lastUpdate }
    this.activeConstellations = new Map(); // constellationId -> { nodes, strength, formed }
    this.networkMetrics = {
      density: 0,
      clusteringCoefficient: 0,
      avgPathLength: 0,
      lastCalculated: Date.now()
    };

    // Activation playback state
    this.playbackState = {
      isPlaying: false,
      currentFrame: 0,
      totalFrames: 0,
      playbackSpeed: 1.0,
      subscribers: new Set()
    };

    // Node subscribers
    this.nodeSubscribers = new Map(); // nodeId -> Set<clientId>

    // Constellation subscribers
    this.constellationSubscribers = new Map(); // constellationId -> Set<clientId>

    // Metrics subscribers
    this.metricsSubscribers = new Set(); // clientId

    this.statistics = {
      nodesUpdated: 0,
      activationsProcessed: 0,
      constellationsFormed: 0,
      metricsUpdates: 0,
      playbackEvents: 0
    };
  }

  /**
   * Initialize network synchronization
   */
  initialize() {
    if (!this.wsServer) return;

    // Register message handlers
    this.wsServer.registerHandler('network:subscribe-node', (clientId, message) => {
      this.handleNodeSubscribe(clientId, message);
    });

    this.wsServer.registerHandler('network:subscribe-constellation', (clientId, message) => {
      this.handleConstellationSubscribe(clientId, message);
    });

    this.wsServer.registerHandler('network:subscribe-metrics', (clientId, message) => {
      this.handleMetricsSubscribe(clientId, message);
    });

    this.wsServer.registerHandler('network:playback-control', (clientId, message) => {
      this.handlePlaybackControl(clientId, message);
    });

    // Start broadcast interval
    setInterval(() => this.broadcastNetworkState(), this.config.broadcastInterval);

    console.log('[Network Sync] Initialized');
  }

  /**
   * Handle node subscription
   */
  handleNodeSubscribe(clientId, message) {
    const { nodeId, action } = message.data;

    if (!nodeId || !action) {
      return;
    }

    if (action === 'subscribe') {
      if (!this.nodeSubscribers.has(nodeId)) {
        this.nodeSubscribers.set(nodeId, new Set());
      }
      this.nodeSubscribers.get(nodeId).add(clientId);

      // Send current state
      const state = this.nodeStates.get(nodeId);
      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'network:node-state',
        timestamp: new Date().toISOString(),
        data: {
          nodeId,
          state: state || null
        }
      });

    } else if (action === 'unsubscribe') {
      const subscribers = this.nodeSubscribers.get(nodeId);
      if (subscribers) {
        subscribers.delete(clientId);
      }
    }
  }

  /**
   * Handle constellation subscription
   */
  handleConstellationSubscribe(clientId, message) {
    const { constellationId, action } = message.data;

    if (!constellationId || !action) {
      return;
    }

    if (action === 'subscribe') {
      if (!this.constellationSubscribers.has(constellationId)) {
        this.constellationSubscribers.set(constellationId, new Set());
      }
      this.constellationSubscribers.get(constellationId).add(clientId);

      // Send constellation state
      const state = this.activeConstellations.get(constellationId);
      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'network:constellation-state',
        timestamp: new Date().toISOString(),
        data: {
          constellationId,
          state: state || null
        }
      });

    } else if (action === 'unsubscribe') {
      const subscribers = this.constellationSubscribers.get(constellationId);
      if (subscribers) {
        subscribers.delete(clientId);
      }
    }
  }

  /**
   * Handle metrics subscription
   */
  handleMetricsSubscribe(clientId, message) {
    const { action } = message.data;

    if (action === 'subscribe') {
      this.metricsSubscribers.add(clientId);

      // Send current metrics
      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'network:metrics',
        timestamp: new Date().toISOString(),
        data: this.networkMetrics
      });

    } else if (action === 'unsubscribe') {
      this.metricsSubscribers.delete(clientId);
    }
  }

  /**
   * Handle playback control
   */
  handlePlaybackControl(clientId, message) {
    const { action, frame, speed } = message.data;

    if (action === 'play') {
      this.playbackState.isPlaying = true;
      this.playbackState.subscribers.add(clientId);

      this.broadcastPlaybackStatus({
        isPlaying: true,
        currentFrame: this.playbackState.currentFrame
      });

    } else if (action === 'pause') {
      this.playbackState.isPlaying = false;

      this.broadcastPlaybackStatus({
        isPlaying: false,
        currentFrame: this.playbackState.currentFrame
      });

    } else if (action === 'seek' && frame !== undefined) {
      this.playbackState.currentFrame = frame;

      this.broadcastPlaybackStatus({
        currentFrame: frame,
        isPlaying: this.playbackState.isPlaying
      });

    } else if (action === 'speed' && speed !== undefined) {
      this.playbackState.playbackSpeed = speed;

      this.broadcastPlaybackStatus({
        playbackSpeed: speed
      });
    }

    this.statistics.playbackEvents++;
  }

  /**
   * Update node state
   */
  updateNodeState(nodeId, nodeData) {
    this.nodeStates.set(nodeId, {
      nodeId,
      ...nodeData,
      lastUpdate: Date.now()
    });

    // Broadcast to subscribers
    const subscribers = this.nodeSubscribers.get(nodeId);
    if (subscribers && subscribers.size > 0) {
      const message = {
        id: this.generateMessageId(),
        type: 'network:node-updated',
        timestamp: new Date().toISOString(),
        data: {
          nodeId,
          changes: nodeData
        }
      };

      subscribers.forEach(clientId => {
        this.wsServer.sendToClient(clientId, message);
      });

      this.statistics.nodesUpdated++;
    }
  }

  /**
   * Process activation event
   */
  processActivationEvent(nodeId, activationData) {
    const message = {
      id: this.generateMessageId(),
      type: 'network:activation',
      timestamp: new Date().toISOString(),
      data: {
        nodeId,
        ...activationData
      }
    };

    // Broadcast to all subscribers
    this.wsServer.broadcastToAll(message);
    this.statistics.activationsProcessed++;
  }

  /**
   * Process constellation formation
   */
  processConstellationFormation(constellationId, nodes, strength) {
    const constellation = {
      constellationId,
      nodes,
      strength,
      formed: Date.now()
    };

    this.activeConstellations.set(constellationId, constellation);

    // Notify subscribers
    if (!this.constellationSubscribers.has(constellationId)) {
      this.constellationSubscribers.set(constellationId, new Set());
    }

    const message = {
      id: this.generateMessageId(),
      type: 'network:constellation',
      timestamp: new Date().toISOString(),
      data: {
        constellationId,
        nodes,
        strength,
        formed: constellation.formed
      }
    };

    // Broadcast to constellation subscribers and members
    const subscribers = this.constellationSubscribers.get(constellationId);
    if (subscribers && subscribers.size > 0) {
      subscribers.forEach(clientId => {
        this.wsServer.sendToClient(clientId, message);
      });
    }

    // Also broadcast to members
    nodes.forEach(nodeId => {
      const nodeSubscribers = this.nodeSubscribers.get(nodeId);
      if (nodeSubscribers) {
        nodeSubscribers.forEach(clientId => {
          this.wsServer.sendToClient(clientId, message);
        });
      }
    });

    this.statistics.constellationsFormed++;
  }

  /**
   * Update network metrics
   */
  updateNetworkMetrics(metrics) {
    this.networkMetrics = {
      ...metrics,
      lastCalculated: Date.now()
    };

    // Broadcast to all metrics subscribers
    if (this.metricsSubscribers.size > 0) {
      const message = {
        id: this.generateMessageId(),
        type: 'network:metrics',
        timestamp: new Date().toISOString(),
        data: this.networkMetrics
      };

      this.metricsSubscribers.forEach(clientId => {
        this.wsServer.sendToClient(clientId, message);
      });

      this.statistics.metricsUpdates++;
    }
  }

  /**
   * Broadcast current network state
   */
  broadcastNetworkState() {
    if (this.nodeSubscribers.size === 0) return;

    // Send state for each subscribed node
    this.nodeSubscribers.forEach((subscribers, nodeId) => {
      const state = this.nodeStates.get(nodeId);
      if (state) {
        const message = {
          type: 'network:node-state',
          timestamp: new Date().toISOString(),
          data: {
            nodeId,
            state
          }
        };

        subscribers.forEach(clientId => {
          this.wsServer.sendToClient(clientId, message);
        });
      }
    });
  }

  /**
   * Broadcast playback status
   */
  broadcastPlaybackStatus(status) {
    const message = {
      id: this.generateMessageId(),
      type: 'network:playback-status',
      timestamp: new Date().toISOString(),
      data: {
        ...this.playbackState,
        ...status
      }
    };

    this.playbackState.subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Get network state snapshot
   */
  getNetworkSnapshot() {
    return {
      nodes: Array.from(this.nodeStates.entries()),
      constellations: Array.from(this.activeConstellations.entries()),
      metrics: this.networkMetrics,
      playbackState: this.playbackState
    };
  }

  /**
   * Get real-time statistics
   */
  getStats() {
    return {
      ...this.statistics,
      trackedNodes: this.nodeStates.size,
      activeConstellations: this.activeConstellations.size,
      metricsSubscribers: this.metricsSubscribers.size,
      playbackSubscribers: this.playbackState.subscribers.size
    };
  }

  /**
   * Generate message ID
   */
  generateMessageId() {
    return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear network state
   */
  clear() {
    this.nodeStates.clear();
    this.activeConstellations.clear();
    this.nodeSubscribers.clear();
    this.constellationSubscribers.clear();
    this.metricsSubscribers.clear();
    this.playbackState.subscribers.clear();
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NetworkSyncModule;
}
