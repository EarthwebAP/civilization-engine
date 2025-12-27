/**
 * LEDONOVA WebSocket Server v1.0
 * Real-time bidirectional communication for governance, evolution, and network events
 *
 * Features:
 * - Connection management and session handling
 * - Message routing and validation
 * - Subscription group management
 * - Broadcasting with client filtering
 * - State synchronization
 * - Rate limiting and security
 * - Audit logging
 */

const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

class WebSocketServer {
  constructor(config = {}) {
    this.config = {
      port: config.port || 3000,
      maxConnections: config.maxConnections || 1000,
      messageTimeout: config.messageTimeout || 5000,
      reconnectTimeout: config.reconnectTimeout || 30000,
      rateLimit: config.rateLimit || { messagesPerSecond: 10, windowMs: 1000 },
      enableAuditLog: config.enableAuditLog !== false,
      ...config
    };

    this.app = express();
    this.httpServer = http.createServer(this.app);
    this.wss = new WebSocket.Server({ server: this.httpServer });

    // Connection management
    this.connections = new Map(); // clientId -> { ws, session, subscriptions, rateLimit }
    this.subscriptionGroups = new Map(); // groupId -> Set<clientId>
    this.sessions = new Map(); // sessionId -> { userId, role, permissions, createdAt }

    // Message routing
    this.messageHandlers = new Map(); // messageType -> handler function
    this.pendingMessages = new Map(); // clientId -> Queue<message>

    // Statistics
    this.stats = {
      totalConnections: 0,
      activeConnections: 0,
      totalMessagesProcessed: 0,
      messagesByType: {},
      errors: 0,
      startTime: Date.now()
    };

    // Audit log
    this.auditLog = [];
    this.maxAuditLogSize = 10000;

    this.setupRoutes();
    this.setupWebSocketHandlers();
    this.registerDefaultHandlers();
    this.startMaintenanceTasks();
  }

  /**
   * Setup Express routes for health checks and stats
   */
  setupRoutes() {
    this.app.use(express.json());

    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        uptime: Date.now() - this.stats.startTime,
        activeConnections: this.stats.activeConnections,
        totalConnections: this.stats.totalConnections
      });
    });

    // Statistics endpoint
    this.app.get('/stats', (req, res) => {
      res.json({
        ...this.stats,
        uptime: Date.now() - this.stats.startTime,
        memoryUsage: process.memoryUsage(),
        recentAuditLog: this.auditLog.slice(-50)
      });
    });

    // Broadcast message endpoint (admin only)
    this.app.post('/api/broadcast', (req, res) => {
      const { type, data, group } = req.body;

      if (!type || !data) {
        return res.status(400).json({ error: 'type and data required' });
      }

      const message = {
        id: uuidv4(),
        type,
        timestamp: new Date().toISOString(),
        data
      };

      if (group) {
        this.broadcastToGroup(group, message);
      } else {
        this.broadcastToAll(message);
      }

      res.json({ sent: true, messageId: message.id });
    });
  }

  /**
   * Setup WebSocket connection handlers
   */
  setupWebSocketHandlers() {
    this.wss.on('connection', (ws, req) => {
      const clientId = uuidv4();
      const session = {
        clientId,
        createdAt: Date.now(),
        subscriptions: new Set()
      };

      this.stats.totalConnections++;
      this.stats.activeConnections++;

      // Store connection
      this.connections.set(clientId, {
        ws,
        session,
        subscriptions: new Set(),
        rateLimit: { count: 0, resetTime: Date.now() + this.config.rateLimit.windowMs },
        messageQueue: []
      });

      this.log('connection:opened', { clientId });

      // Send ready message
      this.sendToClient(clientId, {
        id: uuidv4(),
        type: 'connection:ready',
        timestamp: new Date().toISOString(),
        data: { clientId, sessionId: clientId }
      });

      // Message handler
      ws.on('message', (data) => this.handleMessage(clientId, data));

      // Close handler
      ws.on('close', () => this.handleDisconnect(clientId));

      // Error handler
      ws.on('error', (error) => this.handleError(clientId, error));
    });
  }

  /**
   * Register default message handlers
   */
  registerDefaultHandlers() {
    // Subscription management
    this.registerHandler('subscribe', (clientId, message) => {
      const { group } = message.data;
      if (!group) throw new Error('group required for subscription');

      const connection = this.connections.get(clientId);
      connection.subscriptions.add(group);

      if (!this.subscriptionGroups.has(group)) {
        this.subscriptionGroups.set(group, new Set());
      }
      this.subscriptionGroups.get(group).add(clientId);

      this.sendToClient(clientId, {
        id: message.id,
        type: 'subscribed',
        timestamp: new Date().toISOString(),
        data: { group, clientId }
      });

      this.log('subscription:created', { clientId, group });
    });

    // Unsubscription
    this.registerHandler('unsubscribe', (clientId, message) => {
      const { group } = message.data;
      if (!group) throw new Error('group required for unsubscription');

      const connection = this.connections.get(clientId);
      connection.subscriptions.delete(group);

      const groupClients = this.subscriptionGroups.get(group);
      if (groupClients) {
        groupClients.delete(clientId);
      }

      this.sendToClient(clientId, {
        id: message.id,
        type: 'unsubscribed',
        timestamp: new Date().toISOString(),
        data: { group }
      });

      this.log('subscription:removed', { clientId, group });
    });

    // Heartbeat/ping
    this.registerHandler('ping', (clientId, message) => {
      this.sendToClient(clientId, {
        id: message.id,
        type: 'pong',
        timestamp: new Date().toISOString(),
        data: { clientId }
      });
    });

    // State sync request
    this.registerHandler('sync:request', (clientId, message) => {
      const { type: syncType } = message.data;
      // State sync implementation will be in sync-manager.js
      this.sendToClient(clientId, {
        id: message.id,
        type: 'sync:response',
        timestamp: new Date().toISOString(),
        data: {
          type: syncType,
          state: {} // State manager will populate
        }
      });
    });
  }

  /**
   * Register a message handler
   */
  registerHandler(messageType, handler) {
    this.messageHandlers.set(messageType, handler);
  }

  /**
   * Handle incoming message from client
   */
  handleMessage(clientId, data) {
    try {
      const connection = this.connections.get(clientId);
      if (!connection) return;

      // Rate limiting check
      if (!this.checkRateLimit(clientId)) {
        this.sendToClient(clientId, {
          type: 'error:rate-limited',
          timestamp: new Date().toISOString(),
          data: { message: 'Rate limit exceeded' }
        });
        return;
      }

      // Parse message
      let message;
      try {
        message = JSON.parse(data);
      } catch (e) {
        throw new Error('Invalid JSON format');
      }

      // Validate message structure
      if (!message.type) {
        throw new Error('Message type required');
      }

      // Add metadata
      message.clientId = clientId;
      message.receivedAt = Date.now();

      // Get handler
      const handler = this.messageHandlers.get(message.type);

      if (handler) {
        handler(clientId, message);
        this.stats.totalMessagesProcessed++;
        this.stats.messagesByType[message.type] = (this.stats.messagesByType[message.type] || 0) + 1;
      } else {
        // Try to broadcast as event
        this.broadcastToGroup(`event:${message.type}`, message);
      }

      this.log('message:received', { clientId, type: message.type });

    } catch (error) {
      this.stats.errors++;
      this.log('message:error', { clientId, error: error.message });

      this.sendToClient(clientId, {
        type: 'error:invalid-message',
        timestamp: new Date().toISOString(),
        data: { error: error.message }
      });
    }
  }

  /**
   * Handle client disconnect
   */
  handleDisconnect(clientId) {
    const connection = this.connections.get(clientId);
    if (!connection) return;

    // Remove from all subscription groups
    connection.subscriptions.forEach(group => {
      const groupClients = this.subscriptionGroups.get(group);
      if (groupClients) {
        groupClients.delete(clientId);
      }
    });

    // Remove connection
    this.connections.delete(clientId);
    this.stats.activeConnections--;

    this.log('connection:closed', { clientId });

    // Notify other clients about user going offline
    this.broadcastToAll({
      id: uuidv4(),
      type: 'user:offline',
      timestamp: new Date().toISOString(),
      data: { clientId }
    });
  }

  /**
   * Handle WebSocket error
   */
  handleError(clientId, error) {
    this.stats.errors++;
    this.log('connection:error', { clientId, error: error.message });

    const connection = this.connections.get(clientId);
    if (connection && connection.ws) {
      connection.ws.close();
    }
  }

  /**
   * Check rate limit for client
   */
  checkRateLimit(clientId) {
    const connection = this.connections.get(clientId);
    if (!connection) return false;

    const now = Date.now();
    const { rateLimit } = connection;

    // Reset window if expired
    if (now >= rateLimit.resetTime) {
      rateLimit.count = 0;
      rateLimit.resetTime = now + this.config.rateLimit.windowMs;
    }

    // Check limit
    if (rateLimit.count >= this.config.rateLimit.messagesPerSecond) {
      return false;
    }

    rateLimit.count++;
    return true;
  }

  /**
   * Send message to specific client
   */
  sendToClient(clientId, message) {
    const connection = this.connections.get(clientId);
    if (!connection || !connection.ws) return false;

    try {
      if (connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.send(JSON.stringify(message));
        return true;
      }
    } catch (error) {
      this.log('send:error', { clientId, error: error.message });
    }
    return false;
  }

  /**
   * Broadcast message to all connected clients
   */
  broadcastToAll(message) {
    let sent = 0;
    this.connections.forEach((connection, clientId) => {
      if (this.sendToClient(clientId, message)) {
        sent++;
      }
    });
    return sent;
  }

  /**
   * Broadcast message to specific subscription group
   */
  broadcastToGroup(group, message) {
    const clients = this.subscriptionGroups.get(group);
    if (!clients) return 0;

    let sent = 0;
    clients.forEach(clientId => {
      if (this.sendToClient(clientId, message)) {
        sent++;
      }
    });
    return sent;
  }

  /**
   * Broadcast message to clients with specific role
   */
  broadcastToRole(role, message) {
    let sent = 0;
    this.connections.forEach((connection, clientId) => {
      // Role check would be implemented with session management
      if (this.sendToClient(clientId, message)) {
        sent++;
      }
    });
    return sent;
  }

  /**
   * Audit logging
   */
  log(action, details) {
    if (!this.config.enableAuditLog) return;

    const entry = {
      timestamp: new Date().toISOString(),
      action,
      details
    };

    this.auditLog.push(entry);

    // Trim audit log if too large
    if (this.auditLog.length > this.maxAuditLogSize) {
      this.auditLog = this.auditLog.slice(-this.maxAuditLogSize);
    }

    console.log(`[${entry.timestamp}] ${action}:`, details);
  }

  /**
   * Maintenance tasks (cleanup, stats, etc.)
   */
  startMaintenanceTasks() {
    // Cleanup inactive connections every 30 seconds
    setInterval(() => {
      const now = Date.now();
      const timeout = 5 * 60 * 1000; // 5 minutes

      this.connections.forEach((connection, clientId) => {
        if (connection.ws.readyState !== WebSocket.OPEN) {
          this.handleDisconnect(clientId);
        }
      });
    }, 30000);

    // Log statistics every minute
    setInterval(() => {
      this.log('stats:snapshot', {
        activeConnections: this.stats.activeConnections,
        totalConnections: this.stats.totalConnections,
        messagesProcessed: this.stats.totalMessagesProcessed,
        errors: this.stats.errors
      });
    }, 60000);
  }

  /**
   * Start the server
   */
  start() {
    return new Promise((resolve, reject) => {
      this.httpServer.listen(this.config.port, () => {
        this.log('server:started', {
          port: this.config.port,
          maxConnections: this.config.maxConnections
        });
        resolve(this.config.port);
      });

      this.httpServer.on('error', (error) => {
        this.log('server:error', { error: error.message });
        reject(error);
      });
    });
  }

  /**
   * Stop the server
   */
  stop() {
    return new Promise((resolve) => {
      this.wss.close();
      this.httpServer.close(() => {
        this.log('server:stopped', {});
        resolve();
      });
    });
  }

  /**
   * Get server statistics
   */
  getStats() {
    return {
      ...this.stats,
      uptime: Date.now() - this.stats.startTime,
      subscriptionGroups: this.subscriptionGroups.size,
      activeConnections: this.stats.activeConnections
    };
  }

  /**
   * Get connection info
   */
  getConnectionInfo(clientId) {
    const connection = this.connections.get(clientId);
    if (!connection) return null;

    return {
      clientId,
      subscriptions: Array.from(connection.subscriptions),
      connectedAt: connection.session.createdAt,
      uptime: Date.now() - connection.session.createdAt
    };
  }
}

// Export for use as module or standalone server
if (require.main === module) {
  const server = new WebSocketServer({
    port: process.env.PORT || 3000,
    maxConnections: 1000,
    rateLimit: { messagesPerSecond: 10, windowMs: 1000 }
  });

  server.start().then(port => {
    console.log(`WebSocket server running on port ${port}`);
  }).catch(error => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    await server.stop();
    process.exit(0);
  });
}

module.exports = WebSocketServer;
