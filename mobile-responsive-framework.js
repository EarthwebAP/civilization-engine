/**
 * LEDONOVA Mobile Responsive Framework v1.0
 * Responsive grid system, breakpoints, and layout management
 *
 * Features:
 * - Mobile-first responsive design
 * - 5 breakpoints: xs(320), sm(480), md(768), lg(1024), xl(1280+)
 * - Flexible grid system
 * - Viewport height calculation
 * - Dynamic font sizing
 * - Touch-friendly spacing
 */

class MobileResponsiveFramework {
  constructor(config = {}) {
    this.config = {
      baseFontSize: config.baseFontSize || 16,
      containerMaxWidth: config.containerMaxWidth || 1280,
      gutter: config.gutter || 16,
      ...config
    };

    // Breakpoint definitions (mobile-first)
    this.breakpoints = {
      xs: { min: 0, max: 479, name: 'extra-small', cols: 1, label: 'Phone' },
      sm: { min: 480, max: 767, name: 'small', cols: 1, label: 'Large Phone' },
      md: { min: 768, max: 1023, name: 'medium', cols: 2, label: 'Tablet' },
      lg: { min: 1024, max: 1279, name: 'large', cols: 3, label: 'Desktop' },
      xl: { min: 1280, max: Infinity, name: 'extra-large', cols: 4, label: 'Large Desktop' }
    };

    // Current breakpoint
    this.currentBreakpoint = this.detectBreakpoint();

    // Responsive listeners
    this.listeners = new Map();

    // Initialize
    this.init();
  }

  /**
   * Initialize responsive framework
   */
  init() {
    // Listen for window resize
    window.addEventListener('resize', () => this.onWindowResize());

    // Listen for orientation change
    window.addEventListener('orientationchange', () => this.onOrientationChange());

    // Set initial meta viewport
    this.setMetaViewport();

    // Apply initial styles
    this.applyResponsiveStyles();

    console.log(`[Mobile Framework] Initialized at breakpoint: ${this.currentBreakpoint}`);
  }

  /**
   * Set meta viewport for mobile
   */
  setMetaViewport() {
    let viewport = document.querySelector('meta[name="viewport"]');

    if (!viewport) {
      viewport = document.createElement('meta');
      viewport.name = 'viewport';
      document.head.appendChild(viewport);
    }

    viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes';
  }

  /**
   * Detect current breakpoint based on window width
   */
  detectBreakpoint() {
    const width = window.innerWidth;

    for (const [key, bp] of Object.entries(this.breakpoints)) {
      if (width >= bp.min && width <= bp.max) {
        return key;
      }
    }

    return 'xl'; // Default fallback
  }

  /**
   * Handle window resize
   */
  onWindowResize() {
    const newBreakpoint = this.detectBreakpoint();

    if (newBreakpoint !== this.currentBreakpoint) {
      const oldBreakpoint = this.currentBreakpoint;
      this.currentBreakpoint = newBreakpoint;

      console.log(`[Mobile Framework] Breakpoint changed: ${oldBreakpoint} → ${newBreakpoint}`);

      // Notify listeners
      this.emit('breakpoint-changed', {
        oldBreakpoint,
        newBreakpoint,
        width: window.innerWidth,
        height: window.innerHeight
      });

      // Reapply styles
      this.applyResponsiveStyles();
    }
  }

  /**
   * Handle orientation change
   */
  onOrientationChange() {
    const orientation = window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';

    console.log(`[Mobile Framework] Orientation: ${orientation}`);

    this.emit('orientation-changed', {
      orientation,
      width: window.innerWidth,
      height: window.innerHeight
    });

    // Reapply styles after brief delay for orientation to complete
    setTimeout(() => {
      this.onWindowResize();
      this.applyResponsiveStyles();
    }, 100);
  }

  /**
   * Apply responsive styles and classes
   */
  applyResponsiveStyles() {
    const root = document.documentElement;

    // Set CSS variables for current breakpoint
    const bp = this.breakpoints[this.currentBreakpoint];

    root.style.setProperty('--breakpoint', this.currentBreakpoint);
    root.style.setProperty('--grid-cols', bp.cols);
    root.style.setProperty('--gutter', `${this.config.gutter}px`);
    root.style.setProperty('--viewport-width', `${window.innerWidth}px`);
    root.style.setProperty('--viewport-height', `${window.innerHeight}px`);
    root.style.setProperty('--safe-area-inset-top', `env(safe-area-inset-top)`);
    root.style.setProperty('--safe-area-inset-bottom', `env(safe-area-inset-bottom)`);
    root.style.setProperty('--safe-area-inset-left', `env(safe-area-inset-left)`);
    root.style.setProperty('--safe-area-inset-right', `env(safe-area-inset-right)`);

    // Update body class
    document.body.className = document.body.className
      .replace(/bp-\w+/g, '') // Remove old breakpoint class
      .trim();
    document.body.classList.add(`bp-${this.currentBreakpoint}`);

    // Update orientation class
    const orientation = window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
    document.body.className = document.body.className
      .replace(/(portrait|landscape)/g, '') // Remove old orientation class
      .trim();
    document.body.classList.add(orientation);
  }

  /**
   * Get current breakpoint info
   */
  getCurrentBreakpoint() {
    return {
      key: this.currentBreakpoint,
      ...this.breakpoints[this.currentBreakpoint],
      width: window.innerWidth,
      height: window.innerHeight
    };
  }

  /**
   * Check if specific breakpoint is active
   */
  isBreakpoint(name) {
    return this.currentBreakpoint === name;
  }

  /**
   * Check if current breakpoint is at least the specified size
   */
  isAtLeast(name) {
    const breakpointKeys = Object.keys(this.breakpoints);
    const currentIndex = breakpointKeys.indexOf(this.currentBreakpoint);
    const targetIndex = breakpointKeys.indexOf(name);
    return currentIndex >= targetIndex;
  }

  /**
   * Check if current breakpoint is mobile
   */
  isMobile() {
    return this.isBreakpoint('xs') || this.isBreakpoint('sm');
  }

  /**
   * Check if current breakpoint is tablet
   */
  isTablet() {
    return this.isBreakpoint('md');
  }

  /**
   * Check if current breakpoint is desktop
   */
  isDesktop() {
    return this.isBreakpoint('lg') || this.isBreakpoint('xl');
  }

  /**
   * Get grid column width
   */
  getColumnWidth(columns = 1) {
    const bp = this.breakpoints[this.currentBreakpoint];
    const totalCols = bp.cols;
    const containerWidth = Math.min(window.innerWidth - (2 * this.config.gutter), this.config.containerMaxWidth);
    const gutterSpace = (totalCols - 1) * this.config.gutter;
    const availableWidth = containerWidth - gutterSpace;

    return (availableWidth / totalCols) * columns;
  }

  /**
   * Get responsive font size
   */
  getResponsiveFontSize(baseSize) {
    // Responsive scale based on viewport width
    const minWidth = 320;
    const maxWidth = 1280;
    const minSize = baseSize * 0.75;
    const maxSize = baseSize * 1.25;

    const width = Math.min(Math.max(window.innerWidth, minWidth), maxWidth);
    const scale = (width - minWidth) / (maxWidth - minWidth);

    return minSize + (maxSize - minSize) * scale;
  }

  /**
   * Get touch-friendly spacing
   */
  getTouchSpacing() {
    if (this.isMobile()) {
      return { min: 8, target: 12, large: 16 };
    } else if (this.isTablet()) {
      return { min: 10, target: 16, large: 20 };
    } else {
      return { min: 12, target: 20, large: 24 };
    }
  }

  /**
   * Get minimum touch target size
   */
  getMinTouchTargetSize() {
    // 44px is iOS standard, 48px is Android standard
    return this.isMobile() ? 44 : 48;
  }

  /**
   * Calculate safe area padding (notch/home indicator)
   */
  getSafeAreaPadding() {
    const top = this.getCSSVariableValue('--safe-area-inset-top', '0px');
    const bottom = this.getCSSVariableValue('--safe-area-inset-bottom', '0px');
    const left = this.getCSSVariableValue('--safe-area-inset-left', '0px');
    const right = this.getCSSVariableValue('--safe-area-inset-right', '0px');

    return { top, bottom, left, right };
  }

  /**
   * Get CSS variable value
   */
  getCSSVariableValue(varName, defaultValue = '0px') {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(varName)
      .trim();

    return value || defaultValue;
  }

  /**
   * Apply responsive class to element
   */
  applyResponsiveClass(element, classMap) {
    // classMap: { xs: 'class-xs', sm: 'class-sm', md: 'class-md', ... }

    // Remove all responsive classes
    Object.values(classMap).forEach(cls => {
      if (cls) element.classList.remove(cls);
    });

    // Add current breakpoint class
    const currentClass = classMap[this.currentBreakpoint];
    if (currentClass) {
      element.classList.add(currentClass);
    }
  }

  /**
   * Create responsive grid layout
   */
  createResponsiveGrid(container, items, options = {}) {
    const {
      cols = { xs: 1, sm: 1, md: 2, lg: 3, xl: 4 },
      gap = this.config.gutter,
      autoHeight = true
    } = options;

    container.style.display = 'grid';
    container.style.gap = `${gap}px`;

    // Set initial grid
    this.updateGridCols(container, cols);

    // Update on breakpoint change
    this.on('breakpoint-changed', () => {
      this.updateGridCols(container, cols);
    });

    return container;
  }

  /**
   * Update grid columns for current breakpoint
   */
  updateGridCols(container, colsMap) {
    const cols = colsMap[this.currentBreakpoint];
    container.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  }

  /**
   * Create flex layout for mobile
   */
  createFlexLayout(container, direction = 'column', options = {}) {
    const {
      gap = this.config.gutter,
      wrap = true,
      alignItems = 'stretch'
    } = options;

    container.style.display = 'flex';
    container.style.flexDirection = direction;
    container.style.gap = `${gap}px`;
    container.style.flexWrap = wrap ? 'wrap' : 'nowrap';
    container.style.alignItems = alignItems;

    return container;
  }

  /**
   * Enable responsive image loading
   */
  setupResponsiveImages(imgElement) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const src = entry.target.dataset.src;
          if (src && !entry.target.src) {
            entry.target.src = src;
            observer.unobserve(entry.target);
          }
        }
      });
    });

    observer.observe(imgElement);
  }

  /**
   * Get container max width for current breakpoint
   */
  getContainerMaxWidth() {
    const widths = {
      xs: '100%',
      sm: '100%',
      md: '728px',
      lg: '960px',
      xl: '1200px'
    };

    return widths[this.currentBreakpoint];
  }

  /**
   * Listen for responsive events
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  /**
   * Remove event listener
   */
  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  /**
   * Emit event to listeners
   */
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`[Mobile Framework] Error in ${event} listener:`, error);
        }
      });
    }
  }

  /**
   * Get all breakpoints info
   */
  getAllBreakpoints() {
    return Object.entries(this.breakpoints).map(([key, bp]) => ({
      key,
      ...bp
    }));
  }

  /**
   * Log current state
   */
  debug() {
    const current = this.getCurrentBreakpoint();
    console.log('[Mobile Framework] Current State:', {
      breakpoint: current.key,
      name: current.name,
      width: current.width,
      height: current.height,
      orientation: window.innerHeight > window.innerWidth ? 'portrait' : 'landscape',
      isMobile: this.isMobile(),
      isTablet: this.isTablet(),
      isDesktop: this.isDesktop(),
      minTouchTarget: this.getMinTouchTargetSize(),
      containerMaxWidth: this.getContainerMaxWidth()
    });
  }
}

// Initialize globally if in browser
if (typeof window !== 'undefined') {
  window.MobileResponsiveFramework = MobileResponsiveFramework;

  // Auto-initialize on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.responsiveFramework = new MobileResponsiveFramework();
    });
  } else {
    window.responsiveFramework = new MobileResponsiveFramework();
  }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MobileResponsiveFramework;
}
