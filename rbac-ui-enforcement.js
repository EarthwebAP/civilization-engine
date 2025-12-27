/**
 * LEDONOVA RBAC UI Enforcement — Phase 5 Integration
 *
 * Purpose: Enforce role-based access control in web interfaces
 * - Show/hide elements based on user role
 * - Enable/disable buttons based on permissions
 * - Protect sensitive operations
 * - Display permission indicators
 */

const RBACUIEnforcement = (() => {
  // ============================================================
  // STATE
  // ============================================================

  let currentUser = null;
  let rbacSystem = null;

  /**
   * Initialize RBAC UI enforcement
   */
  function initialize(user, rbac) {
    currentUser = user;
    rbacSystem = rbac;

    if (currentUser) {
      console.log(`[RBAC UI] Initialized for user: ${currentUser.userId} (${currentUser.role})`);
    }

    return {
      success: true,
      user: currentUser?.userId,
      role: currentUser?.role
    };
  }

  // ============================================================
  // ELEMENT VISIBILITY CONTROL
  // ============================================================

  /**
   * Show/hide elements based on required role
   */
  function enforceElementVisibility(elementId, requiredRole) {
    const element = document.getElementById(elementId);
    if (!element) {
      console.warn(`[RBAC UI] Element not found: ${elementId}`);
      return;
    }

    if (!currentUser) {
      element.style.display = 'none';
      return;
    }

    const roleHierarchy = { public: 0, user: 1, editor: 2, steward: 3, system: 4 };
    const userLevel = roleHierarchy[currentUser.role] || -1;
    const requiredLevel = roleHierarchy[requiredRole] || 0;

    if (userLevel >= requiredLevel) {
      element.style.display = '';
      element.removeAttribute('disabled');
    } else {
      element.style.display = 'none';
      if (element.tagName === 'BUTTON' || element.tagName === 'INPUT') {
        element.disabled = true;
      }
    }
  }

  /**
   * Show/hide multiple elements by role
   */
  function enforceMultipleElements(rules) {
    rules.forEach(rule => {
      enforceElementVisibility(rule.elementId, rule.requiredRole);
    });
  }

  /**
   * Show element only for specific roles
   */
  function showForRoles(elementId, allowedRoles = []) {
    const element = document.getElementById(elementId);
    if (!element || !currentUser) return;

    const isAllowed = allowedRoles.includes(currentUser.role);
    element.style.display = isAllowed ? '' : 'none';
  }

  // ============================================================
  // BUTTON STATE CONTROL
  // ============================================================

  /**
   * Enable/disable button based on permission
   */
  function enforceButtonPermission(buttonId, requiredPermission, fallbackText = null) {
    const button = document.getElementById(buttonId);
    if (!button) {
      console.warn(`[RBAC UI] Button not found: ${buttonId}`);
      return false;
    }

    if (!currentUser || !rbacSystem) {
      button.disabled = true;
      if (fallbackText) button.textContent = fallbackText;
      return false;
    }

    const hasPermission = rbacSystem.checkCapability(currentUser.role, requiredPermission);

    if (hasPermission) {
      button.disabled = false;
      button.style.opacity = '1';
      button.style.cursor = 'pointer';
      button.title = '';
    } else {
      button.disabled = true;
      button.style.opacity = '0.5';
      button.style.cursor = 'not-allowed';
      button.title = `Permission denied. Required: ${requiredPermission}`;
      if (fallbackText) button.textContent = fallbackText;
    }

    return hasPermission;
  }

  /**
   * Apply action with permission check
   */
  function executeWithPermissionCheck(buttonId, requiredPermission, callback) {
    const button = document.getElementById(buttonId);
    if (!button) return;

    if (!currentUser || !rbacSystem) {
      console.error('[RBAC UI] User or RBAC system not initialized');
      return false;
    }

    const hasPermission = rbacSystem.checkCapability(currentUser.role, requiredPermission);

    if (hasPermission) {
      callback();
      return true;
    } else {
      console.warn(`[RBAC UI] Permission denied: ${requiredPermission} for ${currentUser.role}`);
      const origText = button.textContent;
      button.textContent = 'Permission Denied';
      setTimeout(() => {
        button.textContent = origText;
      }, 2000);
      return false;
    }
  }

  // ============================================================
  // FORM INPUT CONTROL
  // ============================================================

  /**
   * Enable/disable form inputs based on role
   */
  function lockFormForRole(formId, requiredRole = 'steward') {
    const form = document.getElementById(formId);
    if (!form) {
      console.warn(`[RBAC UI] Form not found: ${formId}`);
      return;
    }

    if (!currentUser) {
      form.style.opacity = '0.5';
      form.style.pointerEvents = 'none';
      return;
    }

    const roleHierarchy = { public: 0, user: 1, editor: 2, steward: 3, system: 4 };
    const hasAccess = roleHierarchy[currentUser.role] >= roleHierarchy[requiredRole];

    if (!hasAccess) {
      form.style.opacity = '0.5';
      form.style.pointerEvents = 'none';

      // Disable all inputs
      const inputs = form.querySelectorAll('input, textarea, select, button');
      inputs.forEach(input => {
        if (input.type !== 'submit') input.disabled = true;
      });

      // Add overlay message
      const overlay = document.createElement('div');
      overlay.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        font-size: 12px;
        color: #8b949e;
        z-index: 10;
      `;
      overlay.textContent = `Requires ${requiredRole} role`;
      form.style.position = 'relative';
      form.appendChild(overlay);
    }
  }

  // ============================================================
  // PERMISSION INDICATOR
  // ============================================================

  /**
   * Display user role and permissions in UI
   */
  function displayPermissionIndicator(containerId) {
    const container = document.getElementById(containerId);
    if (!container || !currentUser) return;

    if (!rbacSystem) {
      container.textContent = 'Permission system unavailable';
      return;
    }

    const permissions = rbacSystem.getCapabilities(currentUser.role);
    const roleColors = {
      public: '#8b949e',
      user: '#58a6ff',
      editor: '#79c0ff',
      steward: '#58a6ff',
      system: '#ff7b72'
    };

    const html = `
      <div style="padding: 12px; background: var(--bg-light); border: 1px solid var(--border); border-radius: 6px;">
        <div style="margin-bottom: 10px;">
          <strong>User Role</strong>
          <div style="margin-top: 4px;">
            <span style="
              display: inline-block;
              padding: 4px 8px;
              background: ${roleColors[currentUser.role]};
              color: #000;
              border-radius: 3px;
              font-size: 11px;
              font-weight: 600;
              text-transform: uppercase;
            ">${currentUser.role}</span>
          </div>
        </div>

        <div>
          <strong>Allowed Actions</strong>
          <div style="margin-top: 6px; font-size: 12px; color: var(--text-secondary);">
            ${permissions && permissions.length > 0
              ? permissions.map(p => `
                  <div style="margin: 4px 0;">
                    <span style="color: #58a6ff;">✓</span> ${p}
                  </div>
                `).join('')
              : '<div style="color: var(--text-secondary);">No permissions</div>'
            }
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  // ============================================================
  // EDIT MODE CONTROL
  // ============================================================

  /**
   * Enable/disable edit mode based on role
   */
  function enforceEditMode(contentId, editButtonId, requiredRole = 'editor') {
    const content = document.getElementById(contentId);
    const button = document.getElementById(editButtonId);

    if (!content || !button) return;

    const roleHierarchy = { public: 0, user: 1, editor: 2, steward: 3, system: 4 };
    const canEdit = currentUser && roleHierarchy[currentUser.role] >= roleHierarchy[requiredRole];

    if (canEdit) {
      button.disabled = false;
      button.style.opacity = '1';
      button.title = 'Edit this content';
    } else {
      button.disabled = true;
      button.style.opacity = '0.5';
      button.title = `Requires ${requiredRole} role`;
      content.style.opacity = '0.8';
    }

    return canEdit;
  }

  // ============================================================
  // APPROVAL WORKFLOW CONTROL
  // ============================================================

  /**
   * Show approval controls only for stewards
   */
  function enforceApprovalControls(controlsContainerId) {
    const container = document.getElementById(controlsContainerId);
    if (!container) return;

    if (!currentUser || currentUser.role !== 'steward' && currentUser.role !== 'system') {
      container.style.display = 'none';
      return;
    }

    container.style.display = '';
  }

  /**
   * Require steward approval for operations
   */
  function requireStewardApproval(operation, metadata = {}) {
    if (!currentUser) {
      return { allowed: false, reason: 'Not authenticated' };
    }

    const requiresApproval = {
      'delete_glyph': true,
      'modify_governance': true,
      'change_role': true,
      'edit_other_user': true
    };

    if (requiresApproval[operation]) {
      if (currentUser.role === 'steward' || currentUser.role === 'system') {
        return { allowed: true, requiresApproval: false };
      } else {
        return {
          allowed: false,
          requiresApproval: true,
          message: `This operation requires steward approval`,
          metadata: metadata
        };
      }
    }

    return { allowed: true, requiresApproval: false };
  }

  // ============================================================
  // LOGGING & AUDIT
  // ============================================================

  /**
   * Log permission checks for audit trail
   */
  function logPermissionCheck(action, result) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      user: currentUser?.userId || 'anonymous',
      role: currentUser?.role || 'none',
      action: action,
      allowed: result,
      userAgent: navigator.userAgent
    };

    console.log('[RBAC Audit]', logEntry);

    // Could send to server for persistent audit log
    // fetch('/api/audit/log', { method: 'POST', body: JSON.stringify(logEntry) })
  }

  // ============================================================
  // PUBLIC API
  // ============================================================

  return {
    initialize,
    enforceElementVisibility,
    enforceMultipleElements,
    showForRoles,
    enforceButtonPermission,
    executeWithPermissionCheck,
    lockFormForRole,
    displayPermissionIndicator,
    enforceEditMode,
    enforceApprovalControls,
    requireStewardApproval,
    logPermissionCheck,

    // Helpers
    isEditor: () => currentUser && (currentUser.role === 'editor' || currentUser.role === 'steward' || currentUser.role === 'system'),
    isSteward: () => currentUser && (currentUser.role === 'steward' || currentUser.role === 'system'),
    isSystem: () => currentUser && currentUser.role === 'system',
    getUserRole: () => currentUser?.role || null,
    getUserId: () => currentUser?.userId || null,
    hasPermission: (permission) => rbacSystem && currentUser && rbacSystem.checkCapability(currentUser.role, permission)
  };
})();

// Export for use in browsers and Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { RBACUIEnforcement };
}

if (typeof window !== 'undefined') {
  window.RBACUIEnforcement = RBACUIEnforcement;
}
