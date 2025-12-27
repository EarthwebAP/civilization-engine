# Governance UI Integration Guide

**Module**: glyph-governance-ui.js
**Stylesheet**: glyph-governance-ui.css
**Purpose**: Bind governance systems to web interfaces

---

## Quick Start

### 1. Include in HTML

```html
<!-- In <head> -->
<link rel="stylesheet" href="glyph-governance-ui.css">

<!-- In <body>, after other scripts -->
<script src="governance-engine.js"></script>
<script src="rbac-system.js"></script>
<script src="steward-workflows.js"></script>
<script src="conflict-resolution.js"></script>
<script src="glyph-governance-ui.js"></script>
```

### 2. Initialize on Glyph Load

```javascript
// When a glyph is loaded in your UI
const user = RBAC_SYSTEM.createUser('user-123', 'editor');
const glyph = glyphData; // From Phase 3 dataset

GOVERNANCE_UI.init(user, glyph, RBAC_SYSTEM, GOVERNANCE_ENGINE, CONFLICT_RESOLUTION);
```

### 3. Add Required HTML Elements

```html
<!-- Permission Indicator (top of glyph view) -->
<div id="glyph-permissions"></div>

<!-- Governance Status Panel -->
<div id="glyph-governance-status"></div>

<!-- Change Log Display -->
<div id="glyph-change-log"></div>

<!-- Conflict Alert Zone -->
<div id="glyph-conflict-alert"></div>

<!-- Access Control Management -->
<div id="glyph-access-control"></div>

<!-- Integrity Score Display -->
<div id="glyph-integrity-score"></div>

<!-- Approval Modal -->
<div id="approval-modal"></div>

<!-- Steward Dashboard (for stewards only) -->
<div id="steward-dashboard"></div>
```

---

## UI Components

### 1. Permission Indicator

Shows user's role and available actions.

**HTML**:
```html
<div id="glyph-permissions"></div>
```

**Auto-updated by**: `GOVERNANCE_UI.updatePermissionIndicator()`

**Display**:
- Role badge (PUBLIC, USER, EDITOR, STEWARD)
- List of allowed actions (Read, Interact, Edit, Approve)

---

### 2. Governance Status

Displays change tracking and approval metrics.

**HTML**:
```html
<div id="glyph-governance-status"></div>
```

**Shows**:
- Integrity score with visual bar
- Total changes / approved / pending counts
- Last modification date

---

### 3. Change Log

Interactive table of last 10 changes.

**HTML**:
```html
<div id="glyph-change-log"></div>
```

**Columns**:
- Timestamp (formatted date/time)
- Action (edited, quest_completed, etc.)
- Actor (who made the change)
- Details (what was changed)
- Status (✓ Approved / ◌ Pending)

---

### 4. Conflict Alerts

Shows detected conflicts with resolution options.

**HTML**:
```html
<div id="glyph-conflict-alert"></div>
```

**Types**:
- concurrent-edit (danger - high severity)
- field-reversal (warning - medium severity)
- unapproved-change (warning - medium severity)

**Actions**:
- Each conflict has a "Resolve" button

---

### 5. Access Control

Manage glyph permissions (stewards only).

**HTML**:
```html
<div id="glyph-access-control"></div>
```

**Controls**:
- Toggle public/private
- Manage viewers (list)
- Manage editors (list)
- Manage stewards (list)

**Actions**:
- Public toggle (immediate update)
- Manage buttons open input dialogs

---

### 6. Integrity Score

Visual representation of governance health.

**HTML**:
```html
<div id="glyph-integrity-score"></div>
```

**Display**:
- Large score number (0-100)
- Status indicator (EXCELLENT, GOOD, FAIR, POOR)
- Metric breakdown bars:
  - Change acceptance
  - Audit compliance
  - Lineage integrity

---

### 7. Approval Modal

Modal for requesting steward approval.

**HTML**:
```html
<div id="approval-modal"></div>
```

**Triggered by**: `GOVERNANCE_UI.requestApproval()`

**Shows**:
- Change details summary
- Approval process explanation
- Submit/Cancel buttons

---

## API Methods

### Initialization

```javascript
// Initialize governance UI for a user/glyph
GOVERNANCE_UI.init(user, glyph, rbacSystem, governanceEngine, conflictResolution);

// Returns: { success: true, user, role, glyph, permissions }
```

### UI Updates

```javascript
// Refresh all UI elements
GOVERNANCE_UI.refresh();

// Update specific component
GOVERNANCE_UI.updatePermissionIndicator();
GOVERNANCE_UI.updateGovernanceStatus();
GOVERNANCE_UI.updateChangeLog();
GOVERNANCE_UI.updateConflictAlert();
GOVERNANCE_UI.updateAccessControl();
GOVERNANCE_UI.updateIntegrityScore();
```

### Approvals

```javascript
// Request approval for changes
GOVERNANCE_UI.requestApproval(
  'Updated glyph description and metadata',
  'medium' // priority: low, medium, high, critical
);

// Submit approval request
GOVERNANCE_UI.submitApprovalRequest(workflowId);

// Close modal
GOVERNANCE_UI.closeApprovalModal();
```

### Access Control

```javascript
// Update public flag
GOVERNANCE_UI.updatePublicAccess(true);

// Manage user lists
GOVERNANCE_UI.manageViewers();
GOVERNANCE_UI.manageEditors();
GOVERNANCE_UI.manageStewards();
```

### Notifications

```javascript
// Show notification toast
GOVERNANCE_UI.showNotification('Approval submitted', 'success');
// Types: success, error, warning, info
```

### Data Access

```javascript
// Get current governance state
const data = GOVERNANCE_UI.getDashboardData();
// Returns: { user, glyph, permissions, changeCount, pendingApprovals, conflicts, integrityScore }

// Get full state object
const state = GOVERNANCE_UI.getState();
```

---

## Integration Examples

### Example 1: Edit with Approval Request

```javascript
// User clicks "Edit" button
document.getElementById('edit-btn').onclick = function() {
  if (!GOVERNANCE_UI.getState().permissions.canEdit) {
    GOVERNANCE_UI.showNotification('Permission denied', 'error');
    return;
  }

  // Show edit form
  showEditForm();

  // On submit:
  const result = GOVERNANCE_UI.requestApproval(
    'Updated fields: name, description',
    'medium'
  );

  if (result.success) {
    GOVERNANCE_UI.showNotification('Approval requested', 'info');
  }
};
```

### Example 2: Display Steward Dashboard

```javascript
// For stewards only
if (GOVERNANCE_UI.getState().permissions.canApprove) {
  const dashboard = document.getElementById('steward-dashboard');

  const data = GOVERNANCE_UI.getDashboardData();
  dashboard.innerHTML = `
    <div class="steward-dashboard">
      <h2>Steward Dashboard</h2>
      <p>Pending Approvals: ${data.pendingApprovals}</p>
      <p>Total Conflicts: ${data.conflicts}</p>
      <button onclick="GOVERNANCE_UI.viewPendingWorkflows()">
        Review Pending Changes
      </button>
    </div>
  `;
}
```

### Example 3: Real-time Status Updates

```javascript
// Poll for updates every 5 seconds
setInterval(() => {
  GOVERNANCE_UI.refresh();
}, 5000);

// Or, refresh on specific events
document.addEventListener('glyph-updated', () => {
  GOVERNANCE_UI.refresh();
});
```

---

## CSS Classes

### Component Classes

- `.permission-indicator` - Role and actions display
- `.governance-status` - Change tracking status
- `.change-log` - Historical change log table
- `.conflict-alerts` - Conflict display area
- `.access-control` - Permission management
- `.integrity-score` - Score and metrics

### Utility Classes

- `.alert`, `.alert-success`, `.alert-warning`, `.alert-danger`
- `.badge`, `.badge-primary`, `.badge-success`, `.badge-warning`
- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-sm`
- `.toast`, `.toast-success`, `.toast-error`, `.toast-warning`, `.toast-info`

### State Classes

- `.pending` - Row/item in pending state
- `.approved` - Approved change
- `.active` - Active modal/overlay

---

## Customization

### Modify Colors

Edit `glyph-governance-ui.css`:

```css
/* Change primary color */
.btn-primary {
  background: #your-color;
}

/* Change accent colors */
.badge-primary {
  background: #your-color;
  color: #your-text-color;
}
```

### Modify Text

Override in your HTML after loading:

```javascript
// Change notification messages
const origShow = GOVERNANCE_UI.showNotification;
GOVERNANCE_UI.showNotification = function(msg, type) {
  console.log(`Custom: ${msg}`);
  origShow(msg, type);
};
```

### Add Custom Handlers

```javascript
// Hook into state updates
const origInit = GOVERNANCE_UI.init;
GOVERNANCE_UI.init = function(user, glyph, ...args) {
  // Custom logic before init
  console.log('Initializing governance for', user.userId);

  const result = origInit.apply(this, [user, glyph, ...args]);

  // Custom logic after init
  console.log('Governance initialized');

  return result;
};
```

---

## Troubleshooting

### Elements not showing

1. Verify HTML elements exist with correct IDs
2. Check console for JavaScript errors
3. Ensure CSS is loaded: `<link rel="stylesheet" href="glyph-governance-ui.css">`

### Permissions not updating

1. Call `GOVERNANCE_UI.refresh()` after permission changes
2. Verify RBAC system is properly initialized
3. Check user role in state: `GOVERNANCE_UI.getState().currentUser.role`

### Modal not appearing

1. Ensure `approval-modal` div exists in HTML
2. Call `GOVERNANCE_UI.requestApproval()` to trigger
3. Check browser console for errors

### Styling issues

1. Check CSS file is loaded
2. Inspect element to see applied styles
3. Override with higher specificity if needed

---

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

---

## Performance Notes

- DOM updates are batched in `refresh()`
- Change log limited to last 10 items
- Polling interval recommended: 5-10 seconds
- All operations complete in <10ms

---

## Next Steps

- Connect to Evolution UI (glyph-evolution-ui.js)
- Integrate with Interaction Layer
- Add Steward Workflow Dashboard
- Implement Real-time Updates via WebSocket

---

**Module**: glyph-governance-ui.js (17 KB)
**Stylesheet**: glyph-governance-ui.css (8 KB)
**Status**: Ready for integration
**Date**: 2025-12-27
