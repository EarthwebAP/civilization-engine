/**
 * LEDONOVA Steward Review Workflows — Phase 4
 * Implements workflow for steward review, approval, and rejection of changes
 *
 * Workflow states:
 * - pending: Awaiting steward review
 * - approved: Steward approved
 * - rejected: Steward rejected
 * - escalated: Sent to governance council
 * - resolved: Workflow complete
 */

const STEWARD_WORKFLOWS = (() => {
  // Workflow states
  const STATES = {
    pending: { canApprove: true, canReject: true, canEscalate: true, timeout: 172800000 }, // 48 hours
    approved: { canApprove: false, canReject: false, canEscalate: false, timeout: null },
    rejected: { canApprove: false, canReject: false, canEscalate: false, timeout: null },
    escalated: { canApprove: true, canReject: true, canEscalate: false, timeout: 604800000 }, // 7 days
    resolved: { canApprove: false, canReject: false, canEscalate: false, timeout: null }
  };

  // Workflow priorities
  const PRIORITIES = {
    low: { escalationThreshold: 7, maxReviewers: 1 },
    medium: { escalationThreshold: 5, maxReviewers: 2 },
    high: { escalationThreshold: 3, maxReviewers: 3 },
    critical: { escalationThreshold: 1, maxReviewers: 5 }
  };

  /**
   * Create a new review workflow
   */
  function createWorkflow(glyphId, changeRecord, priority = 'medium') {
    const now = new Date();
    const state = STATES.pending;
    const timeout = state.timeout ? new Date(now.getTime() + state.timeout) : null;

    return {
      id: generateWorkflowId(),
      glyphId,
      changeRecord,
      state: 'pending',
      priority,
      createdAt: now.toISOString(),
      createdBy: changeRecord.actor,
      expiresAt: timeout?.toISOString() || null,
      assignedReviewers: [],
      reviewComments: [],
      escalationReason: null,
      escalationDate: null,
      approvalDate: null,
      rejectionReason: null,
      rejectionDate: null,
      resolutionDate: null
    };
  }

  /**
   * Generate unique workflow ID
   */
  function generateWorkflowId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 9);
    return `WF-${timestamp}-${random}`.toUpperCase();
  }

  /**
   * Assign stewards to review a workflow
   */
  function assignReviewers(workflow, stewards, reason = '') {
    const priority = PRIORITIES[workflow.priority] || PRIORITIES.medium;
    const maxReviewers = priority.maxReviewers;

    const assigned = stewards.slice(0, maxReviewers).map(steward => ({
      stewardId: steward.userId,
      stewardName: steward.metadata?.name || steward.userId,
      assignedAt: new Date().toISOString(),
      reviewed: false,
      reviewedAt: null,
      decision: null,
      comments: ''
    }));

    return {
      ...workflow,
      assignedReviewers: assigned,
      assignmentReason: reason || `Priority: ${workflow.priority}, Reviewers: ${assigned.length}`
    };
  }

  /**
   * Submit a review decision
   */
  function submitReview(workflow, stewardId, decision, comments = '') {
    if (workflow.state !== 'pending' && workflow.state !== 'escalated') {
      return {
        success: false,
        error: `Workflow is in ${workflow.state} state, cannot review`
      };
    }

    const reviewer = workflow.assignedReviewers.find(r => r.stewardId === stewardId);
    if (!reviewer) {
      return {
        success: false,
        error: `Steward ${stewardId} not assigned to this workflow`
      };
    }

    if (['approved', 'rejected', 'escalate'].indexOf(decision) === -1) {
      return {
        success: false,
        error: `Invalid decision: ${decision}`
      };
    }

    const updatedReviewers = workflow.assignedReviewers.map(r => {
      if (r.stewardId === stewardId) {
        return {
          ...r,
          reviewed: true,
          reviewedAt: new Date().toISOString(),
          decision,
          comments
        };
      }
      return r;
    });

    // Check if all reviewers have submitted
    const allReviewed = updatedReviewers.every(r => r.reviewed);
    const decisions = updatedReviewers.filter(r => r.decision === 'approved').length;
    const rejections = updatedReviewers.filter(r => r.decision === 'rejected').length;
    const escalations = updatedReviewers.filter(r => r.decision === 'escalate').length;

    // Determine workflow state
    let newState = workflow.state;
    if (allReviewed) {
      if (escalations > 0) {
        newState = 'escalated';
      } else if (rejections > 0) {
        newState = 'rejected';
      } else if (decisions > 0) {
        newState = 'approved';
      }
    }

    const updated = {
      ...workflow,
      assignedReviewers: updatedReviewers,
      state: newState,
      approvalDate: newState === 'approved' ? new Date().toISOString() : null,
      rejectionDate: newState === 'rejected' ? new Date().toISOString() : null,
      rejectionReason: newState === 'rejected' ? comments : null,
      escalationDate: newState === 'escalated' ? new Date().toISOString() : null
    };

    return {
      success: true,
      workflow: updated,
      isComplete: allReviewed,
      newState
    };
  }

  /**
   * Escalate workflow to governance council
   */
  function escalateToCouncil(workflow, reason = '') {
    if (workflow.state === 'resolved') {
      return {
        success: false,
        error: 'Cannot escalate resolved workflow'
      };
    }

    return {
      success: true,
      workflow: {
        ...workflow,
        state: 'escalated',
        escalationDate: new Date().toISOString(),
        escalationReason: reason || 'Escalated to governance council',
        assignedReviewers: [{
          stewardId: 'governance-council',
          stewardName: 'Governance Council',
          assignedAt: new Date().toISOString(),
          reviewed: false,
          reviewedAt: null,
          decision: null,
          comments: ''
        }]
      }
    };
  }

  /**
   * Approve workflow (finalize)
   */
  function approveWorkflow(workflow, approver, notes = '') {
    if (workflow.state !== 'approved' && workflow.state !== 'escalated') {
      return {
        success: false,
        error: `Cannot approve workflow in ${workflow.state} state`
      };
    }

    return {
      success: true,
      workflow: {
        ...workflow,
        state: 'resolved',
        resolutionDate: new Date().toISOString(),
        approvalDate: new Date().toISOString(),
        approvedBy: approver,
        approvalNotes: notes
      }
    };
  }

  /**
   * Reject workflow (finalize)
   */
  function rejectWorkflow(workflow, rejector, reason = '') {
    if (workflow.state === 'resolved') {
      return {
        success: false,
        error: 'Cannot reject resolved workflow'
      };
    }

    return {
      success: true,
      workflow: {
        ...workflow,
        state: 'resolved',
        resolutionDate: new Date().toISOString(),
        rejectionDate: new Date().toISOString(),
        rejectionReason: reason || 'Rejected by steward',
        rejectedBy: rejector
      }
    };
  }

  /**
   * Check if workflow has expired
   */
  function isExpired(workflow) {
    if (!workflow.expiresAt) return false;

    const now = new Date();
    const expiresAt = new Date(workflow.expiresAt);

    return expiresAt <= now;
  }

  /**
   * Get workflow status summary
   */
  function getStatus(workflow) {
    const now = new Date();
    const createdAt = new Date(workflow.createdAt);
    const ageMinutes = Math.floor((now - createdAt) / 60000);

    let timeRemaining = null;
    if (workflow.expiresAt && !isExpired(workflow)) {
      const expiresAt = new Date(workflow.expiresAt);
      timeRemaining = expiresAt - now;
    }

    const reviewProgress = workflow.assignedReviewers.length > 0
      ? {
        total: workflow.assignedReviewers.length,
        reviewed: workflow.assignedReviewers.filter(r => r.reviewed).length,
        pending: workflow.assignedReviewers.filter(r => !r.reviewed).length,
        percentComplete: Math.round((workflow.assignedReviewers.filter(r => r.reviewed).length / workflow.assignedReviewers.length) * 100)
      }
      : null;

    return {
      id: workflow.id,
      glyphId: workflow.glyphId,
      state: workflow.state,
      priority: workflow.priority,
      createdAt: workflow.createdAt,
      ageMinutes,
      expiresAt: workflow.expiresAt,
      isExpired: isExpired(workflow),
      timeRemaining,
      reviewProgress,
      changeDescription: workflow.changeRecord.details
    };
  }

  /**
   * Get all pending workflows
   */
  function getPendingWorkflows(workflows) {
    return workflows.filter(w => w.state === 'pending' || w.state === 'escalated').map(w => getStatus(w));
  }

  /**
   * Get workflows by steward
   */
  function getStewardWorkflows(workflows, stewardId) {
    return workflows
      .filter(w => w.assignedReviewers.some(r => r.stewardId === stewardId))
      .map(w => ({
        ...getStatus(w),
        reviewState: w.assignedReviewers.find(r => r.stewardId === stewardId)?.decision || 'pending'
      }));
  }

  /**
   * Get workflow analytics
   */
  function getAnalytics(workflows) {
    const analytics = {
      total: workflows.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      escalated: 0,
      resolved: 0,
      averageReviewTime: 0,
      approvalRate: 0,
      escalationRate: 0
    };

    const reviewTimes = [];

    workflows.forEach(w => {
      analytics[w.state]++;

      if (w.state === 'resolved') {
        const reviewTime = new Date(w.resolutionDate) - new Date(w.createdAt);
        reviewTimes.push(reviewTime);
      }
    });

    if (reviewTimes.length > 0) {
      analytics.averageReviewTime = Math.round(reviewTimes.reduce((a, b) => a + b) / reviewTimes.length);
    }

    if (analytics.resolved > 0) {
      analytics.approvalRate = (analytics.approved / analytics.resolved) * 100;
      analytics.escalationRate = (analytics.escalated / analytics.total) * 100;
    }

    return analytics;
  }

  return {
    STATES,
    PRIORITIES,
    createWorkflow,
    generateWorkflowId,
    assignReviewers,
    submitReview,
    escalateToCouncil,
    approveWorkflow,
    rejectWorkflow,
    isExpired,
    getStatus,
    getPendingWorkflows,
    getStewardWorkflows,
    getAnalytics
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { STEWARD_WORKFLOWS };
}

if (typeof window !== 'undefined') {
  window.STEWARD_WORKFLOWS = STEWARD_WORKFLOWS;
}
