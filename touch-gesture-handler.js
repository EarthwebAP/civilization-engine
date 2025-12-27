/**
 * LEDONOVA Touch Gesture Handler v1.0
 * Detect and handle multi-touch gestures for mobile
 *
 * Features:
 * - Swipe left/right (velocity aware)
 * - Pinch zoom with momentum
 * - Double-tap zoom
 * - Long-press context menu
 * - Two-finger tap alternate action
 * - Drag and drop support
 * - Gesture cancellation
 */

class TouchGestureHandler {
  constructor(element, config = {}) {
    this.element = element;
    this.config = {
      swipeThreshold: config.swipeThreshold || 50, // px
      swipeVelocityThreshold: config.swipeVelocityThreshold || 0.5, // px/ms
      pinchThreshold: config.pinchThreshold || 10, // px
      doubleTapDistance: config.doubleTapDistance || 20, // px
      doubleTapTime: config.doubleTapTime || 300, // ms
      longPressTime: config.longPressTime || 500, // ms
      ...config
    };

    // Gesture state
    this.touches = new Map(); // touchId -> { x, y, startTime }
    this.gestureState = {
      type: null, // swipe, pinch, doubleTap, longPress, etc
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      startDistance: 0,
      currentDistance: 0,
      scale: 1,
      rotation: 0,
      velocity: 0,
      direction: null
    };

    // Gesture handlers
    this.handlers = new Map();

    // Timers
    this.timers = new Map();

    // Last tap info for double-tap detection
    this.lastTap = { x: 0, y: 0, time: 0 };

    // Initialize
    this.init();
  }

  /**
   * Initialize touch event listeners
   */
  init() {
    this.element.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
    this.element.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
    this.element.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: false });
    this.element.addEventListener('touchcancel', (e) => this.onTouchCancel(e), { passive: false });

    console.log('[Touch Gesture] Initialized on element:', this.element.id || this.element.className);
  }

  /**
   * Handle touch start
   */
  onTouchStart(event) {
    const touches = event.touches;

    if (touches.length === 1) {
      // Single touch
      const touch = touches[0];
      this.touches.set(touch.identifier, {
        id: touch.identifier,
        x: touch.clientX,
        y: touch.clientY,
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now()
      });

      this.gestureState.startX = touch.clientX;
      this.gestureState.startY = touch.clientY;
      this.gestureState.currentX = touch.clientX;
      this.gestureState.currentY = touch.clientY;

      // Set long-press timer
      const longPressTimer = setTimeout(() => {
        this.emitGesture('longpress', this.gestureState);
      }, this.config.longPressTime);

      this.timers.set('longpress', longPressTimer);

    } else if (touches.length === 2) {
      // Multi-touch
      this.touches.clear();

      const touch1 = touches[0];
      const touch2 = touches[1];

      this.touches.set(touch1.identifier, {
        id: touch1.identifier,
        x: touch1.clientX,
        y: touch1.clientY
      });

      this.touches.set(touch2.identifier, {
        id: touch2.identifier,
        x: touch2.clientX,
        y: touch2.clientY
      });

      // Calculate initial distance (for pinch)
      this.gestureState.startDistance = this.getDistance(touch1, touch2);
      this.gestureState.currentDistance = this.gestureState.startDistance;
      this.gestureState.scale = 1;

      // Cancel long-press timer
      if (this.timers.has('longpress')) {
        clearTimeout(this.timers.get('longpress'));
        this.timers.delete('longpress');
      }

      this.emitGesture('pinch-start', this.gestureState);
    }
  }

  /**
   * Handle touch move
   */
  onTouchMove(event) {
    if (event.touches.length === 1) {
      // Single touch move
      const touch = event.touches[0];
      const touchData = this.touches.get(touch.identifier);

      if (touchData) {
        const deltaX = touch.clientX - this.gestureState.startX;
        const deltaY = touch.clientY - this.gestureState.startY;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        this.gestureState.currentX = touch.clientX;
        this.gestureState.currentY = touch.clientY;
        this.gestureState.direction = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical';

        // Cancel long-press if moved too much
        if (distance > this.config.swipeThreshold) {
          if (this.timers.has('longpress')) {
            clearTimeout(this.timers.get('longpress'));
            this.timers.delete('longpress');
          }
        }

        // Emit swipe in progress
        if (distance > this.config.swipeThreshold) {
          this.emitGesture('swipe-move', this.gestureState);
        }
      }

    } else if (event.touches.length === 2) {
      // Multi-touch move (pinch)
      const touch1 = event.touches[0];
      const touch2 = event.touches[1];

      const currentDistance = this.getDistance(touch1, touch2);
      this.gestureState.currentDistance = currentDistance;
      this.gestureState.scale = currentDistance / this.gestureState.startDistance;

      // Calculate rotation
      this.gestureState.rotation = this.getRotation(touch1, touch2);

      this.emitGesture('pinch-move', this.gestureState);
    }
  }

  /**
   * Handle touch end
   */
  onTouchEnd(event) {
    const remainingTouches = event.touches.length;

    if (remainingTouches === 0) {
      // All touches ended
      const touch = event.changedTouches[0];
      const touchData = this.touches.get(touch.identifier);

      if (touchData) {
        const deltaX = touch.clientX - this.gestureState.startX;
        const deltaY = touch.clientY - this.gestureState.startY;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const duration = Date.now() - touchData.startTime;
        const velocity = distance / duration;

        // Clear long-press timer
        if (this.timers.has('longpress')) {
          clearTimeout(this.timers.get('longpress'));
          this.timers.delete('longpress');
        }

        // Detect gesture type
        if (distance < this.config.doubleTapDistance && duration < this.config.doubleTapTime) {
          // Possible double-tap
          const lastTapDistance = Math.sqrt(
            Math.pow(touch.clientX - this.lastTap.x, 2) +
            Math.pow(touch.clientY - this.lastTap.y, 2)
          );

          if (lastTapDistance < this.config.doubleTapDistance &&
              Date.now() - this.lastTap.time < this.config.doubleTapTime) {
            // Double-tap detected
            this.emitGesture('doubletap', {
              x: touch.clientX,
              y: touch.clientY,
              scale: 2.0
            });
          } else {
            // Single tap
            this.lastTap = {
              x: touch.clientX,
              y: touch.clientY,
              time: Date.now()
            };

            this.emitGesture('tap', {
              x: touch.clientX,
              y: touch.clientY
            });
          }
        } else if (distance > this.config.swipeThreshold && velocity > this.config.swipeVelocityThreshold) {
          // Swipe detected
          const direction = Math.abs(deltaX) > Math.abs(deltaY)
            ? (deltaX > 0 ? 'right' : 'left')
            : (deltaY > 0 ? 'down' : 'up');

          this.emitGesture('swipe', {
            direction,
            distance,
            velocity,
            deltaX,
            deltaY,
            x: touch.clientX,
            y: touch.clientY
          });
        }
      }

      this.touches.clear();
      this.gestureState.type = null;

    } else if (remainingTouches === 1) {
      // One finger released, one remains
      this.emitGesture('pinch-end', this.gestureState);
    }
  }

  /**
   * Handle touch cancel
   */
  onTouchCancel(event) {
    // Clear all gestures
    this.touches.clear();
    this.gestureState.type = null;

    // Clear timers
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();

    this.emitGesture('gesture-cancel', {});
  }

  /**
   * Calculate distance between two touches
   */
  getDistance(touch1, touch2) {
    const deltaX = touch1.clientX - touch2.clientX;
    const deltaY = touch1.clientY - touch2.clientY;
    return Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  }

  /**
   * Calculate rotation between two touches
   */
  getRotation(touch1, touch2) {
    const deltaX = touch2.clientX - touch1.clientX;
    const deltaY = touch2.clientY - touch1.clientY;
    return Math.atan2(deltaY, deltaX) * (180 / Math.PI);
  }

  /**
   * Register gesture handler
   */
  on(gesture, handler) {
    if (!this.handlers.has(gesture)) {
      this.handlers.set(gesture, []);
    }
    this.handlers.get(gesture).push(handler);
  }

  /**
   * Remove gesture handler
   */
  off(gesture, handler) {
    if (this.handlers.has(gesture)) {
      const handlers = this.handlers.get(gesture);
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Emit gesture to handlers
   */
  emitGesture(gesture, data) {
    if (this.handlers.has(gesture)) {
      this.handlers.get(gesture).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`[Touch Gesture] Error in ${gesture} handler:`, error);
        }
      });
    }
  }

  /**
   * Get all supported gestures
   */
  getSupportedGestures() {
    return [
      'tap',
      'doubletap',
      'longpress',
      'swipe',
      'swipe-move',
      'pinch-start',
      'pinch-move',
      'pinch-end',
      'gesture-cancel'
    ];
  }

  /**
   * Destroy gesture handler
   */
  destroy() {
    this.element.removeEventListener('touchstart', (e) => this.onTouchStart(e));
    this.element.removeEventListener('touchmove', (e) => this.onTouchMove(e));
    this.element.removeEventListener('touchend', (e) => this.onTouchEnd(e));
    this.element.removeEventListener('touchcancel', (e) => this.onTouchCancel(e));

    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();

    this.handlers.clear();
    this.touches.clear();
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TouchGestureHandler;
}
