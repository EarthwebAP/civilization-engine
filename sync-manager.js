/**
 * LEDONOVA Sync Manager v1.0
 * State synchronization between server and clients
 *
 * Features:
 * - Track authoritative glyph state on server
 * - Broadcast state changes to subscribed clients
 * - Handle state sync requests
 * - Conflict resolution for concurrent updates
 * - Partial and full state synchronization
 * - Change history tracking
 * - Optimistic update support
 */

class SyncManager {
  constructor(config = {}) {
    this.config = {
      enableConflictResolution: config.enableConflictResolution !== false,
      enableChangeTracking: config.enableChangeTracking !== false,
      maxChangeHistory: config.maxChangeHistory || 1000,
      ...config
    };

    // Authoritative state storage - maps glyphId to state object
    this.glyphStates = new Map();

    // Change history - track all changes for audit trail
    this.changeHistory = [];

    // Pending updates - optimistic updates waiting for confirmation
    this.pendingUpdates = new Map();

    // State versions - track version numbers for conflict detection
    this.stateVersions = new Map();

    // Client subscriptions - which clients subscribed to which glyphs
    this.clientSubscriptions = new Map(); // clientId -> Set<glyphId>

    // Statistics
    this.stats = {
      statesManaged: 0,
      changesApplied: 0,
      conflictsDetected: 0,
      syncRequests: 0,
      broadcastsSent: 0
    };
  }

  /**
   * Initialize state for a glyph
   */
  initializeGlyph(glyphId, initialState) {
    const state = {
      glyphId,
      governance: initialState.governance || {},
      evolution: initialState.evolution || {},
      metrics: initialState.metrics || {},
      metadata: initialState.metadata || {},
      lastModified: Date.now(),
      version: 1
    };

    this.glyphStates.set(glyphId, state);
    this.stateVersions.set(glyphId, 1);
    this.stats.statesManaged++;

    return state;
  }

  /**
   * Apply a change to glyph state
   */
  applyChange(glyphId, change, clientId = null) {
    const state = this.glyphStates.get(glyphId);
    if (!state) {
      return {
        success: false,
        error: `Glyph ${glyphId} not found`,
        change
      };
    }

    // Get current version
    const currentVersion = this.stateVersions.get(glyphId);

    // Check for version conflict
    if (change.baseVersion && change.baseVersion !== currentVersion) {
      if (this.config.enableConflictResolution) {
        const resolution = this.resolveConflict(glyphId, change, state);
        if (!resolution.shouldApply) {
          this.stats.conflictsDetected++;
          return {
            success: false,
            error: 'Version conflict',
            currentVersion,
            conflict: resolution
          };
        }
      }
    }

    // Apply change
    try {
      const oldState = JSON.parse(JSON.stringify(state));

      if (change.type === 'governance') {
        Object.assign(state.governance, change.data);
      } else if (change.type === 'evolution') {
        Object.assign(state.evolution, change.data);
      } else if (change.type === 'metrics') {
        Object.assign(state.metrics, change.data);
      } else if (change.type === 'full') {
        Object.assign(state, change.data);
      }

      // Update metadata
      state.lastModified = Date.now();
      state.version = currentVersion + 1;
      this.stateVersions.set(glyphId, state.version);

      // Record change in history
      if (this.config.enableChangeTracking) {
        this.recordChange({
          glyphId,
          type: change.type,
          data: change.data,
          oldState,
          newState: JSON.parse(JSON.stringify(state)),
          clientId,
          timestamp: Date.now(),
          version: state.version
        });
      }

      this.stats.changesApplied++;

      return {
        success: true,
        oldState,
        newState: state,
        version: state.version
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
        change
      };
    }
  }

  /**
   * Resolve conflicts for concurrent updates
   */
  resolveConflict(glyphId, incomingChange, currentState) {
    // Last-write-wins strategy (can be customized)
    const incomingTime = incomingChange.timestamp || Date.now();
    const currentTime = currentState.lastModified;

    if (incomingTime > currentTime) {
      return { shouldApply: true, strategy: 'last-write-wins', winner: 'incoming' };
    } else {
      return { shouldApply: false, strategy: 'last-write-wins', winner: 'current' };
    }
  }

  /**
   * Record change in history
   */
  recordChange(change) {
    this.changeHistory.push(change);

    // Trim history if too large
    if (this.changeHistory.length > this.config.maxChangeHistory) {
      this.changeHistory = this.changeHistory.slice(-this.config.maxChangeHistory);
    }
  }

  /**
   * Get current state of a glyph
   */
  getGlyphState(glyphId) {
    return this.glyphStates.get(glyphId);
  }

  /**
   * Get multiple glyph states
   */
  getGlyphStates(glyphIds) {
    const states = {};
    glyphIds.forEach(glyphId => {
      const state = this.glyphStates.get(glyphId);
      if (state) {
        states[glyphId] = state;
      }
    });
    return states;
  }

  /**
   * Get state changes since a version
   */
  getStateChangesSince(glyphId, sinceVersion) {
    const changes = this.changeHistory.filter(change =>
      change.glyphId === glyphId && change.version > sinceVersion
    );
    return changes;
  }

  /**
   * Register client subscription to glyph
   */
  subscribeClient(clientId, glyphId) {
    if (!this.clientSubscriptions.has(clientId)) {
      this.clientSubscriptions.set(clientId, new Set());
    }
    this.clientSubscriptions.get(clientId).add(glyphId);
  }

  /**
   * Unregister client subscription
   */
  unsubscribeClient(clientId, glyphId) {
    const subscriptions = this.clientSubscriptions.get(clientId);
    if (subscriptions) {
      subscriptions.delete(glyphId);
    }
  }

  /**
   * Get clients subscribed to glyph
   */
  getSubscribedClients(glyphId) {
    const clients = new Set();
    this.clientSubscriptions.forEach((subscriptions, clientId) => {
      if (subscriptions.has(glyphId)) {
        clients.add(clientId);
      }
    });
    return clients;
  }

  /**
   * Get glyphs subscribed by client
   */
  getClientSubscriptions(clientId) {
    const subscriptions = this.clientSubscriptions.get(clientId);
    return subscriptions ? Array.from(subscriptions) : [];
  }

  /**
   * Create sync message for state
   */
  createSyncMessage(glyphId, clientId = null) {
    const state = this.glyphStates.get(glyphId);
    if (!state) {
      return null;
    }

    // Get recent changes for delta sync
    const recentChanges = this.changeHistory
      .filter(change => change.glyphId === glyphId)
      .slice(-10);

    return {
      id: this.generateMessageId(),
      type: 'sync:state',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        state,
        version: state.version,
        recentChanges,
        clientId
      }
    };
  }

  /**
   * Create broadcast message for change
   */
  createBroadcastMessage(glyphId, change) {
    const state = this.glyphStates.get(glyphId);
    if (!state) {
      return null;
    }

    return {
      id: this.generateMessageId(),
      type: `sync:updated:${change.type}`,
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        change,
        newState: state,
        version: state.version
      }
    };
  }

  /**
   * Handle sync request from client
   */
  handleSyncRequest(glyphId, clientId, options = {}) {
    const state = this.glyphStates.get(glyphId);
    if (!state) {
      return {
        success: false,
        error: `Glyph ${glyphId} not found`
      };
    }

    // Register subscription
    this.subscribeClient(clientId, glyphId);
    this.stats.syncRequests++;

    // Determine sync type
    const sinceVersion = options.sinceVersion || 0;
    const includeHistory = options.includeHistory || false;

    let response = {
      success: true,
      glyphId,
      state,
      version: state.version
    };

    // Send delta if client has old version
    if (sinceVersion > 0 && sinceVersion < state.version) {
      response.delta = this.getStateChangesSince(glyphId, sinceVersion);
    }

    // Include change history if requested
    if (includeHistory) {
      response.history = this.changeHistory.filter(c => c.glyphId === glyphId);
    }

    return response;
  }

  /**
   * Batch update multiple glyphs
   */
  batchUpdate(updates) {
    const results = [];

    for (const update of updates) {
      const result = this.applyChange(update.glyphId, update.change, update.clientId);
      results.push(result);
    }

    return results;
  }

  /**
   * Get sync statistics
   */
  getStats() {
    return {
      ...this.stats,
      glyphsManaged: this.glyphStates.size,
      changeHistorySize: this.changeHistory.length,
      clientSubscriptions: this.clientSubscriptions.size,
      pendingUpdates: this.pendingUpdates.size
    };
  }

  /**
   * Export state snapshot
   */
  exportSnapshot() {
    const snapshot = {
      timestamp: new Date().toISOString(),
      glyphStates: Array.from(this.glyphStates.entries()),
      stateVersions: Array.from(this.stateVersions.entries()),
      changeHistory: this.changeHistory.slice(-100)
    };
    return snapshot;
  }

  /**
   * Import state snapshot
   */
  importSnapshot(snapshot) {
    this.glyphStates = new Map(snapshot.glyphStates);
    this.stateVersions = new Map(snapshot.stateVersions);
    this.changeHistory = snapshot.changeHistory || [];
  }

  /**
   * Generate unique message ID
   */
  generateMessageId() {
    return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear all state
   */
  clear() {
    this.glyphStates.clear();
    this.stateVersions.clear();
    this.changeHistory = [];
    this.pendingUpdates.clear();
    this.clientSubscriptions.clear();
  }

  /**
   * Get glyph change history
   */
  getGlyphHistory(glyphId, limit = 50) {
    return this.changeHistory
      .filter(change => change.glyphId === glyphId)
      .slice(-limit);
  }

  /**
   * Validate state consistency
   */
  validateConsistency() {
    const issues = [];

    this.glyphStates.forEach((state, glyphId) => {
      const version = this.stateVersions.get(glyphId);

      if (!version) {
        issues.push(`Missing version for glyph ${glyphId}`);
      }

      if (state.version !== version) {
        issues.push(`Version mismatch for glyph ${glyphId}: state=${state.version}, map=${version}`);
      }

      // Check that state has required fields
      if (!state.governance || !state.evolution || !state.metrics) {
        issues.push(`Missing state sections for glyph ${glyphId}`);
      }
    });

    return {
      consistent: issues.length === 0,
      issues
    };
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SyncManager;
}
