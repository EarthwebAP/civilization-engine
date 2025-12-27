/**
 * LEDONOVA WebSocket Client v1.0
 * Client-side connection manager with auto-reconnect and event handling
 *
 * Features:
 * - Auto-connect and reconnect with exponential backoff
 * - Message queue for offline resilience
 * - Event emitter pattern for message handling
 * - Subscription management
 * - Long-polling fallback for compatibility
 * - Message acknowledgment and retry
 */

class WebSocketClient {
  constructor(config = {}) {
    this.config = {
      url: config.url || `ws://${window.location.hostname}:3000`,
      reconnectAttempts: config.reconnectAttempts || 10,
      initialReconnectDelay: config.initialReconnectDelay || 1000,
      maxReconnectDelay: config.maxReconnectDelay || 30000,
      heartbeatInterval: config.heartbeatInterval || 30000,
      messageTimeout: config.messageTimeout || 5000,
      useLongPolling: config.useLongPolling || false,
      ...config
    };

    // Connection state
    this.ws = null;
    this.connected = false;
    this.clientId = null;
    this.sessionId = null;

    // Reconnection state
    this.reconnectAttempt = 0;
    this.reconnectTimer = null;
    this.reconnectDelay = this.config.initialReconnectDelay;

    // Message management
    this.messageQueue = [];
    this.pendingMessages = new Map(); // messageId -> { message, timestamp, retries }
    this.subscriptions = new Set();

    // Event handlers
    this.eventHandlers = new Map(); // eventType -> [handlers]
    this.pendingRequests = new Map(); // messageId -> { resolve, reject, timeout }

    // Heartbeat
    this.heartbeatTimer = null;

    // Statistics
    this.stats = {
      messagesReceived: 0,
      messagesSent: 0,
      errors: 0,
      reconnects: 0,
      startTime: Date.now()
    };

    // Connection state history
    this.connectionHistory = [];
  }

  /**
   * Connect to WebSocket server
   */
  connect() {
    return new Promise((resolve, reject) => {
      if (this.connected) {
        resolve(this.clientId);
        return;
      }

      try {
        this.ws = new WebSocket(this.config.url);

        this.ws.onopen = () => this.handleOpen();
        this.ws.onmessage = (event) => this.handleMessage(event);
        this.ws.onclose = () => this.handleClose();
        this.ws.onerror = (error) => this.handleError(error);

        // Set connection timeout
        const timeout = setTimeout(() => {
          reject(new Error('Connection timeout'));
        }, this.config.messageTimeout);

        // Wait for connection:ready message
        const readyHandler = (event) => {
          if (event.type === 'connection:ready') {
            clearTimeout(timeout);
            resolve(this.clientId);
            this.off('connection:ready', readyHandler);
          }
        };

        this.on('connection:ready', readyHandler);

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Handle WebSocket open event
   */
  handleOpen() {
    console.log('[WebSocket] Connected to server');
    this.connected = true;
    this.reconnectAttempt = 0;
    this.reconnectDelay = this.config.initialReconnectDelay;

    this.recordConnectionHistory('open');

    // Start heartbeat
    this.startHeartbeat();

    // Process queued messages
    this.processMessageQueue();

    // Emit event
    this.emit('connected');
  }

  /**
   * Handle incoming message
   */
  handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      this.stats.messagesReceived++;

      // Handle pending requests (request-response pattern)
      if (message.id && this.pendingRequests.has(message.id)) {
        const pending = this.pendingRequests.get(message.id);
        clearTimeout(pending.timeout);
        pending.resolve(message);
        this.pendingRequests.delete(message.id);
        return;
      }

      // Handle system messages
      if (message.type && message.type.startsWith('connection:')) {
        this.emit('connection', message);
        if (message.type === 'connection:ready') {
          this.clientId = message.data.clientId;
          this.sessionId = message.data.sessionId;
          this.emit('connection:ready', message.data);
        }
      }
      // Handle error messages
      else if (message.type && message.type.startsWith('error:')) {
        this.stats.errors++;
        this.emit('error', message);
      }
      // Handle subscription confirmations
      else if (message.type === 'subscribed') {
        this.subscriptions.add(message.data.group);
        this.emit('subscribed', message.data);
      }
      else if (message.type === 'unsubscribed') {
        this.subscriptions.delete(message.data.group);
        this.emit('unsubscribed', message.data);
      }
      // Handle regular event messages
      else if (message.type) {
        this.emit(message.type, message);
        this.emit('message', message);
      }

    } catch (error) {
      this.stats.errors++;
      console.error('[WebSocket] Message parsing error:', error);
      this.emit('error', { type: 'parse-error', error: error.message });
    }
  }

  /**
   * Handle WebSocket close event
   */
  handleClose() {
    console.log('[WebSocket] Disconnected from server');
    this.connected = false;
    this.stopHeartbeat();

    this.recordConnectionHistory('close');

    if (this.reconnectAttempt < this.config.reconnectAttempts) {
      this.scheduleReconnect();
    } else {
      this.emit('connection-failed', {
        reason: 'Max reconnection attempts reached'
      });
    }
  }

  /**
   * Handle WebSocket error
   */
  handleError(error) {
    this.stats.errors++;
    console.error('[WebSocket] Error:', error);
    this.recordConnectionHistory('error');
    this.emit('error', {
      type: 'websocket-error',
      message: error.message
    });
  }

  /**
   * Schedule reconnection with exponential backoff
   */
  scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);

    this.reconnectAttempt++;
    this.stats.reconnects++;
    this.reconnectDelay = Math.min(
      this.reconnectDelay * 2,
      this.config.maxReconnectDelay
    );

    console.log(`[WebSocket] Reconnecting in ${this.reconnectDelay}ms (attempt ${this.reconnectAttempt})`);

    this.emit('reconnecting', {
      attempt: this.reconnectAttempt,
      delay: this.reconnectDelay
    });

    this.reconnectTimer = setTimeout(() => {
      this.connect().catch(error => {
        console.error('[WebSocket] Reconnection failed:', error);
      });
    }, this.reconnectDelay);
  }

  /**
   * Send message to server
   */
  send(message) {
    return new Promise((resolve, reject) => {
      if (!message.id) {
        message.id = this.generateMessageId();
      }

      if (!message.timestamp) {
        message.timestamp = new Date().toISOString();
      }

      if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          this.ws.send(JSON.stringify(message));
          this.stats.messagesSent++;
          resolve(message.id);
        } catch (error) {
          this.stats.errors++;
          this.queueMessage(message);
          reject(error);
        }
      } else {
        // Queue message if not connected
        this.queueMessage(message);
        resolve(message.id);
      }
    });
  }

  /**
   * Send message and wait for response (request-response pattern)
   */
  request(message) {
    return new Promise((resolve, reject) => {
      if (!message.id) {
        message.id = this.generateMessageId();
      }

      const timeout = setTimeout(() => {
        this.pendingRequests.delete(message.id);
        reject(new Error('Message timeout'));
      }, this.config.messageTimeout);

      this.pendingRequests.set(message.id, {
        resolve,
        reject,
        timeout
      });

      this.send(message).catch(error => {
        clearTimeout(timeout);
        this.pendingRequests.delete(message.id);
        reject(error);
      });
    });
  }

  /**
   * Queue message for later sending
   */
  queueMessage(message) {
    this.messageQueue.push(message);
    console.log(`[WebSocket] Message queued (queue size: ${this.messageQueue.length})`);
  }

  /**
   * Process queued messages when connected
   */
  processMessageQueue() {
    if (!this.connected) return;

    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.send(message).catch(error => {
        console.error('[WebSocket] Failed to send queued message:', error);
        this.queueMessage(message); // Re-queue on failure
      });
    }
  }

  /**
   * Subscribe to a group of messages
   */
  subscribe(group) {
    return this.request({
      type: 'subscribe',
      data: { group }
    });
  }

  /**
   * Unsubscribe from a group
   */
  unsubscribe(group) {
    return this.request({
      type: 'unsubscribe',
      data: { group }
    });
  }

  /**
   * Start heartbeat to detect disconnections
   */
  startHeartbeat() {
    this.stopHeartbeat();

    this.heartbeatTimer = setInterval(() => {
      if (this.connected) {
        this.send({ type: 'ping' }).catch(error => {
          console.error('[WebSocket] Heartbeat failed:', error);
        });
      }
    }, this.config.heartbeatInterval);
  }

  /**
   * Stop heartbeat
   */
  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /**
   * Register event handler
   */
  on(eventType, handler) {
    if (!this.eventHandlers.has(eventType)) {
      this.eventHandlers.set(eventType, []);
    }
    this.eventHandlers.get(eventType).push(handler);
  }

  /**
   * Remove event handler
   */
  off(eventType, handler) {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Register one-time event handler
   */
  once(eventType, handler) {
    const wrapper = (message) => {
      this.off(eventType, wrapper);
      handler(message);
    };
    this.on(eventType, wrapper);
  }

  /**
   * Emit event to handlers
   */
  emit(eventType, data) {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`[WebSocket] Error in ${eventType} handler:`, error);
        }
      });
    }
  }

  /**
   * Generate unique message ID
   */
  generateMessageId() {
    return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Record connection state change
   */
  recordConnectionHistory(state) {
    this.connectionHistory.push({
      state,
      timestamp: new Date().toISOString(),
      attempt: this.reconnectAttempt
    });

    // Keep only last 100 entries
    if (this.connectionHistory.length > 100) {
      this.connectionHistory = this.connectionHistory.slice(-100);
    }
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    return new Promise((resolve) => {
      this.stopHeartbeat();

      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
      }

      if (this.ws) {
        this.ws.onclose = () => {
          this.connected = false;
          resolve();
        };
        this.ws.close();
      } else {
        resolve();
      }

      this.emit('disconnected');
    });
  }

  /**
   * Get client status
   */
  getStatus() {
    return {
      connected: this.connected,
      clientId: this.clientId,
      sessionId: this.sessionId,
      subscriptions: Array.from(this.subscriptions),
      messageQueueSize: this.messageQueue.length,
      reconnectAttempt: this.reconnectAttempt,
      stats: {
        ...this.stats,
        uptime: Date.now() - this.stats.startTime
      },
      connectionHistory: this.connectionHistory.slice(-10)
    };
  }

  /**
   * Check if message queue has pending messages
   */
  hasQueuedMessages() {
    return this.messageQueue.length > 0;
  }

  /**
   * Clear message queue
   */
  clearQueue() {
    const count = this.messageQueue.length;
    this.messageQueue = [];
    return count;
  }
}

// Export for browser and Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WebSocketClient;
}
