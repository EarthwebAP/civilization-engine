/**
 * LEDONOVA Governance UI Integration Module — Phase 5
 * Binds governance systems to web interfaces
 *
 * Responsibilities:
 * - Permission-based UI state management
 * - Governance status displays
 * - Approval workflow modals
 * - Change log visualization
 * - Conflict indicators
 * - Steward dashboards
 */

const GOVERNANCE_UI = (() => {
  // UI state cache
  const state = {
    currentUser: null,
    currentGlyph: null,
    permissions: {},
    workflows: [],
    pendingApprovals: [],
    conflicts: [],
    accessLogs: []
  };

  // DOM element IDs
  const ELEMENTS = {
    permissionIndicator: 'glyph-permissions',
    governanceStatus: 'glyph-governance-status',
    changeLog: 'glyph-change-log',
    approvalButton: 'glyph-request-approval',
    approvalModal: 'approval-modal',
    conflictAlert: 'glyph-conflict-alert',
    stewardDashboard: 'steward-dashboard',
    accessControl: 'glyph-access-control',
    integrityScore: 'glyph-integrity-score'
  };

  /**
   * Initialize governance UI with current user and glyph
   */
  function init(user, glyph, rbacSystem, governanceEngine, conflictResolution) {
    state.currentUser = user;
    state.currentGlyph = glyph;

    // Check permissions
    state.permissions = {
      canRead: RBAC_SYSTEM.checkAccess(user, glyph, 'read').allowed,
      canInteract: RBAC_SYSTEM.checkAccess(user, glyph, 'interact').allowed,
      canEdit: RBAC_SYSTEM.checkAccess(user, glyph, 'edit').allowed,
      canApprove: RBAC_SYSTEM.checkAccess(user, glyph, 'approve').allowed,
      canDelete: RBAC_SYSTEM.checkAccess(user, glyph, 'delete').allowed
    };

    // Load conflicts
    state.conflicts = conflictResolution.getAllConflicts(glyph);

    // Update UI
    updatePermissionIndicator();
    updateGovernanceStatus();
    updateChangeLog();
    updateConflictAlert();
    updateAccessControl();
    updateIntegrityScore();

    console.log(`[Governance UI] Initialized for ${user.userId} on ${glyph.id}`);

    return {
      success: true,
      user: user.userId,
      role: user.role,
      glyph: glyph.id,
      permissions: state.permissions
    };
  }

  /**
   * Update permission indicator UI
   */
  function updatePermissionIndicator() {
    const element = document.getElementById(ELEMENTS.permissionIndicator);
    if (!element) return;

    const perms = state.permissions;
    const allowedActions = [];

    if (perms.canRead) allowedActions.push('Read');
    if (perms.canInteract) allowedActions.push('Interact');
    if (perms.canEdit) allowedActions.push('Edit');
    if (perms.canApprove) allowedActions.push('Approve');

    const html = `
      <div class="permission-indicator">
        <span class="badge badge-primary">${state.currentUser.role.toUpperCase()}</span>
        <span class="actions">${allowedActions.join(', ') || 'View Only'}</span>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Update governance status display
   */
  function updateGovernanceStatus() {
    const element = document.getElementById(ELEMENTS.governanceStatus);
    if (!element) return;

    const glyph = state.currentGlyph;
    const changeCount = glyph.governance.changeLog.length;
    const approvedCount = glyph.governance.changeLog.filter(c => c.approved).length;
    const pendingCount = changeCount - approvedCount;

    const html = `
      <div class="governance-status">
        <h4>Governance Status</h4>
        <div class="status-grid">
          <div class="status-item">
            <label>Integrity Score</label>
            <div class="score-bar">
              <div class="score-fill" style="width: ${glyph.governance.integrityScore}%"></div>
            </div>
            <span>${glyph.governance.integrityScore}/100</span>
          </div>
          <div class="status-item">
            <label>Changes</label>
            <span>${changeCount} total</span>
            <span>${approvedCount} approved</span>
            ${pendingCount > 0 ? `<span class="warning">${pendingCount} pending</span>` : ''}
          </div>
          <div class="status-item">
            <label>Last Modified</label>
            <span>${glyph.governance.lastModified ? new Date(glyph.governance.lastModified).toLocaleDateString() : 'Never'}</span>
          </div>
        </div>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Update change log display
   */
  function updateChangeLog() {
    const element = document.getElementById(ELEMENTS.changeLog);
    if (!element) return;

    const glyph = state.currentGlyph;
    const changeLog = glyph.governance.changeLog.slice(-10); // Last 10 changes

    const rows = changeLog.map((change, idx) => `
      <tr class="change-row ${!change.approved ? 'pending' : ''}">
        <td class="timestamp">${new Date(change.timestamp).toLocaleString()}</td>
        <td class="action">${change.action}</td>
        <td class="actor">${change.actor}</td>
        <td class="details">${change.details}</td>
        <td class="status">
          ${change.approved
            ? `<span class="badge badge-success">✓ Approved</span>`
            : `<span class="badge badge-warning">◌ Pending</span>`}
        </td>
      </tr>
    `).join('');

    const html = `
      <div class="change-log">
        <h4>Change Log (Last 10)</h4>
        <table class="log-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Action</th>
              <th>Actor</th>
              <th>Details</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="5">No changes yet</td></tr>'}
          </tbody>
        </table>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Update conflict alert display
   */
  function updateConflictAlert() {
    const element = document.getElementById(ELEMENTS.conflictAlert);
    if (!element) return;

    if (state.conflicts.length === 0) {
      element.innerHTML = '<div class="alert alert-success">✓ No conflicts detected</div>';
      return;
    }

    const alerts = state.conflicts.map(conflict => `
      <div class="alert alert-${conflict.severity === 'high' ? 'danger' : 'warning'}">
        <strong>${conflict.type}</strong> (${conflict.severity})
        <p>${conflict.description || 'Conflict detected in change history'}</p>
        <button onclick="GOVERNANCE_UI.resolveConflict('${conflict.type}')" class="btn btn-sm">Resolve</button>
      </div>
    `).join('');

    element.innerHTML = `<div class="conflict-alerts">${alerts}</div>`;
  }

  /**
   * Update access control display
   */
  function updateAccessControl() {
    const element = document.getElementById(ELEMENTS.accessControl);
    if (!element) return;

    const glyph = state.currentGlyph;
    const access = glyph.governance.accessControl;

    const html = `
      <div class="access-control">
        <h4>Access Control</h4>
        <div class="access-list">
          <div class="access-item">
            <label>Public</label>
            <input type="checkbox" ${access.public ? 'checked' : ''}
              onchange="GOVERNANCE_UI.updatePublicAccess(this.checked)"
              ${!state.permissions.canApprove ? 'disabled' : ''}>
          </div>
          <div class="access-item">
            <label>Viewers</label>
            <span class="count">${Array.isArray(access.viewers) ? access.viewers.length : 'All'}</span>
            ${state.permissions.canApprove ? `
              <button onclick="GOVERNANCE_UI.manageViewers()" class="btn btn-sm">Manage</button>
            ` : ''}
          </div>
          <div class="access-item">
            <label>Editors</label>
            <span class="count">${Array.isArray(access.editors) ? access.editors.length : '0'}</span>
            ${state.permissions.canApprove ? `
              <button onclick="GOVERNANCE_UI.manageEditors()" class="btn btn-sm">Manage</button>
            ` : ''}
          </div>
          <div class="access-item">
            <label>Stewards</label>
            <span class="count">${Array.isArray(access.stewards) ? access.stewards.length : '0'}</span>
            ${state.permissions.canApprove ? `
              <button onclick="GOVERNANCE_UI.manageStewards()" class="btn btn-sm">Manage</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Update integrity score display
   */
  function updateIntegrityScore() {
    const element = document.getElementById(ELEMENTS.integrityScore);
    if (!element) return;

    const score = state.currentGlyph.governance.integrityScore;
    const status = score >= 80 ? 'excellent' : score >= 60 ? 'good' : score >= 40 ? 'fair' : 'poor';

    const html = `
      <div class="integrity-score ${status}">
        <div class="score-display">
          <h3>${score}/100</h3>
          <p class="status">${status.toUpperCase()}</p>
        </div>
        <div class="score-metrics">
          <div class="metric">
            <label>Change Acceptance</label>
            <div class="bar"><div class="fill" style="width: ${score}%"></div></div>
          </div>
          <div class="metric">
            <label>Audit Compliance</label>
            <div class="bar"><div class="fill" style="width: ${Math.min(100, score * 1.1)}%"></div></div>
          </div>
          <div class="metric">
            <label>Lineage Integrity</label>
            <div class="bar"><div class="fill" style="width: 100%"></div></div>
          </div>
        </div>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Request approval for a change
   */
  function requestApproval(changeDetails, priority = 'medium') {
    if (!state.permissions.canEdit) {
      return {
        success: false,
        error: 'Permission denied: cannot request approval'
      };
    }

    // Create approval workflow
    const change = GOVERNANCE_ENGINE.createChangeRecord(
      state.currentGlyph.id,
      'edited',
      state.currentUser.userId,
      changeDetails,
      {}
    );

    const workflow = STEWARD_WORKFLOWS.createWorkflow(
      state.currentGlyph.id,
      change,
      priority
    );

    state.pendingApprovals.push(workflow);

    // Show approval modal
    showApprovalModal(workflow, change);

    return {
      success: true,
      workflow: workflow.id,
      message: `Approval requested (${priority} priority)`
    };
  }

  /**
   * Show approval modal
   */
  function showApprovalModal(workflow, change) {
    const modal = document.getElementById(ELEMENTS.approvalModal);
    if (!modal) return;

    const html = `
      <div class="modal-overlay active">
        <div class="modal-content">
          <h3>Request Approval</h3>
          <div class="modal-body">
            <div class="change-summary">
              <h4>Change Details</h4>
              <p><strong>Type:</strong> ${change.action}</p>
              <p><strong>Details:</strong> ${change.details}</p>
              <p><strong>Priority:</strong> <span class="badge">${workflow.priority}</span></p>
            </div>
            <div class="approval-process">
              <h4>Approval Process</h4>
              <ol>
                <li>Steward receives notification</li>
                <li>Steward reviews your changes</li>
                <li>Steward approves or requests modifications</li>
                <li>You are notified of decision</li>
              </ol>
            </div>
          </div>
          <div class="modal-footer">
            <button onclick="GOVERNANCE_UI.submitApprovalRequest('${workflow.id}')" class="btn btn-primary">
              Submit for Review
            </button>
            <button onclick="GOVERNANCE_UI.closeApprovalModal()" class="btn btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;

    modal.innerHTML = html;
    modal.style.display = 'block';
  }

  /**
   * Close approval modal
   */
  function closeApprovalModal() {
    const modal = document.getElementById(ELEMENTS.approvalModal);
    if (modal) {
      modal.style.display = 'none';
      modal.innerHTML = '';
    }
  }

  /**
   * Submit approval request
   */
  function submitApprovalRequest(workflowId) {
    const workflow = state.pendingApprovals.find(w => w.id === workflowId);
    if (!workflow) {
      console.error('Workflow not found');
      return;
    }

    // Assign stewards
    const assignedWorkflow = STEWARD_WORKFLOWS.assignReviewers(
      workflow,
      [{ userId: 'steward-001', metadata: { name: 'Steward Team' } }],
      'Auto-assigned for review'
    );

    // Show success message
    showNotification('Approval request submitted', 'success');
    closeApprovalModal();

    return {
      success: true,
      workflowId: assignedWorkflow.id,
      message: 'Your changes have been submitted for steward review'
    };
  }

  /**
   * Show notification toast
   */
  function showNotification(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        document.body.removeChild(toast);
      }, 300);
    }, 3000);
  }

  /**
   * Update public access flag
   */
  function updatePublicAccess(isPublic) {
    if (!state.permissions.canApprove) {
      showNotification('Permission denied', 'error');
      return;
    }

    state.currentGlyph.governance.accessControl.public = isPublic;
    showNotification(`Glyph is now ${isPublic ? 'public' : 'private'}`, 'success');
  }

  /**
   * Manage viewers
   */
  function manageViewers() {
    const userList = prompt('Enter viewer IDs (comma-separated):');
    if (!userList) return;

    state.currentGlyph.governance.accessControl.viewers = userList.split(',').map(u => u.trim());
    updateAccessControl();
    showNotification('Viewers updated', 'success');
  }

  /**
   * Manage editors
   */
  function manageEditors() {
    const userList = prompt('Enter editor IDs (comma-separated):');
    if (!userList) return;

    state.currentGlyph.governance.accessControl.editors = userList.split(',').map(u => u.trim());
    updateAccessControl();
    showNotification('Editors updated', 'success');
  }

  /**
   * Manage stewards
   */
  function manageStewards() {
    const userList = prompt('Enter steward IDs (comma-separated):');
    if (!userList) return;

    state.currentGlyph.governance.accessControl.stewards = userList.split(',').map(u => u.trim());
    updateAccessControl();
    showNotification('Stewards updated', 'success');
  }

  /**
   * Resolve conflict
   */
  function resolveConflict(conflictType) {
    showNotification(`Resolving conflict: ${conflictType}...`, 'info');
    // Conflict resolution would be handled here
  }

  /**
   * Get governance dashboard data
   */
  function getDashboardData() {
    return {
      user: state.currentUser,
      glyph: state.currentGlyph.id,
      permissions: state.permissions,
      changeCount: state.currentGlyph.governance.changeLog.length,
      pendingApprovals: state.pendingApprovals.length,
      conflicts: state.conflicts.length,
      integrityScore: state.currentGlyph.governance.integrityScore
    };
  }

  /**
   * Refresh all UI elements
   */
  function refresh() {
    updatePermissionIndicator();
    updateGovernanceStatus();
    updateChangeLog();
    updateConflictAlert();
    updateAccessControl();
    updateIntegrityScore();
  }

  /**
   * Enable/disable edit controls based on permissions
   */
  function updateEditControls() {
    const editButtons = document.querySelectorAll('[data-requires-edit]');
    editButtons.forEach(btn => {
      btn.disabled = !state.permissions.canEdit;
      btn.title = state.permissions.canEdit
        ? 'You can edit this glyph'
        : 'You need editor role to edit';
    });

    const approveButtons = document.querySelectorAll('[data-requires-approve]');
    approveButtons.forEach(btn => {
      btn.disabled = !state.permissions.canApprove;
      btn.title = state.permissions.canApprove
        ? 'You can approve changes'
        : 'You need steward role to approve';
    });
  }

  return {
    init,
    updatePermissionIndicator,
    updateGovernanceStatus,
    updateChangeLog,
    updateConflictAlert,
    updateAccessControl,
    updateIntegrityScore,
    requestApproval,
    showApprovalModal,
    closeApprovalModal,
    submitApprovalRequest,
    showNotification,
    updatePublicAccess,
    manageViewers,
    manageEditors,
    manageStewards,
    resolveConflict,
    getDashboardData,
    refresh,
    updateEditControls,
    getState: () => state
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GOVERNANCE_UI };
}

if (typeof window !== 'undefined') {
  window.GOVERNANCE_UI = GOVERNANCE_UI;
}
