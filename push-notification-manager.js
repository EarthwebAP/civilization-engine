/**
 * LEDONOVA Push Notification Manager v1.0
 * Web Push notification handling and management
 *
 * Features:
 * - Web Push API integration
 * - Service Worker registration
 * - Notification categories and actions
 * - Click and action handling
 * - Notification history
 * - Permission management
 * - Batch notifications
 */

class PushNotificationManager {
  constructor(config = {}) {
    this.config = {
      serviceWorkerPath: config.serviceWorkerPath || '/service-worker.js',
      vapidPublicKey: config.vapidPublicKey || null,
      enableLogging: config.enableLogging !== false,
      maxNotifications: config.maxNotifications || 50,
      ...config
    };

    // Service Worker registration
    this.registration = null;

    // Notification history
    this.notifications = [];

    // Notification handlers
    this.handlers = new Map();

    // Permission state
    this.permission = 'default';

    // Initialize
    this.init();
  }

  /**
   * Initialize push notification system
   */
  async init() {
    try {
      // Check browser support
      if (!('serviceWorker' in navigator)) {
        this.log('Service Worker not supported');
        return;
      }

      if (!('PushManager' in window)) {
        this.log('Push Manager not supported');
        return;
      }

      // Register service worker
      this.registration = await navigator.serviceWorker.register(this.config.serviceWorkerPath);
      this.log('Service Worker registered');

      // Check notification permission
      this.updatePermissionStatus();

      // Listen for permission changes
      if ('permissions' in navigator) {
        const result = await navigator.permissions.query({ name: 'notifications' });
        result.addEventListener('change', () => this.updatePermissionStatus());
      }

      // Register default handlers
      this.registerDefaultHandlers();

    } catch (error) {
      this.log('Initialization failed:', error);
    }
  }

  /**
   * Update permission status
   */
  updatePermissionStatus() {
    if ('Notification' in window) {
      this.permission = Notification.permission;
      this.log('Permission status:', this.permission);
    }
  }

  /**
   * Request notification permission
   */
  async requestPermission() {
    if (!('Notification' in window)) {
      this.log('Notifications not supported');
      return false;
    }

    if (this.permission === 'granted') {
      return true;
    }

    try {
      const permission = await Notification.requestPermission();
      this.permission = permission;

      if (permission === 'granted') {
        this.log('Notification permission granted');
        return true;
      } else {
        this.log('Notification permission denied');
        return false;
      }

    } catch (error) {
      this.log('Permission request failed:', error);
      return false;
    }
  }

  /**
   * Check if notifications are enabled
   */
  isEnabled() {
    return this.permission === 'granted' && this.registration !== null;
  }

  /**
   * Show local notification
   */
  showNotification(title, options = {}) {
    if (!this.isEnabled()) {
      return false;
    }

    const notificationOptions = {
      icon: options.icon || '/icon-192.png',
      badge: options.badge || '/badge-72.png',
      tag: options.tag || `notif-${Date.now()}`,
      requireInteraction: options.requireInteraction || false,
      actions: options.actions || [],
      data: options.data || {},
      vibrate: options.vibrate || [200, 100, 200],
      ...options
    };

    try {
      this.registration.showNotification(title, notificationOptions);

      // Track in history
      this.addToHistory({
        title,
        timestamp: Date.now(),
        type: options.type || 'general',
        options: notificationOptions
      });

      return true;

    } catch (error) {
      this.log('Show notification failed:', error);
      return false;
    }
  }

  /**
   * Notify XP award
   */
  notifyXPAward(glyphId, amount, source) {
    return this.showNotification(`XP Awarded: +${amount}`, {
      type: 'xp-award',
      body: `Glyph #${glyphId} earned ${amount} XP from ${source}`,
      icon: '/icons/xp-award.png',
      tag: `xp-${glyphId}-${Date.now()}`,
      data: {
        glyphId,
        amount,
        source,
        action: 'view-evolution'
      },
      actions: [
        {
          action: 'view',
          title: 'View Progress'
        }
      ]
    });
  }

  /**
   * Notify stage up
   */
  notifyStageUp(glyphId, newStage) {
    return this.showNotification(`🎉 Stage Up!`, {
      type: 'stage-up',
      body: `Glyph #${glyphId} reached Stage ${newStage}!`,
      icon: '/icons/stage-up.png',
      tag: `stage-${glyphId}`,
      requireInteraction: true,
      data: {
        glyphId,
        newStage,
        action: 'celebrate'
      },
      actions: [
        {
          action: 'celebrate',
          title: 'View Celebration'
        }
      ],
      vibrate: [100, 50, 100, 50, 100]
    });
  }

  /**
   * Notify feature unlock
   */
  notifyFeatureUnlock(glyphId, featureName) {
    return this.showNotification(`✨ Feature Unlocked`, {
      type: 'feature-unlock',
      body: `${featureName} is now available for Glyph #${glyphId}`,
      icon: '/icons/feature-unlock.png',
      tag: `feature-${glyphId}-${featureName}`,
      data: {
        glyphId,
        featureName
      }
    });
  }

  /**
   * Notify approval request
   */
  notifyApprovalRequest(glyphId, approvalType) {
    return this.showNotification(`⚠️ Approval Needed`, {
      type: 'approval-request',
      body: `${approvalType} for Glyph #${glyphId} requires your approval`,
      icon: '/icons/approval.png',
      tag: `approval-${glyphId}`,
      requireInteraction: true,
      data: {
        glyphId,
        approvalType,
        action: 'approve'
      },
      actions: [
        {
          action: 'approve',
          title: 'Approve'
        },
        {
          action: 'reject',
          title: 'Reject'
        }
      ]
    });
  }

  /**
   * Notify conflict detection
   */
  notifyConflictDetected(glyphId, conflictType) {
    return this.showNotification(`🚨 Conflict Detected`, {
      type: 'conflict-alert',
      body: `${conflictType} conflict on Glyph #${glyphId}`,
      icon: '/icons/conflict.png',
      tag: `conflict-${glyphId}`,
      requireInteraction: true,
      data: {
        glyphId,
        conflictType
      },
      actions: [
        {
          action: 'resolve',
          title: 'Resolve'
        }
      ],
      vibrate: [200, 100, 200, 100, 200]
    });
  }

  /**
   * Notify constellation formed
   */
  notifyConstellationFormed(constellationId, nodeCount) {
    return this.showNotification(`✨ Constellation Formed`, {
      type: 'constellation',
      body: `New constellation with ${nodeCount} members connected`,
      icon: '/icons/constellation.png',
      tag: `constellation-${constellationId}`,
      data: {
        constellationId,
        nodeCount
      }
    });
  }

  /**
   * Notify sync completed
   */
  notifySyncCompleted(itemCount) {
    return this.showNotification(`✓ Sync Complete`, {
      type: 'sync',
      body: `${itemCount} items synced`,
      icon: '/icons/sync.png',
      tag: 'sync-completed',
      data: { itemCount }
    });
  }

  /**
   * Notify connection restored
   */
  notifyConnectionRestored() {
    return this.showNotification(`📡 Connection Restored`, {
      type: 'connection',
      body: 'Back online',
      icon: '/icons/online.png',
      tag: 'connection-restored'
    });
  }

  /**
   * Register notification click handler
   */
  onNotificationClick(handler) {
    this.handlers.set('click', handler);
  }

  /**
   * Register notification action handler
   */
  onNotificationAction(action, handler) {
    if (!this.handlers.has('action')) {
      this.handlers.set('action', new Map());
    }
    this.handlers.get('action').set(action, handler);
  }

  /**
   * Handle notification click (called from service worker)
   */
  handleNotificationClick(notification) {
    const handler = this.handlers.get('click');
    if (handler) {
      try {
        handler(notification);
      } catch (error) {
        this.log('Click handler error:', error);
      }
    }

    // Default action handling
    const data = notification.data || {};
    if (data.action) {
      this.handleNotificationAction(data.action, notification);
    }
  }

  /**
   * Handle notification action
   */
  handleNotificationAction(action, notification) {
    const actions = this.handlers.get('action');
    if (actions && actions.has(action)) {
      try {
        actions.get(action)(notification);
      } catch (error) {
        this.log('Action handler error:', error);
      }
    }

    // Default action mappings
    switch (action) {
      case 'view':
      case 'view-evolution':
        window.location.hash = `#glyph/${notification.data.glyphId}/evolution`;
        break;

      case 'celebrate':
      case 'view-celebration':
        window.location.hash = `#glyph/${notification.data.glyphId}/celebrate`;
        break;

      case 'approve':
        window.location.hash = `#approvals`;
        break;

      case 'reject':
        window.location.hash = `#approvals`;
        break;

      case 'resolve':
        window.location.hash = `#conflicts`;
        break;

      default:
        window.location.hash = `#glyph/${notification.data.glyphId}`;
    }

    notification.close();
  }

  /**
   * Add notification to history
   */
  addToHistory(notification) {
    this.notifications.unshift(notification);

    // Trim history
    if (this.notifications.length > this.config.maxNotifications) {
      this.notifications = this.notifications.slice(0, this.config.maxNotifications);
    }
  }

  /**
   * Get notification history
   */
  getHistory(type = null) {
    if (type) {
      return this.notifications.filter(n => n.type === type);
    }
    return this.notifications;
  }

  /**
   * Clear notification history
   */
  clearHistory() {
    this.notifications = [];
  }

  /**
   * Batch show notifications
   */
  async showBatch(notifications) {
    for (const notif of notifications) {
      this.showNotification(notif.title, notif.options);
      await new Promise(resolve => setTimeout(resolve, 100)); // Stagger notifications
    }
  }

  /**
   * Subscribe to push service
   */
  async subscribeToPush() {
    if (!this.registration || !this.config.vapidPublicKey) {
      this.log('Cannot subscribe: missing registration or VAPID key');
      return null;
    }

    try {
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(this.config.vapidPublicKey)
      });

      this.log('Subscribed to push:', subscription);
      return subscription;

    } catch (error) {
      this.log('Push subscription failed:', error);
      return null;
    }
  }

  /**
   * Get push subscription
   */
  async getSubscription() {
    if (!this.registration) {
      return null;
    }

    return await this.registration.pushManager.getSubscription();
  }

  /**
   * Unsubscribe from push
   */
  async unsubscribeFromPush() {
    if (!this.registration) {
      return false;
    }

    try {
      const subscription = await this.registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        this.log('Unsubscribed from push');
        return true;
      }
    } catch (error) {
      this.log('Unsubscribe failed:', error);
    }

    return false;
  }

  /**
   * Convert VAPID key from base64 to Uint8Array
   */
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
  }

  /**
   * Get notification status
   */
  getStatus() {
    return {
      enabled: this.isEnabled(),
      permission: this.permission,
      hasServiceWorker: this.registration !== null,
      notificationCount: this.notifications.length
    };
  }

  /**
   * Logging utility
   */
  log(...args) {
    if (this.config.enableLogging) {
      console.log('[Push Notifications]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PushNotificationManager;
}
