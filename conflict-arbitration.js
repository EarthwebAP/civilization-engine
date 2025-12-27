/**
 * LEDONOVA Conflict Arbitration System
 * Community-driven dispute resolution
 * Glyphs vote to resolve conflicts and enforce constitutional rules
 */

class ConflictArbitrationSystem {
  constructor(database, eventBus, config = {}) {
    this.db = database;
    this.eventBus = eventBus;

    this.config = {
      arbitrationCouncilSize: config.arbitrationCouncilSize || 11,
      councilElectionFrequency: config.councilElectionFrequency || 90 * 24 * 60 * 60 * 1000, // 90 days
      arbitrationVotingPeriod: config.arbitrationVotingPeriod || 7 * 24 * 60 * 60 * 1000, // 7 days
      ...config
    };

    // Active disputes
    this.disputes = new Map(); // { disputeId: dispute }

    // Arbitration council
    this.council = {
      members: [],
      electedAt: new Date(),
      nextElectionAt: new Date(Date.now() + this.config.councilElectionFrequency),
      term: 1
    };

    // Arbitration history
    this.arbitrationHistory = [];
  }

  /**
   * Initialize arbitration system
   */
  async initialize() {
    console.log('⚖️ Initializing conflict arbitration system...');

    // Initialize council
    await this.initializeArbitrationCouncil();

    // Start election scheduler
    this.startCouncilElectionScheduler();

    console.log('✓ Conflict arbitration system initialized');
    return true;
  }

  /**
   * File a dispute
   */
  async fileDispute(claimantId, respondentId, dispute) {
    const disputeId = `dispute-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date();

    console.log(`⚖️ Filing dispute: ${disputeId}`);

    // Validate dispute
    if (!dispute.title || !dispute.description) {
      return {
        success: false,
        reason: 'Missing required fields: title, description'
      };
    }

    const newDispute = {
      disputeId,
      claimantId,
      respondentId,
      title: dispute.title,
      description: dispute.description,
      category: dispute.category || 'other', // trading, guild, social, other
      evidence: dispute.evidence || [],
      status: 'filed',
      filedAt: timestamp,
      arbitrationStartsAt: new Date(timestamp.getTime() + 24 * 60 * 60 * 1000), // 24 hours to gather evidence
      votingEndsAt: new Date(timestamp.getTime() + this.config.arbitrationVotingPeriod),
      councilVotes: {
        claimantSupport: 0,
        respondentSupport: 0,
        abstain: 0
      },
      communityVotes: {
        claimantSupport: 0,
        respondentSupport: 0,
        abstain: 0
      },
      resolution: null,
      penalties: []
    };

    // Store dispute
    this.disputes.set(disputeId, newDispute);

    // Save to database
    const conflictsCollection = this.db.getCollection('conflicts');
    await conflictsCollection.insertOne({
      conflictId: disputeId,
      claimantId,
      respondentId,
      title: dispute.title,
      description: dispute.description,
      category: dispute.category,
      status: 'filed',
      timestamp,
      resolution: null
    });

    // Emit event
    await this.eventBus.emit('arbitration:dispute-filed', {
      disputeId,
      claimantId,
      respondentId,
      title: dispute.title
    });

    console.log(`✓ Dispute filed: ${disputeId}`);

    return {
      success: true,
      disputeId,
      status: 'filed',
      arbitrationStartsAt: newDispute.arbitrationStartsAt
    };
  }

  /**
   * Submit evidence for dispute
   */
  async submitEvidence(disputeId, submitterId, evidence) {
    const dispute = this.disputes.get(disputeId);

    if (!dispute) {
      return {
        success: false,
        reason: 'Dispute not found'
      };
    }

    if (new Date() > dispute.arbitrationStartsAt) {
      return {
        success: false,
        reason: 'Evidence submission period has ended'
      };
    }

    // Only claimant and respondent can submit
    if (submitterId !== dispute.claimantId && submitterId !== dispute.respondentId) {
      return {
        success: false,
        reason: 'Only disputing parties can submit evidence'
      };
    }

    const evidenceEntry = {
      submitterId,
      submittedBy: submitterId === dispute.claimantId ? 'claimant' : 'respondent',
      content: evidence.content,
      timestamp: new Date(),
      verified: false
    };

    dispute.evidence.push(evidenceEntry);

    return {
      success: true,
      disputeId,
      evidenceSubmitted: true,
      totalEvidence: dispute.evidence.length
    };
  }

  /**
   * Council votes on dispute resolution
   */
  async councilVote(disputeId, councilMemberId, voteType) {
    const dispute = this.disputes.get(disputeId);

    if (!dispute) {
      return {
        success: false,
        reason: 'Dispute not found'
      };
    }

    // Verify council membership
    if (!this.isCouncilMember(councilMemberId)) {
      return {
        success: false,
        reason: 'Only arbitration council members can vote'
      };
    }

    if (!['claimant', 'respondent', 'abstain'].includes(voteType)) {
      return {
        success: false,
        reason: 'Invalid vote type'
      };
    }

    if (new Date() > dispute.votingEndsAt) {
      return {
        success: false,
        reason: 'Arbitration voting period has ended'
      };
    }

    // Record council vote
    const key = voteType === 'claimant' ? 'claimantSupport' :
               voteType === 'respondent' ? 'respondentSupport' : 'abstain';

    dispute.councilVotes[key]++;

    // Check if arbitration should conclude
    const totalCouncilVotes = Object.values(dispute.councilVotes).reduce((a, b) => a + b, 0);
    if (totalCouncilVotes >= Math.ceil(this.council.members.length * 0.66)) {
      await this.concludeArbitration(disputeId);
    }

    return {
      success: true,
      disputeId,
      vote: voteType,
      councilVotesRecorded: totalCouncilVotes
    };
  }

  /**
   * Community votes on proposed resolution
   */
  async communityVote(disputeId, glyphId, voteType) {
    const dispute = this.disputes.get(disputeId);

    if (!dispute) {
      return {
        success: false,
        reason: 'Dispute not found'
      };
    }

    if (!['claimant', 'respondent', 'abstain'].includes(voteType)) {
      return {
        success: false,
        reason: 'Invalid vote type'
      };
    }

    if (new Date() > dispute.votingEndsAt) {
      return {
        success: false,
        reason: 'Arbitration voting period has ended'
      };
    }

    // Record community vote
    const key = voteType === 'claimant' ? 'claimantSupport' :
               voteType === 'respondent' ? 'respondentSupport' : 'abstain';

    dispute.communityVotes[key]++;

    return {
      success: true,
      disputeId,
      glyphId,
      vote: voteType,
      communityVotesRecorded: dispute.communityVotes.claimantSupport + dispute.communityVotes.respondentSupport
    };
  }

  /**
   * Conclude arbitration and determine resolution
   */
  async concludeArbitration(disputeId) {
    const dispute = this.disputes.get(disputeId);

    if (!dispute) {
      return { success: false, reason: 'Dispute not found' };
    }

    console.log(`⚖️ Concluding arbitration: ${disputeId}`);

    // Calculate final vote
    const councilYes = dispute.councilVotes.claimantSupport;
    const councilNo = dispute.councilVotes.respondentSupport;
    const communityYes = dispute.communityVotes.claimantSupport;
    const communityNo = dispute.communityVotes.respondentSupport;

    // Council vote weighted 70%, community vote weighted 30%
    const councilTotal = councilYes + councilNo || 1;
    const communityTotal = communityYes + communityNo || 1;

    const councilPercentage = councilYes / councilTotal;
    const communityPercentage = communityYes / communityTotal;

    const finalVote = (councilPercentage * 0.7) + (communityPercentage * 0.3);

    const claimantWins = finalVote >= 0.5;

    // Determine penalties
    const penalties = [];

    if (claimantWins) {
      dispute.status = 'resolved-claimant';
      dispute.resolution = {
        winner: dispute.claimantId,
        loser: dispute.respondentId,
        decision: 'Claimant claim upheld'
      };

      // Apply penalty to respondent
      penalties.push({
        type: 'warning',
        severity: 'moderate',
        description: 'Arbitration decision against glyph'
      });
    } else {
      dispute.status = 'resolved-respondent';
      dispute.resolution = {
        winner: dispute.respondentId,
        loser: dispute.claimantId,
        decision: 'Respondent defended successfully'
      };

      // Apply penalty to claimant (false claim)
      penalties.push({
        type: 'warning',
        severity: 'low',
        description: 'Frivolous dispute filing'
      });
    }

    dispute.penalties = penalties;

    // Emit resolution event
    await this.eventBus.emit('arbitration:dispute-resolved', {
      disputeId,
      resolution: dispute.resolution,
      finalVote: (finalVote * 100).toFixed(2) + '%'
    });

    // Record in arbitration history
    this.arbitrationHistory.push({
      disputeId,
      timestamp: new Date(),
      resolution: dispute.resolution,
      penalties
    });

    console.log(`✓ Arbitration concluded: ${disputeId}`);

    return {
      success: true,
      disputeId,
      status: dispute.status,
      resolution: dispute.resolution
    };
  }

  /**
   * Initialize arbitration council
   */
  async initializeArbitrationCouncil() {
    const glyphCollection = this.db.getCollection('glyphs');

    // Select top governance participants as council members
    // For now, randomly select from active glyphs
    const glyphs = await glyphCollection.find({ 'state.activated': true })
      .limit(this.config.arbitrationCouncilSize)
      .toArray();

    this.council.members = glyphs.map(g => g.glyphId);

    console.log(`✓ Arbitration council initialized with ${this.council.members.length} members`);
  }

  /**
   * Check council membership
   */
  isCouncilMember(glyphId) {
    return this.council.members.includes(glyphId);
  }

  /**
   * Start council election scheduler
   */
  startCouncilElectionScheduler() {
    setInterval(async () => {
      const now = new Date();

      if (now > this.council.nextElectionAt) {
        await this.holdCouncilElection();
      }
    }, 24 * 60 * 60 * 1000); // Check daily
  }

  /**
   * Hold council election
   */
  async holdCouncilElection() {
    console.log('🗳️ Holding arbitration council election...');

    // Re-initialize council with new members
    await this.initializeArbitrationCouncil();

    this.council.term++;
    this.council.electedAt = new Date();
    this.council.nextElectionAt = new Date(Date.now() + this.config.councilElectionFrequency);

    // Emit election event
    await this.eventBus.emit('arbitration:council-elected', {
      term: this.council.term,
      members: this.council.members.length,
      electedAt: this.council.electedAt
    });

    console.log(`✓ Council election completed (Term ${this.council.term})`);
  }

  /**
   * Get dispute details
   */
  getDispute(disputeId) {
    const dispute = this.disputes.get(disputeId);

    if (!dispute) {
      return { found: false };
    }

    return {
      found: true,
      disputeId,
      claimantId: dispute.claimantId,
      respondentId: dispute.respondentId,
      title: dispute.title,
      description: dispute.description,
      status: dispute.status,
      evidenceCount: dispute.evidence.length,
      councilVotes: dispute.councilVotes,
      communityVotes: dispute.communityVotes,
      resolution: dispute.resolution,
      votingEndsAt: dispute.votingEndsAt
    };
  }

  /**
   * Get active disputes
   */
  getActiveDisputes(limit = 10) {
    const active = Array.from(this.disputes.values())
      .filter(d => d.status === 'filed')
      .sort((a, b) => b.filedAt - a.filedAt)
      .slice(0, limit);

    return {
      count: active.length,
      disputes: active.map(d => ({
        disputeId: d.disputeId,
        title: d.title,
        category: d.category,
        filedAt: d.filedAt,
        votingEndsAt: d.votingEndsAt,
        evidenceCount: d.evidence.length
      }))
    };
  }

  /**
   * Get arbitration history
   */
  getArbitrationHistory(limit = 20) {
    return {
      totalCases: this.arbitrationHistory.length,
      recentCases: this.arbitrationHistory.slice(-limit)
    };
  }

  /**
   * Get arbitration council info
   */
  getCouncilInfo() {
    return {
      term: this.council.term,
      memberCount: this.council.members.length,
      members: this.council.members,
      electedAt: this.council.electedAt,
      nextElectionAt: this.council.nextElectionAt,
      electionFrequency: (this.config.councilElectionFrequency / 24 / 60 / 60 / 1000) + ' days'
    };
  }

  /**
   * Get arbitration system statistics
   */
  getArbitrationStats() {
    const totalDisputes = this.disputes.size + this.arbitrationHistory.length;
    const resolvedDisputes = this.arbitrationHistory.length;
    const activeDisputes = Array.from(this.disputes.values()).filter(d => d.status === 'filed').length;

    let claimantWins = 0;
    let respondentWins = 0;

    for (const record of this.arbitrationHistory) {
      if (record.resolution.winner === record.resolution.loser) {
        respondentWins++; // Respondent won
      } else {
        claimantWins++;
      }
    }

    return {
      timestamp: new Date(),
      totalDisputes,
      activeDisputes,
      resolvedDisputes,
      resolutionRate: totalDisputes > 0 ? ((resolvedDisputes / totalDisputes) * 100).toFixed(2) + '%' : 'N/A',
      claimantWinRate: resolvedDisputes > 0 ? ((claimantWins / resolvedDisputes) * 100).toFixed(2) + '%' : 'N/A',
      respondentWinRate: resolvedDisputes > 0 ? ((respondentWins / resolvedDisputes) * 100).toFixed(2) + '%' : 'N/A'
    };
  }
}

module.exports = ConflictArbitrationSystem;
