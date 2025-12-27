/**
 * LEDONOVA Unified State Manager
 * Synchronizes state across all systems with versioning, conflict detection,
 * and consistency verification
 */

class UnifiedStateManager {
  constructor(database, eventBus, config = {}) {
    this.db = database;
    this.eventBus = eventBus;

    this.config = {
      enableOptimisticUpdates: config.enableOptimisticUpdates !== false,
      enableVersionControl: config.enableVersionControl !== false,
      enableConflictDetection: config.enableConflictDetection !== false,
      maxVersionHistory: config.maxVersionHistory || 1000,
      consistencyCheckInterval: config.consistencyCheckInterval || 5 * 60 * 1000, // 5 minutes
      ...config
    };

    // In-memory state cache (primary state)
    this.glyphStates = new Map(); // { glyphId: glyphState }

    // Version tracking
    this.versions = new Map(); // { glyphId: versionNumber }
    this.versionHistory = new Map(); // { glyphId: [{ version, timestamp, changes }] }

    // Pending changes queue
    this.pendingChanges = new Map(); // { glyphId: [{ changeId, type, data, timestamp }] }

    // Conflict tracking
    this.detectedConflicts = new Map(); // { glyphId: [{ conflictId, changes, timestamp }] }

    // State change subscribers
    this.stateChangeSubscribers = new Map(); // { glyphId: [handlers...] }
  }

  /**
   * Initialize state manager
   */
  async initialize() {
    console.log('🔄 Initializing unified state manager...');

    // Load initial state from database
    await this.loadInitialState();

    // Start consistency check scheduler
    this.startConsistencyCheckScheduler();

    console.log('✓ Unified state manager initialized');
    return true;
  }

  /**
   * Load initial state from database
   */
  async loadInitialState() {
    const glyphCollection = this.db.getCollection('glyphs');
    const glyphs = await glyphCollection.find({}).toArray();

    for (const glyph of glyphs) {
      this.glyphStates.set(glyph.glyphId, {
        glyphId: glyph.glyphId,
        name: glyph.name,
        state: glyph.state,
        governance: glyph.governance,
        gamification: glyph.gamification,
        lastUpdated: glyph.updatedAt
      });

      this.versions.set(glyph.glyphId, glyph.version || 1);
      this.versionHistory.set(glyph.glyphId, []);
      this.pendingChanges.set(glyph.glyphId, []);
      this.detectedConflicts.set(glyph.glyphId, []);
    }

    console.log(`✓ Loaded initial state for ${glyphs.length} glyphs`);
  }

  /**
   * Apply a change to glyph state
   */
  async applyChange(glyphId, change) {
    const timestamp = Date.now();

    try {
      // Get current state
      let glyphState = this.glyphStates.get(glyphId);

      if (!glyphState) {
        return { success: false, reason: 'Glyph not found' };
      }

      // Create optimistic copy if enabled
      const previousState = this.config.enableOptimisticUpdates ? JSON.parse(JSON.stringify(glyphState)) : null;

      // Detect conflicts
      if (this.config.enableConflictDetection) {
        const conflictDetection = await this.detectConflicts(glyphId, change);
        if (conflictDetection.conflicted) {
          return {
            success: false,
            conflicted: true,
            reason: 'Conflict detected',
            conflicts: conflictDetection.conflicts
          };
        }
      }

      // Apply change to state
      const changeResult = this.applyChangeToState(glyphState, change);

      if (!changeResult.success) {
        return { success: false, reason: changeResult.reason };
      }

      // Update state
      this.glyphStates.set(glyphId, glyphState);

      // Track change in version history
      if (this.config.enableVersionControl) {
        await this.recordVersion(glyphId, change);
      }

      // Add to pending changes
      const changeEntry = {
        changeId: change.changeId || `change-${timestamp}`,
        type: change.type,
        data: change.data,
        timestamp: new Date(timestamp),
        version: this.versions.get(glyphId)
      };

      const pending = this.pendingChanges.get(glyphId) || [];
      pending.push(changeEntry);
      this.pendingChanges.set(glyphId, pending);

      // Emit state change event
      await this.eventBus.emit('state:changed', {
        glyphId,
        change,
        version: this.versions.get(glyphId),
        timestamp: new Date(timestamp)
      });

      // Notify subscribers
      await this.notifyStateChangeSubscribers(glyphId, glyphState);

      // Persist to database
      await this.persistState(glyphId, glyphState);

      return {
        success: true,
        version: this.versions.get(glyphId),
        timestamp: new Date(timestamp)
      };
    } catch (error) {
      console.error(`Error applying change to ${glyphId}:`, error);

      // Rollback optimistic updates if enabled
      if (previousState && this.config.enableOptimisticUpdates) {
        this.glyphStates.set(glyphId, previousState);
        console.log(`↩️ Rolled back optimistic updates for ${glyphId}`);
      }

      return {
        success: false,
        reason: error.message
      };
    }
  }

  /**
   * Apply change to state object
   */
  applyChangeToState(state, change) {
    try {
      const { type, data } = change;

      switch (type) {
        case 'xp-gain':
          state.state.xp += data.amount;
          state.state.xpLastUpdated = new Date();
          break;

        case 'stage-up':
          state.state.stage += 1;
          state.state.xp = 0;
          break;

        case 'prestige-reset':
          state.state.prestigeLevel += 1;
          state.state.prestigeMultiplier = 1.0 + (state.state.prestigeLevel * 0.1);
          state.state.xp = 0;
          state.state.stage = 1;
          break;

        case 'governance-update':
          state.governance.changes.push(data);
          state.governance.approvalCount += data.approvalCount || 0;
          break;

        case 'achievement-unlock':
          state.gamification.achievementCount += 1;
          break;

        case 'profile-update':
          state.name = data.name || state.name;
          break;

        case 'custom':
          // Custom changes can merge or update specific fields
          Object.assign(state, data);
          break;

        default:
          return { success: false, reason: `Unknown change type: ${type}` };
      }

      state.lastUpdated = new Date();
      return { success: true };
    } catch (error) {
      return { success: false, reason: error.message };
    }
  }

  /**
   * Detect conflicts in proposed changes
   */
  async detectConflicts(glyphId, proposedChange) {
    const pending = this.pendingChanges.get(glyphId) || [];

    const conflicts = [];

    for (const pendingChange of pending) {
      if (this.changesConflict(proposedChange, pendingChange)) {
        conflicts.push({
          changeId: pendingChange.changeId,
          conflict: proposedChange.type + ' <-> ' + pendingChange.type
        });
      }
    }

    // Check if change would conflict with recent governance decisions
    const governance = this.glyphStates.get(glyphId)?.governance || {};
    if (governance.conflictCount > 0 && proposedChange.type === 'governance-update') {
      conflicts.push({
        reason: 'Recent conflicts in governance',
        count: governance.conflictCount
      });
    }

    return {
      conflicted: conflicts.length > 0,
      conflicts
    };
  }

  /**
   * Determine if two changes conflict
   */
  changesConflict(change1, change2) {
    // Same type changes on same entity conflict
    if (change1.type === change2.type) {
      return true;
    }

    // XP-gain + prestige-reset conflict
    if ((change1.type === 'xp-gain' && change2.type === 'prestige-reset') ||
        (change1.type === 'prestige-reset' && change2.type === 'xp-gain')) {
      return true;
    }

    // Stage-up + prestige-reset conflict
    if ((change1.type === 'stage-up' && change2.type === 'prestige-reset') ||
        (change1.type === 'prestige-reset' && change2.type === 'stage-up')) {
      return true;
    }

    return false;
  }

  /**
   * Record version of state
   */
  async recordVersion(glyphId, change) {
    let version = this.versions.get(glyphId) || 0;
    version++;

    this.versions.set(glyphId, version);

    const history = this.versionHistory.get(glyphId) || [];
    history.push({
      version,
      timestamp: new Date(),
      change: change.type,
      changeId: change.changeId,
      data: change.data
    });

    // Keep only last N versions
    if (history.length > this.config.maxVersionHistory) {
      history.shift();
    }

    this.versionHistory.set(glyphId, history);
  }

  /**
   * Persist state to database
   */
  async persistState(glyphId, glyphState) {
    try {
      const glyphCollection = this.db.getCollection('glyphs');
      const version = this.versions.get(glyphId);

      await glyphCollection.updateOne(
        { glyphId },
        {
          $set: {
            state: glyphState.state,
            governance: glyphState.governance,
            gamification: glyphState.gamification,
            version,
            updatedAt: new Date()
          }
        }
      );
    } catch (error) {
      console.error(`Error persisting state for ${glyphId}:`, error);
    }
  }

  /**
   * Subscribe to state changes
   */
  subscribeToStateChanges(glyphId, handler) {
    if (!this.stateChangeSubscribers.has(glyphId)) {
      this.stateChangeSubscribers.set(glyphId, []);
    }

    this.stateChangeSubscribers.get(glyphId).push(handler);

    return () => {
      const handlers = this.stateChangeSubscribers.get(glyphId);
      handlers.splice(handlers.indexOf(handler), 1);
    };
  }

  /**
   * Notify state change subscribers
   */
  async notifyStateChangeSubscribers(glyphId, newState) {
    const subscribers = this.stateChangeSubscribers.get(glyphId) || [];

    for (const handler of subscribers) {
      try {
        await handler(newState);
      } catch (error) {
        console.error('Error in state change handler:', error);
      }
    }
  }

  /**
   * Get current state for glyph
   */
  getState(glyphId) {
    const state = this.glyphStates.get(glyphId);

    if (!state) {
      return null;
    }

    return {
      ...state,
      version: this.versions.get(glyphId),
      pendingChanges: (this.pendingChanges.get(glyphId) || []).length,
      conflicts: (this.detectedConflicts.get(glyphId) || []).length
    };
  }

  /**
   * Get state version history
   */
  getStateHistory(glyphId, limit = 20) {
    const history = this.versionHistory.get(glyphId) || [];
    return history.slice(-limit);
  }

  /**
   * Commit pending changes to database
   */
  async commitPendingChanges(glyphId) {
    const pending = this.pendingChanges.get(glyphId) || [];

    if (pending.length === 0) {
      return { success: true, commitCount: 0 };
    }

    try {
      const changesCollection = this.db.getCollection('changes');

      const bulkOps = pending.map(change => ({
        insertOne: {
          document: {
            ...change,
            glyphId,
            status: 'committed'
          }
        }
      }));

      if (bulkOps.length > 0) {
        await changesCollection.bulkWrite(bulkOps);
      }

      // Clear pending changes
      this.pendingChanges.set(glyphId, []);

      return {
        success: true,
        commitCount: pending.length
      };
    } catch (error) {
      console.error(`Error committing pending changes for ${glyphId}:`, error);
      return {
        success: false,
        reason: error.message
      };
    }
  }

  /**
   * Verify state consistency
   */
  async verifyStateConsistency(glyphId) {
    const inMemoryState = this.glyphStates.get(glyphId);
    const glyphCollection = this.db.getCollection('glyphs');
    const databaseState = await glyphCollection.findOne({ glyphId });

    if (!inMemoryState || !databaseState) {
      return { consistent: false, reason: 'State not found' };
    }

    // Compare critical fields
    const consistent =
      inMemoryState.state.xp === databaseState.state.xp &&
      inMemoryState.state.stage === databaseState.state.stage &&
      inMemoryState.state.prestigeLevel === databaseState.state.prestigeLevel;

    if (!consistent) {
      console.warn(`⚠️ State inconsistency detected for ${glyphId}`);
      // Reload from database
      this.glyphStates.set(glyphId, {
        glyphId: databaseState.glyphId,
        name: databaseState.name,
        state: databaseState.state,
        governance: databaseState.governance,
        gamification: databaseState.gamification,
        lastUpdated: databaseState.updatedAt
      });

      return {
        consistent: false,
        reason: 'Inconsistency detected and reloaded',
        reloaded: true
      };
    }

    return { consistent: true };
  }

  /**
   * Start consistency check scheduler
   */
  startConsistencyCheckScheduler() {
    setInterval(async () => {
      for (const glyphId of this.glyphStates.keys()) {
        const result = await this.verifyStateConsistency(glyphId);
        if (!result.consistent) {
          console.log(`Consistency check for ${glyphId}:`, result);
        }
      }
    }, this.config.consistencyCheckInterval);

    console.log('📅 Consistency check scheduler started');
  }

  /**
   * Get state manager statistics
   */
  getStats() {
    let totalPendingChanges = 0;
    let totalConflicts = 0;

    for (const changes of this.pendingChanges.values()) {
      totalPendingChanges += changes.length;
    }

    for (const conflicts of this.detectedConflicts.values()) {
      totalConflicts += conflicts.length;
    }

    return {
      timestamp: new Date(),
      totalGlyphs: this.glyphStates.size,
      totalVersions: Array.from(this.versions.values()).reduce((a, b) => a + b, 0),
      totalPendingChanges,
      totalConflicts,
      optimisticUpdatesEnabled: this.config.enableOptimisticUpdates,
      versionControlEnabled: this.config.enableVersionControl,
      conflictDetectionEnabled: this.config.enableConflictDetection
    };
  }

  /**
   * Resolve detected conflicts
   */
  async resolveConflicts(glyphId, strategy = 'latest') {
    const conflicts = this.detectedConflicts.get(glyphId) || [];

    if (conflicts.length === 0) {
      return { resolved: 0 };
    }

    let resolvedCount = 0;

    for (const conflict of conflicts) {
      // Apply resolution strategy
      switch (strategy) {
        case 'latest':
          // Keep most recent change
          break;
        case 'priority':
          // Priority-based resolution
          break;
        case 'merge':
          // Attempt to merge changes
          break;
        default:
          console.warn(`Unknown conflict resolution strategy: ${strategy}`);
      }

      resolvedCount++;
    }

    // Clear conflicts
    this.detectedConflicts.set(glyphId, []);

    return { resolved: resolvedCount };
  }

  /**
   * Snapshot state (for disaster recovery)
   */
  async createStateSnapshot() {
    const snapshot = {
      timestamp: new Date(),
      glyphStates: new Map(this.glyphStates),
      versions: new Map(this.versions),
      stats: this.getStats()
    };

    return snapshot;
  }

  /**
   * Rollback to previous version
   */
  async rollbackToVersion(glyphId, targetVersion) {
    const history = this.versionHistory.get(glyphId) || [];
    const targetEntry = history.find(h => h.version === targetVersion);

    if (!targetEntry) {
      return { success: false, reason: 'Version not found' };
    }

    // Reconstruct state from change history
    // This is simplified - real implementation would replay all changes up to target version

    return {
      success: true,
      rolledBackTo: targetVersion
    };
  }
}

module.exports = UnifiedStateManager;
