/**
 * LEDONOVA Offline Manager v1.0
 * Offline-first architecture with queue and automatic sync
 *
 * Features:
 * - Detect online/offline status
 * - Queue requests while offline
 * - Persist state to IndexedDB
 * - Automatic sync on reconnect
 * - Conflict resolution
 * - Sync status tracking
 * - Batch processing
 */

class OfflineManager {
  constructor(config = {}) {
    this.config = {
      dbName: config.dbName || 'LEDONOVA',
      storeName: config.storeName || 'offline-queue',
      maxQueueSize: config.maxQueueSize || 1000,
      autoSync: config.autoSync !== false,
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Connection status
    this.isOnline = navigator.onLine;

    // Queue
    this.queue = [];

    // Database
    this.db = null;

    // Sync status
    this.syncStatus = {
      syncing: false,
      lastSync: null,
      syncCount: 0,
      errorCount: 0
    };

    // Event handlers
    this.handlers = new Map();

    // Sync processors
    this.syncProcessors = new Map();

    // Initialize
    this.init();
  }

  /**
   * Initialize offline manager
   */
  async init() {
    try {
      // Setup IndexedDB
      await this.setupDatabase();

      // Load queue from storage
      await this.loadQueue();

      // Setup event listeners
      this.setupEventListeners();

      // Try initial sync
      if (this.isOnline && this.queue.length > 0) {
        await this.sync();
      }

      this.log('Offline manager initialized. Queue size:', this.queue.length);

    } catch (error) {
      this.log('Initialization failed:', error);
    }
  }

  /**
   * Setup IndexedDB
   */
  setupDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.config.dbName, 1);

      request.onerror = () => {
        this.log('Database open failed:', request.error);
        reject(request.error);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Create object stores
        if (!db.objectStoreNames.contains(this.config.storeName)) {
          const store = db.createObjectStore(this.config.storeName, { keyPath: 'id' });
          store.createIndex('type', 'type', { unique: false });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('status', 'status', { unique: false });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
    });
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    window.addEventListener('online', () => this.onOnline());
    window.addEventListener('offline', () => this.onOffline());

    // Periodic sync check (every 5 seconds when online)
    if (this.config.autoSync) {
      setInterval(() => {
        if (this.isOnline && !this.syncStatus.syncing && this.queue.length > 0) {
          this.sync();
        }
      }, 5000);
    }
  }

  /**
   * Handle online event
   */
  async onOnline() {
    this.isOnline = true;
    this.log('Going online');

    this.emit('online', { timestamp: Date.now() });

    // Start syncing if queue has items
    if (this.queue.length > 0) {
      await this.sync();
    }
  }

  /**
   * Handle offline event
   */
  onOffline() {
    this.isOnline = false;
    this.log('Going offline');

    this.emit('offline', { timestamp: Date.now() });
  }

  /**
   * Queue action for later sync
   */
  async queueAction(type, data, priority = 'medium') {
    const action = {
      id: `action-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      data,
      priority,
      timestamp: Date.now(),
      status: 'pending',
      retries: 0,
      maxRetries: 3
    };

    // Add to in-memory queue
    this.queue.push(action);

    // Persist to IndexedDB
    await this.persistAction(action);

    // Sort by priority
    this.sortQueue();

    this.log(`Action queued: ${type}`, action.id);

    this.emit('action-queued', action);

    return action.id;
  }

  /**
   * Persist action to IndexedDB
   */
  persistAction(action) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.config.storeName], 'readwrite');
      const store = transaction.objectStore(this.config.storeName);

      const request = store.add(action);

      request.onerror = () => {
        this.log('Persist failed:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        resolve();
      };
    });
  }

  /**
   * Load queue from IndexedDB
   */
  async loadQueue() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.config.storeName], 'readonly');
      const store = transaction.objectStore(this.config.storeName);

      const index = store.index('status');
      const range = IDBKeyRange.only('pending');
      const request = index.getAll(range);

      request.onerror = () => {
        this.log('Load queue failed:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.queue = request.result || [];
        this.sortQueue();
        resolve();
      };
    });
  }

  /**
   * Sort queue by priority
   */
  sortQueue() {
    const priorityMap = { critical: 0, high: 1, medium: 2, low: 3 };

    this.queue.sort((a, b) => {
      const priorityDiff = priorityMap[a.priority] - priorityMap[b.priority];
      if (priorityDiff !== 0) return priorityDiff;

      // Within same priority, sort by timestamp (older first)
      return a.timestamp - b.timestamp;
    });
  }

  /**
   * Sync queued actions
   */
  async sync() {
    if (this.syncStatus.syncing || !this.isOnline || this.queue.length === 0) {
      return;
    }

    this.syncStatus.syncing = true;
    this.emit('sync-start', { queueSize: this.queue.length });

    let synced = 0;
    let failed = 0;

    try {
      // Process queue
      while (this.queue.length > 0 && this.isOnline) {
        const action = this.queue[0];

        try {
          // Get processor for action type
          const processor = this.syncProcessors.get(action.type);

          if (!processor) {
            this.log(`No processor for type: ${action.type}`);
            this.queue.shift();
            failed++;
            continue;
          }

          // Process action
          const result = await processor(action.data);

          if (result && result.success !== false) {
            // Remove from queue
            this.queue.shift();
            await this.removeFromStorage(action.id);

            synced++;
            this.log(`Synced: ${action.type}`, action.id);

          } else {
            // Retry
            action.retries++;

            if (action.retries >= action.maxRetries) {
              this.log(`Max retries reached: ${action.type}`, action.id);
              this.queue.shift();
              await this.updateInStorage(action.id, { status: 'failed', retries: action.retries });
              failed++;
            } else {
              // Back off and retry
              await new Promise(resolve => setTimeout(resolve, 1000 * action.retries));
              await this.updateInStorage(action.id, { retries: action.retries });
            }
          }

        } catch (error) {
          this.log('Sync error:', error);
          this.syncStatus.errorCount++;

          action.retries++;

          if (action.retries >= action.maxRetries) {
            this.queue.shift();
            await this.updateInStorage(action.id, { status: 'failed', retries: action.retries });
            failed++;
          } else {
            await this.updateInStorage(action.id, { retries: action.retries });
            break; // Stop on error, try again later
          }
        }
      }

      this.syncStatus.lastSync = Date.now();
      this.syncStatus.syncCount += synced;

      this.emit('sync-complete', {
        synced,
        failed,
        remaining: this.queue.length
      });

      this.log(`Sync complete: ${synced} synced, ${failed} failed, ${this.queue.length} remaining`);

    } finally {
      this.syncStatus.syncing = false;
    }
  }

  /**
   * Register sync processor
   */
  registerProcessor(type, processor) {
    this.syncProcessors.set(type, processor);
  }

  /**
   * Remove action from storage
   */
  removeFromStorage(actionId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.config.storeName], 'readwrite');
      const store = transaction.objectStore(this.config.storeName);

      const request = store.delete(actionId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Update action in storage
   */
  updateInStorage(actionId, updates) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.config.storeName], 'readwrite');
      const store = transaction.objectStore(this.config.storeName);

      const getRequest = store.get(actionId);

      getRequest.onerror = () => reject(getRequest.error);

      getRequest.onsuccess = () => {
        const action = getRequest.result;
        if (action) {
          Object.assign(action, updates);

          const putRequest = store.put(action);

          putRequest.onerror = () => reject(putRequest.error);
          putRequest.onsuccess = () => resolve();
        } else {
          resolve();
        }
      };
    });
  }

  /**
   * Get sync status
   */
  getStatus() {
    return {
      online: this.isOnline,
      syncing: this.syncStatus.syncing,
      lastSync: this.syncStatus.lastSync,
      queueSize: this.queue.length,
      syncCount: this.syncStatus.syncCount,
      errorCount: this.syncStatus.errorCount
    };
  }

  /**
   * Get queue
   */
  getQueue() {
    return [...this.queue];
  }

  /**
   * Clear queue
   */
  async clearQueue() {
    this.queue = [];

    const transaction = this.db.transaction([this.config.storeName], 'readwrite');
    const store = transaction.objectStore(this.config.storeName);

    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.log('Queue cleared');
        resolve();
      };
    });
  }

  /**
   * Register event handler
   */
  on(event, handler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event).push(handler);
  }

  /**
   * Emit event
   */
  emit(event, data) {
    if (this.handlers.has(event)) {
      this.handlers.get(event).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          this.log(`Error in ${event} handler:`, error);
        }
      });
    }
  }

  /**
   * Logging utility
   */
  log(...args) {
    if (this.config.enableLogging) {
      console.log('[Offline Manager]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = OfflineManager;
}
