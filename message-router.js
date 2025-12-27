/**
 * LEDONOVA Message Router v1.0
 * Central message routing, validation, and dispatching
 *
 * Features:
 * - Message type routing and handler registration
 * - Message validation and schema enforcement
 * - Permission-based filtering
 * - Message transformation and enrichment
 * - Event logging and audit trail
 * - Middleware chain support
 */

class MessageRouter {
  constructor(config = {}) {
    this.config = {
      enableValidation: config.enableValidation !== false,
      enableAuditLog: config.enableAuditLog !== false,
      enableMetrics: config.enableMetrics !== false,
      ...config
    };

    // Message handlers by type
    this.handlers = new Map();

    // Message schemas for validation
    this.schemas = new Map();

    // Middleware chain
    this.middleware = [];

    // Permission validators
    this.permissionValidators = [];

    // Metrics
    this.metrics = {
      messagesRouted: 0,
      messagesByType: {},
      validationErrors: 0,
      permissionDenials: 0,
      handlerErrors: 0
    };

    // Audit log
    this.auditLog = [];
    this.maxAuditLogSize = 5000;

    this.registerDefaultSchemas();
  }

  /**
   * Register default message schemas
   */
  registerDefaultSchemas() {
    // Governance messages
    this.registerSchema('governance:change', {
      required: ['glyph', 'field', 'value'],
      optional: ['reason', 'metadata']
    });

    this.registerSchema('governance:approval', {
      required: ['glyphId', 'status'],
      optional: ['approver', 'comment']
    });

    this.registerSchema('governance:conflict', {
      required: ['glyphId', 'conflictId'],
      optional: ['conflictData']
    });

    this.registerSchema('governance:resolved', {
      required: ['glyphId', 'conflictId', 'resolution'],
      optional: ['metadata']
    });

    this.registerSchema('governance:access', {
      required: ['glyphId', 'role', 'permission'],
      optional: ['duration']
    });

    // Evolution messages
    this.registerSchema('evolution:xp-gained', {
      required: ['glyphId', 'xpAmount', 'source'],
      optional: ['multiplier', 'metadata']
    });

    this.registerSchema('evolution:stage-up', {
      required: ['glyphId', 'newStage'],
      optional: ['previousStage', 'rewards']
    });

    this.registerSchema('evolution:feature-unlock', {
      required: ['glyphId', 'featureId'],
      optional: ['stage', 'metadata']
    });

    this.registerSchema('evolution:celebration', {
      required: ['glyphId', 'stage'],
      optional: ['participants', 'message']
    });

    // Interaction messages
    this.registerSchema('interaction:quest', {
      required: ['glyphId', 'questId', 'difficulty'],
      optional: ['rewards', 'metadata']
    });

    this.registerSchema('interaction:daily-draw', {
      required: ['glyphId'],
      optional: ['reward', 'metadata']
    });

    this.registerSchema('interaction:constellation', {
      required: ['glyphId', 'constellationId', 'action'],
      optional: ['size', 'metadata']
    });

    this.registerSchema('interaction:activation', {
      required: ['glyphId', 'activationType'],
      optional: ['mode', 'metadata']
    });

    // RBAC messages
    this.registerSchema('rbac:role-change', {
      required: ['userId', 'newRole'],
      optional: ['previousRole', 'reason']
    });

    this.registerSchema('rbac:permission-update', {
      required: ['userId', 'permission', 'granted'],
      optional: ['duration', 'reason']
    });

    this.registerSchema('rbac:approval-required', {
      required: ['operationId', 'operationType'],
      optional: ['metadata', 'requiredRole']
    });

    // Network messages
    this.registerSchema('network:node-updated', {
      required: ['nodeId', 'changes'],
      optional: ['metadata']
    });

    this.registerSchema('network:activation', {
      required: ['nodeId'],
      optional: ['payload', 'metadata']
    });

    this.registerSchema('network:constellation', {
      required: ['constellationId', 'nodes'],
      optional: ['strength', 'metadata']
    });

    this.registerSchema('network:metrics', {
      required: ['metrics'],
      optional: ['timestamp', 'metadata']
    });
  }

  /**
   * Register a message schema
   */
  registerSchema(messageType, schema) {
    this.schemas.set(messageType, schema);
  }

  /**
   * Register a message handler
   */
  registerHandler(messageType, handler) {
    if (!this.handlers.has(messageType)) {
      this.handlers.set(messageType, []);
    }
    this.handlers.get(messageType).push(handler);
  }

  /**
   * Register permission validator middleware
   */
  registerPermissionValidator(validator) {
    this.permissionValidators.push(validator);
  }

  /**
   * Add middleware to chain
   */
  use(middleware) {
    this.middleware.push(middleware);
  }

  /**
   * Route and process a message
   */
  async route(message, context = {}) {
    try {
      const { clientId, user, role, permissions } = context;

      // Validate message structure
      if (!message.type) {
        throw new Error('Message type required');
      }

      // Initialize result
      const result = {
        success: false,
        message: null,
        handlers: [],
        errors: []
      };

      // Execute middleware chain
      for (const middleware of this.middleware) {
        const shouldContinue = await middleware(message, context);
        if (shouldContinue === false) {
          return {
            ...result,
            success: false,
            errors: ['Middleware rejected message']
          };
        }
      }

      // Validate message against schema
      if (this.config.enableValidation) {
        const validationErrors = this.validateMessage(message);
        if (validationErrors.length > 0) {
          this.metrics.validationErrors++;
          return {
            ...result,
            success: false,
            errors: validationErrors
          };
        }
      }

      // Check permissions
      if (this.permissionValidators.length > 0) {
        const hasPermission = await this.checkPermissions(message, context);
        if (!hasPermission) {
          this.metrics.permissionDenials++;
          this.auditLog.push({
            timestamp: new Date().toISOString(),
            action: 'permission-denied',
            type: message.type,
            clientId,
            reason: 'Permission check failed'
          });
          return {
            ...result,
            success: false,
            errors: ['Permission denied']
          };
        }
      }

      // Route to handlers
      const handlers = this.handlers.get(message.type) || [];
      const broadcasts = this.getBroadcasts(message.type);

      if (handlers.length === 0 && broadcasts.length === 0) {
        this.auditLog.push({
          timestamp: new Date().toISOString(),
          action: 'no-handlers',
          type: message.type,
          clientId
        });
        return {
          ...result,
          success: false,
          errors: ['No handlers registered for this message type']
        };
      }

      // Execute handlers
      for (const handler of handlers) {
        try {
          const handlerResult = await handler(message, context);
          result.handlers.push({
            name: handler.name || 'anonymous',
            success: true,
            result: handlerResult
          });
        } catch (error) {
          this.metrics.handlerErrors++;
          result.handlers.push({
            name: handler.name || 'anonymous',
            success: false,
            error: error.message
          });
          result.errors.push(`Handler error: ${error.message}`);
        }
      }

      // Update metrics
      this.metrics.messagesRouted++;
      this.metrics.messagesByType[message.type] = (this.metrics.messagesByType[message.type] || 0) + 1;

      // Audit log
      this.auditLog.push({
        timestamp: new Date().toISOString(),
        action: 'message-routed',
        type: message.type,
        clientId,
        handlersCount: handlers.length,
        success: result.errors.length === 0
      });

      result.success = result.errors.length === 0;
      result.message = message;
      result.broadcasts = broadcasts;

      return result;

    } catch (error) {
      this.metrics.handlerErrors++;
      return {
        success: false,
        message,
        handlers: [],
        errors: [error.message]
      };
    }
  }

  /**
   * Validate message against schema
   */
  validateMessage(message) {
    const errors = [];
    const schema = this.schemas.get(message.type);

    if (!schema) {
      // No schema defined, allow message through
      return errors;
    }

    // Check required fields
    if (schema.required) {
      for (const field of schema.required) {
        if (!(field in message.data)) {
          errors.push(`Required field missing: ${field}`);
        }
      }
    }

    // Check data types
    if (schema.types) {
      for (const [field, type] of Object.entries(schema.types)) {
        if (message.data[field] && typeof message.data[field] !== type) {
          errors.push(`Invalid type for field ${field}: expected ${type}, got ${typeof message.data[field]}`);
        }
      }
    }

    return errors;
  }

  /**
   * Check if message is permitted
   */
  async checkPermissions(message, context) {
    for (const validator of this.permissionValidators) {
      const allowed = await validator(message, context);
      if (!allowed) {
        return false;
      }
    }
    return true;
  }

  /**
   * Get broadcast groups for message type
   */
  getBroadcasts(messageType) {
    const broadcasts = [];

    // Map message types to subscription groups
    if (messageType.startsWith('governance:')) {
      broadcasts.push('governance:all');
      if (messageType === 'governance:change') {
        broadcasts.push('governance:changes');
      }
    }
    if (messageType.startsWith('evolution:')) {
      broadcasts.push('evolution:all');
      if (messageType === 'evolution:xp-gained') {
        broadcasts.push('evolution:xp');
      }
      if (messageType === 'evolution:stage-up') {
        broadcasts.push('evolution:stages');
      }
    }
    if (messageType.startsWith('interaction:')) {
      broadcasts.push('interaction:all');
    }
    if (messageType.startsWith('rbac:')) {
      broadcasts.push('rbac:all');
    }
    if (messageType.startsWith('network:')) {
      broadcasts.push('network:all');
    }

    return broadcasts;
  }

  /**
   * Get routing info for a message type
   */
  getRoutingInfo(messageType) {
    const handlers = this.handlers.get(messageType) || [];
    const schema = this.schemas.get(messageType);
    const broadcasts = this.getBroadcasts(messageType);

    return {
      messageType,
      handlersCount: handlers.length,
      schema: schema || null,
      broadcasts,
      handlers: handlers.map(h => h.name || 'anonymous')
    };
  }

  /**
   * Get all registered message types
   */
  getRegisteredTypes() {
    const types = new Set();

    // From handlers
    this.handlers.forEach((_, type) => types.add(type));

    // From schemas
    this.schemas.forEach((_, type) => types.add(type));

    return Array.from(types).sort();
  }

  /**
   * Get router metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      registeredHandlers: this.handlers.size,
      registeredSchemas: this.schemas.size,
      middlewareCount: this.middleware.length,
      permissionValidators: this.permissionValidators.length,
      auditLogSize: this.auditLog.length
    };
  }

  /**
   * Get audit log
   */
  getAuditLog(limit = 100) {
    return this.auditLog.slice(-limit);
  }

  /**
   * Clear metrics
   */
  clearMetrics() {
    this.metrics = {
      messagesRouted: 0,
      messagesByType: {},
      validationErrors: 0,
      permissionDenials: 0,
      handlerErrors: 0
    };
  }
}

// Common middleware factories
const createLoggingMiddleware = (logger) => {
  return async (message, context) => {
    logger.log(`[Message] ${message.type} from ${context.clientId}`);
    return true;
  };
};

const createRateLimitMiddleware = (limit = 10, windowMs = 1000) => {
  const clientLimits = new Map();

  return async (message, context) => {
    const { clientId } = context;
    const now = Date.now();

    if (!clientLimits.has(clientId)) {
      clientLimits.set(clientId, { count: 0, resetTime: now + windowMs });
    }

    const limit_data = clientLimits.get(clientId);

    if (now >= limit_data.resetTime) {
      limit_data.count = 0;
      limit_data.resetTime = now + windowMs;
    }

    limit_data.count++;

    if (limit_data.count > limit) {
      return false; // Reject message
    }

    return true;
  };
};

const createTypeFilterMiddleware = (allowedTypes) => {
  return async (message, context) => {
    return allowedTypes.includes(message.type);
  };
};

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MessageRouter;
  module.exports.createLoggingMiddleware = createLoggingMiddleware;
  module.exports.createRateLimitMiddleware = createRateLimitMiddleware;
  module.exports.createTypeFilterMiddleware = createTypeFilterMiddleware;
}
