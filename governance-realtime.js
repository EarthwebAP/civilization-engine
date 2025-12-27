/**
 * LEDONOVA Real-Time Governance Module v1.0
 * Real-time governance updates via WebSocket
 *
 * Features:
 * - Broadcast governance changes to subscribed clients
 * - Real-time approval notifications
 * - Conflict alerts
 * - Integrity score updates
 * - Live change log updates
 * - Access control notifications
 */

class GovernanceRealtimeModule {
  constructor(wsServer, syncManager, governanceAPI, config = {}) {
    this.wsServer = wsServer;
    this.syncManager = syncManager;
    this.governanceAPI = governanceAPI;

    this.config = {
      enableBroadcast: config.enableBroadcast !== false,
      enableNotifications: config.enableNotifications !== false,
      ...config
    };

    // Track subscribers
    this.changeSubscribers = new Map(); // glyphId -> Set<clientId>
    this.approvalSubscribers = new Map(); // glyphId -> Set<clientId>
    this.conflictSubscribers = new Map(); // glyphId -> Set<clientId>

    this.statistics = {
      changesNotified: 0,
      approvalsNotified: 0,
      conflictsNotified: 0,
      integrityUpdates: 0
    };
  }

  /**
   * Initialize real-time governance
   */
  initialize() {
    if (!this.wsServer) return;

    // Register message handlers
    this.wsServer.registerHandler('governance:subscribe', (clientId, message) => {
      this.handleSubscribe(clientId, message);
    });

    this.wsServer.registerHandler('governance:change-request', (clientId, message) => {
      this.handleChangeRequest(clientId, message);
    });

    this.wsServer.registerHandler('governance:approval-submit', (clientId, message) => {
      this.handleApprovalSubmit(clientId, message);
    });

    console.log('[Governance RT] Initialized');
  }

  /**
   * Handle client subscription to governance updates
   */
  handleSubscribe(clientId, message) {
    const { glyphId, type } = message.data;

    if (!glyphId || !type) {
      return;
    }

    if (type === 'changes') {
      if (!this.changeSubscribers.has(glyphId)) {
        this.changeSubscribers.set(glyphId, new Set());
      }
      this.changeSubscribers.get(glyphId).add(clientId);

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'governance:subscribed',
        timestamp: new Date().toISOString(),
        data: { glyphId, type: 'changes' }
      });
    }
    else if (type === 'approvals') {
      if (!this.approvalSubscribers.has(glyphId)) {
        this.approvalSubscribers.set(glyphId, new Set());
      }
      this.approvalSubscribers.get(glyphId).add(clientId);

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'governance:subscribed',
        timestamp: new Date().toISOString(),
        data: { glyphId, type: 'approvals' }
      });
    }
    else if (type === 'conflicts') {
      if (!this.conflictSubscribers.has(glyphId)) {
        this.conflictSubscribers.set(glyphId, new Set());
      }
      this.conflictSubscribers.get(glyphId).add(clientId);

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'governance:subscribed',
        timestamp: new Date().toISOString(),
        data: { glyphId, type: 'conflicts' }
      });
    }
  }

  /**
   * Handle change request from client
   */
  async handleChangeRequest(clientId, message) {
    const { glyphId, field, value, reason } = message.data;

    if (!glyphId || !field || value === undefined) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:invalid-change-request',
        timestamp: new Date().toISOString(),
        data: { error: 'Missing required fields' }
      });
      return;
    }

    try {
      // Apply change through governance API
      const result = await this.governanceAPI.applyChange(glyphId, field, value, reason, clientId);

      if (result.success) {
        // Broadcast change to subscribers
        this.broadcastChange(glyphId, {
          field,
          value,
          reason,
          timestamp: Date.now(),
          clientId
        });

        this.wsServer.sendToClient(clientId, {
          id: message.id,
          type: 'governance:change-accepted',
          timestamp: new Date().toISOString(),
          data: {
            glyphId,
            field,
            value,
            changeId: result.changeId
          }
        });

        this.statistics.changesNotified++;
      } else {
        this.wsServer.sendToClient(clientId, {
          id: message.id,
          type: 'governance:change-rejected',
          timestamp: new Date().toISOString(),
          data: {
            glyphId,
            field,
            reason: result.error || 'Change rejected'
          }
        });
      }

    } catch (error) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:change-failed',
        timestamp: new Date().toISOString(),
        data: { error: error.message }
      });
    }
  }

  /**
   * Handle approval submission from client
   */
  async handleApprovalSubmit(clientId, message) {
    const { glyphId, approvalId, decision, comment } = message.data;

    if (!glyphId || !approvalId || !decision) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:invalid-approval',
        timestamp: new Date().toISOString(),
        data: { error: 'Missing required fields' }
      });
      return;
    }

    try {
      // Submit approval through governance API
      const result = await this.governanceAPI.submitApproval(glyphId, approvalId, decision, comment, clientId);

      if (result.success) {
        // Broadcast approval decision to subscribers
        this.broadcastApproval(glyphId, {
          approvalId,
          decision,
          approver: clientId,
          timestamp: Date.now(),
          comment
        });

        this.wsServer.sendToClient(clientId, {
          id: message.id,
          type: 'governance:approval-submitted',
          timestamp: new Date().toISOString(),
          data: {
            glyphId,
            approvalId,
            decision,
            status: result.status
          }
        });

        this.statistics.approvalsNotified++;
      } else {
        this.wsServer.sendToClient(clientId, {
          id: message.id,
          type: 'governance:approval-failed',
          timestamp: new Date().toISOString(),
          data: {
            approvalId,
            reason: result.error || 'Approval failed'
          }
        });
      }

    } catch (error) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:approval-failed',
        timestamp: new Date().toISOString(),
        data: { error: error.message }
      });
    }
  }

  /**
   * Broadcast governance change to subscribers
   */
  broadcastChange(glyphId, changeData) {
    const subscribers = this.changeSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'governance:change',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...changeData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });

    this.statistics.changesNotified++;
  }

  /**
   * Broadcast approval notification to subscribers
   */
  broadcastApproval(glyphId, approvalData) {
    const subscribers = this.approvalSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'governance:approval',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...approvalData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });

    this.statistics.approvalsNotified++;
  }

  /**
   * Broadcast conflict alert to subscribers
   */
  broadcastConflict(glyphId, conflictData) {
    const subscribers = this.conflictSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'governance:conflict',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...conflictData
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });

    this.statistics.conflictsNotified++;
  }

  /**
   * Send integrity score update
   */
  broadcastIntegrityScore(glyphId, score, details) {
    const subscribers = this.changeSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'governance:integrity-updated',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        score,
        details
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });

    this.statistics.integrityUpdates++;
  }

  /**
   * Send change log update
   */
  broadcastChangeLogUpdate(glyphId, entry) {
    const subscribers = this.changeSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'governance:change-log-updated',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        entry
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Send access control update
   */
  broadcastAccessControl(glyphId, role, permission, granted) {
    const subscribers = this.changeSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'governance:access-updated',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        role,
        permission,
        granted
      }
    };

    subscribers.forEach(clientId => {
      this.wsServer.sendToClient(clientId, message);
    });
  }

  /**
   * Notify approval request
   */
  notifyApprovalRequest(glyphId, approvalRequest) {
    const subscribers = this.approvalSubscribers.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'governance:approval-required',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...approvalRequest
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
      changeSubscribers: this.changeSubscribers.size,
      approvalSubscribers: this.approvalSubscribers.size,
      conflictSubscribers: this.conflictSubscribers.size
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
  module.exports = GovernanceRealtimeModule;
}
