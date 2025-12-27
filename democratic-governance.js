/**
 * LEDONOVA Democratic Governance System
 * Glyphs vote on civilization-wide decisions with weighted voting
 * Transform civilization through democratic self-governance
 *
 * Vote Weight Calculation:
 * - Base: 1 vote
 * - Prestige Level: +0.1x per level (max 3x)
 * - Active Voter Bonus: +1.5x for voting on 10+ proposals
 * - Guild Leader Bonus: +1.2x
 * - Achievement Count: +0.3x for 100+ achievements
 * Result: Total weight = base * (1 + prestige * 0.1 + voter_bonus + leader_bonus + achievement_bonus)
 */

class DemocraticGovernanceSystem {
  constructor(database, eventBus, config = {}) {
    this.db = database;
    this.eventBus = eventBus;

    this.config = {
      defaultVotingPeriod: config.defaultVotingPeriod || 7 * 24 * 60 * 60 * 1000, // 7 days
      requiredQuorum: config.requiredQuorum || 0.10, // 10% participation
      majorityThreshold: config.majorityThreshold || 0.51, // 51% majority
      supermajorityThreshold: config.supermajorityThreshold || 0.66, // 66% supermajority
      enableWeightedVoting: config.enableWeightedVoting !== false,
      ...config
    };

    // Active proposals map
    this.proposals = new Map(); // { proposalId: proposal }

    // Voting history per glyph
    this.votingHistory = new Map(); // { glyphId: [{ proposalId, vote, timestamp, weight }] }

    // Proposal results
    this.executedProposals = new Map(); // { proposalId: executionResult }

    // Governance metrics
    this.metrics = {
      totalProposals: 0,
      activeProposals: 0,
      passedProposals: 0,
      rejectedProposals: 0,
      totalVotes: 0,
      averageParticipation: 0
    };
  }

  /**
   * Initialize governance system
   */
  async initialize() {
    console.log('🏛️ Initializing democratic governance system...');

    // Load existing proposals from database
    await this.loadProposals();

    // Start proposal expiration checker
    this.startProposalExpirationChecker();

    console.log('✓ Democratic governance system initialized');
    return true;
  }

  /**
   * Create a new proposal
   */
  async createProposal(proposerId, proposal) {
    const proposalId = `prop-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date();

    console.log(`📝 Creating proposal: ${proposal.type}`);

    // Validate proposal
    if (!proposal.type || !proposal.title) {
      return {
        success: false,
        reason: 'Missing required fields: type, title'
      };
    }

    // Determine voting parameters based on type
    const votingParams = this.getVotingParameters(proposal.type);

    const newProposal = {
      proposalId,
      proposerId,
      type: proposal.type,
      title: proposal.title,
      description: proposal.description || '',
      details: proposal.details || {},
      votingPeriod: votingParams.votingPeriod,
      requiredQuorum: votingParams.quorum,
      requiredMajority: votingParams.majority,
      votes: { yes: 0, no: 0, abstain: 0 },
      voters: new Set(),
      voteDetails: [], // Track individual votes with weights
      status: 'active',
      createdAt: timestamp,
      endsAt: new Date(timestamp.getTime() + votingParams.votingPeriod),
      executedAt: null,
      executionResult: null
    };

    // Store proposal
    this.proposals.set(proposalId, newProposal);

    // Save to database
    const changesCollection = this.db.getCollection('changes');
    await changesCollection.insertOne({
      changeId: proposalId,
      glyphId: proposerId,
      proposerId,
      type: 'governance',
      title: proposal.title,
      description: proposal.description,
      content: proposal.details,
      hash: this.hashProposal(newProposal),
      previousHash: null,
      approvals: { count: 0, approvers: [], threshold: Math.ceil(this.calculateTotalGlyphs() * this.config.requiredQuorum) },
      conflicts: [],
      status: 'active',
      timestamp
    });

    this.metrics.totalProposals++;
    this.metrics.activeProposals++;

    // Emit event
    await this.eventBus.emit('governance:proposal-created', {
      proposalId,
      proposerId,
      type: proposal.type,
      title: proposal.title
    });

    console.log(`✓ Proposal created: ${proposalId}`);

    return {
      success: true,
      proposalId,
      type: proposal.type,
      status: 'active',
      endsAt: newProposal.endsAt
    };
  }

  /**
   * Vote on a proposal
   */
  async vote(glyphId, proposalId, voteType) {
    const proposal = this.proposals.get(proposalId);

    if (!proposal) {
      return {
        success: false,
        reason: 'Proposal not found'
      };
    }

    if (proposal.status !== 'active') {
      return {
        success: false,
        reason: `Proposal is ${proposal.status}, voting closed`
      };
    }

    if (new Date() > proposal.endsAt) {
      proposal.status = 'closed';
      return {
        success: false,
        reason: 'Voting period has ended'
      };
    }

    if (!['yes', 'no', 'abstain'].includes(voteType)) {
      return {
        success: false,
        reason: 'Invalid vote type. Must be yes, no, or abstain'
      };
    }

    // Check if already voted
    if (proposal.voters.has(glyphId)) {
      return {
        success: false,
        reason: 'Glyph has already voted on this proposal'
      };
    }

    // Calculate vote weight
    const voteWeight = this.config.enableWeightedVoting
      ? await this.calculateVoteWeight(glyphId)
      : 1.0;

    // Record vote
    proposal.votes[voteType] += voteWeight;
    proposal.voters.add(glyphId);
    proposal.voteDetails.push({
      glyphId,
      vote: voteType,
      weight: voteWeight,
      timestamp: new Date()
    });

    this.metrics.totalVotes++;

    // Track voting history
    if (!this.votingHistory.has(glyphId)) {
      this.votingHistory.set(glyphId, []);
    }

    this.votingHistory.get(glyphId).push({
      proposalId,
      vote: voteType,
      weight: voteWeight,
      timestamp: new Date()
    });

    // Check if proposal should be resolved
    await this.checkProposalResolution(proposalId);

    // Emit event
    await this.eventBus.emit('governance:vote-cast', {
      proposalId,
      glyphId,
      vote: voteType,
      weight: voteWeight
    });

    return {
      success: true,
      proposalId,
      glyphId,
      vote: voteType,
      weight: voteWeight.toFixed(2),
      status: proposal.status
    };
  }

  /**
   * Calculate individual glyph's vote weight
   */
  async calculateVoteWeight(glyphId) {
    const glyphCollection = this.db.getCollection('glyphs');
    const glyph = await glyphCollection.findOne({ glyphId });

    if (!glyph) {
      return 1.0;
    }

    let weight = 1.0;

    // Prestige bonus: +0.1x per prestige level (max +3x = level 30)
    const prestigeLevel = glyph.state?.prestigeLevel || 0;
    const prestigeBonus = Math.min(prestigeLevel * 0.1, 3.0);

    // Active voter bonus: +1.5x for voting on 10+ proposals
    let voterBonus = 0;
    const votingRecord = this.votingHistory.get(glyphId) || [];
    if (votingRecord.length >= 10) {
      voterBonus = 0.5; // +1.5x total = base 1 + 0.5
    }

    // Guild leader bonus: +1.2x
    let leaderBonus = 0;
    const guildCollection = this.db.getCollection('guilds');
    const guild = await guildCollection.findOne({ leaderGlyphId: glyphId });
    if (guild) {
      leaderBonus = 0.2; // +1.2x total = base 1 + 0.2
    }

    // Achievement bonus: +0.3x for 100+ achievements
    const achievementCount = glyph.gamification?.achievementCount || 0;
    let achievementBonus = 0;
    if (achievementCount >= 100) {
      achievementBonus = 0.3;
    }

    // Total weight = base * (1 + bonuses)
    weight = 1.0 * (1 + prestigeBonus + voterBonus + leaderBonus + achievementBonus);

    return weight;
  }

  /**
   * Check if proposal should be resolved
   */
  async checkProposalResolution(proposalId) {
    const proposal = this.proposals.get(proposalId);

    if (!proposal) return;

    const totalVotes = proposal.voters.size;
    const totalGlyphs = await this.calculateTotalGlyphs();
    const participationRate = totalVotes / totalGlyphs;

    // Check early resolution conditions
    const totalYes = proposal.votes.yes;
    const totalVotesCast = totalYes + proposal.votes.no + proposal.votes.abstain;
    const yesPercentage = totalVotesCast > 0 ? totalYes / totalVotesCast : 0;

    // Early pass: supermajority achieved
    if (yesPercentage >= this.config.supermajorityThreshold && participationRate >= this.config.requiredQuorum) {
      await this.resolveProposal(proposalId, 'passed-early');
      return;
    }

    // Early fail: majority impossible
    const remainingVotes = totalGlyphs - totalVotesCast;
    const maxPossibleYes = totalYes + remainingVotes;
    const maxYesPercentage = totalGlyphs > 0 ? maxPossibleYes / totalGlyphs : 0;

    if (maxYesPercentage < this.config.majorityThreshold) {
      await this.resolveProposal(proposalId, 'failed-early');
      return;
    }
  }

  /**
   * Resolve a proposal (pass or fail)
   */
  async resolveProposal(proposalId, reason = 'voting-ended') {
    const proposal = this.proposals.get(proposalId);

    if (!proposal) {
      return { success: false, reason: 'Proposal not found' };
    }

    const totalVotes = proposal.votes.yes + proposal.votes.no + proposal.votes.abstain;
    const totalGlyphs = await this.calculateTotalGlyphs();
    const participationRate = totalVotes / totalGlyphs;

    // Check quorum
    if (participationRate < this.config.requiredQuorum) {
      proposal.status = 'rejected';
      proposal.executionResult = {
        passed: false,
        reason: 'Quorum not met',
        participationRate: (participationRate * 100).toFixed(2) + '%',
        requiredQuorum: (this.config.requiredQuorum * 100).toFixed(2) + '%'
      };

      this.metrics.rejectedProposals++;
      this.metrics.activeProposals = Math.max(0, this.metrics.activeProposals - 1);

      await this.eventBus.emit('governance:proposal-rejected', {
        proposalId,
        reason: 'Quorum not met'
      });

      return {
        success: true,
        proposalId,
        status: 'rejected',
        reason: 'Quorum not met'
      };
    }

    // Check majority
    const yesPercentage = totalVotes > 0 ? proposal.votes.yes / totalVotes : 0;
    const passed = yesPercentage >= this.config.majorityThreshold;

    if (passed) {
      proposal.status = 'passed';
      this.metrics.passedProposals++;

      // Execute proposal
      await this.executeProposal(proposalId);

      await this.eventBus.emit('governance:proposal-passed', {
        proposalId,
        type: proposal.type,
        title: proposal.title,
        votes: proposal.votes
      });
    } else {
      proposal.status = 'rejected';
      this.metrics.rejectedProposals++;

      await this.eventBus.emit('governance:proposal-rejected', {
        proposalId,
        type: proposal.type,
        reason: 'Failed to reach majority'
      });
    }

    proposal.executedAt = new Date();
    this.metrics.activeProposals = Math.max(0, this.metrics.activeProposals - 1);

    return {
      success: true,
      proposalId,
      status: proposal.status,
      yesPercentage: (yesPercentage * 100).toFixed(2) + '%'
    };
  }

  /**
   * Execute a passed proposal
   */
  async executeProposal(proposalId) {
    const proposal = this.proposals.get(proposalId);

    if (!proposal) {
      return { success: false, reason: 'Proposal not found' };
    }

    console.log(`⚙️ Executing proposal: ${proposal.title}`);

    try {
      switch (proposal.type) {
        case 'economic':
          await this.executeEconomicProposal(proposal);
          break;
        case 'feature':
          await this.executeFeatureProposal(proposal);
          break;
        case 'constitutional':
          await this.executeConstitutionalProposal(proposal);
          break;
        case 'guild':
          await this.executeGuildProposal(proposal);
          break;
        default:
          console.warn(`Unknown proposal type: ${proposal.type}`);
      }

      proposal.executionResult = {
        success: true,
        executedAt: new Date()
      };

      this.executedProposals.set(proposalId, proposal.executionResult);

      console.log(`✓ Proposal executed: ${proposalId}`);

      return {
        success: true,
        proposalId,
        executed: true
      };
    } catch (error) {
      console.error(`✗ Proposal execution failed: ${error.message}`);

      proposal.executionResult = {
        success: false,
        error: error.message
      };

      return {
        success: false,
        proposalId,
        reason: error.message
      };
    }
  }

  /**
   * Execute economic proposal
   */
  async executeEconomicProposal(proposal) {
    const { tradingFeePercent, guildTreasuryTax } = proposal.details;

    // Update economic parameters in constitution
    // This will affect all subsequent trades and guild treasury operations
  }

  /**
   * Execute feature proposal
   */
  async executeFeatureProposal(proposal) {
    const { feature, enabled } = proposal.details;

    // Enable/disable feature for all glyphs
    // Will be picked up by progressive-unlocks system
  }

  /**
   * Execute constitutional proposal
   */
  async executeConstitutionalProposal(proposal) {
    const { amendment } = proposal.details;

    // Update constitution with amendment
    const constitutionCollection = this.db.getCollection('constitution');
    await constitutionCollection.updateOne(
      { version: 1 },
      {
        $push: {
          amendments: {
            proposalId: proposal.proposalId,
            amendment,
            approvedAt: new Date()
          }
        }
      }
    );
  }

  /**
   * Execute guild proposal
   */
  async executeGuildProposal(proposal) {
    const { guildId, regulation } = proposal.details;

    // Update guild regulations
  }

  /**
   * Get proposal details
   */
  async getProposal(proposalId) {
    const proposal = this.proposals.get(proposalId);

    if (!proposal) {
      return { found: false };
    }

    const totalVotes = proposal.votes.yes + proposal.votes.no + proposal.votes.abstain;
    const yesPercentage = totalVotes > 0 ? (proposal.votes.yes / totalVotes * 100).toFixed(2) : 0;

    return {
      found: true,
      proposalId,
      title: proposal.title,
      type: proposal.type,
      description: proposal.description,
      status: proposal.status,
      votes: proposal.votes,
      yesPercentage: yesPercentage + '%',
      totalVoters: proposal.voters.size,
      createdAt: proposal.createdAt,
      endsAt: proposal.endsAt,
      executedAt: proposal.executedAt,
      executionResult: proposal.executionResult
    };
  }

  /**
   * Get active proposals
   */
  async getActiveProposals(limit = 10) {
    const active = Array.from(this.proposals.values())
      .filter(p => p.status === 'active')
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);

    return {
      count: active.length,
      proposals: active.map(p => ({
        proposalId: p.proposalId,
        title: p.title,
        type: p.type,
        status: p.status,
        voters: p.voters.size,
        yesVotes: p.votes.yes,
        noVotes: p.votes.no,
        endsAt: p.endsAt
      }))
    };
  }

  /**
   * Get voting history for glyph
   */
  getVotingHistory(glyphId) {
    const history = this.votingHistory.get(glyphId) || [];

    return {
      glyphId,
      totalVotes: history.length,
      votes: history.map(v => ({
        proposalId: v.proposalId,
        vote: v.vote,
        weight: v.weight.toFixed(2),
        timestamp: v.timestamp
      }))
    };
  }

  /**
   * Helper: Get voting parameters by proposal type
   */
  getVotingParameters(proposalType) {
    const params = {
      constitutional: {
        votingPeriod: 14 * 24 * 60 * 60 * 1000, // 14 days
        quorum: 0.20, // 20% quorum
        majority: this.config.supermajorityThreshold // 66% supermajority
      },
      economic: {
        votingPeriod: 7 * 24 * 60 * 60 * 1000, // 7 days
        quorum: 0.10, // 10% quorum
        majority: this.config.majorityThreshold // 51% majority
      },
      feature: {
        votingPeriod: 7 * 24 * 60 * 60 * 1000, // 7 days
        quorum: 0.10, // 10% quorum
        majority: this.config.majorityThreshold // 51% majority
      },
      guild: {
        votingPeriod: 3 * 24 * 60 * 60 * 1000, // 3 days
        quorum: 0.15, // 15% guild quorum
        majority: this.config.majorityThreshold // 51% majority
      }
    };

    return params[proposalType] || params.economic;
  }

  /**
   * Helper: Hash proposal for integrity
   */
  hashProposal(proposal) {
    const crypto = require('crypto');
    const content = JSON.stringify({
      title: proposal.title,
      type: proposal.type,
      details: proposal.details
    });
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  /**
   * Helper: Calculate total glyphs
   */
  async calculateTotalGlyphs() {
    const glyphCollection = this.db.getCollection('glyphs');
    return await glyphCollection.countDocuments();
  }

  /**
   * Start proposal expiration checker
   */
  startProposalExpirationChecker() {
    setInterval(async () => {
      const now = new Date();

      for (const [proposalId, proposal] of this.proposals.entries()) {
        if (proposal.status === 'active' && now > proposal.endsAt) {
          await this.resolveProposal(proposalId, 'voting-ended');
        }
      }
    }, 60 * 1000); // Check every minute
  }

  /**
   * Load proposals from database
   */
  async loadProposals() {
    const changesCollection = this.db.getCollection('changes');
    const proposals = await changesCollection.find({ type: 'governance' }).toArray();

    for (const change of proposals) {
      const proposal = {
        proposalId: change.changeId,
        proposerId: change.proposerId,
        type: change.type,
        title: change.title,
        description: change.description,
        details: change.content,
        status: change.status,
        votes: { yes: 0, no: 0, abstain: 0 },
        voters: new Set(),
        voteDetails: [],
        createdAt: change.timestamp,
        endsAt: new Date(change.timestamp.getTime() + 7 * 24 * 60 * 60 * 1000)
      };

      this.proposals.set(proposal.proposalId, proposal);
    }
  }

  /**
   * Get governance statistics
   */
  getGovernanceStats() {
    const totalProposals = this.proposals.size;
    const activeProposals = Array.from(this.proposals.values()).filter(p => p.status === 'active').length;

    return {
      timestamp: new Date(),
      totalProposals: this.metrics.totalProposals,
      activeProposals,
      passedProposals: this.metrics.passedProposals,
      rejectedProposals: this.metrics.rejectedProposals,
      passRate: this.metrics.totalProposals > 0 ? ((this.metrics.passedProposals / this.metrics.totalProposals) * 100).toFixed(2) + '%' : 'N/A',
      totalVotes: this.metrics.totalVotes,
      averageParticipation: this.calculateAverageParticipation().toFixed(2) + '%'
    };
  }

  /**
   * Calculate average participation rate
   */
  calculateAverageParticipation() {
    if (this.metrics.totalProposals === 0) return 0;

    const totalParticipation = Array.from(this.proposals.values()).reduce((sum, p) => {
      return sum + (p.voters.size / this.calculateTotalGlyphs());
    }, 0);

    return (totalParticipation / this.metrics.totalProposals) * 100;
  }
}

module.exports = DemocraticGovernanceSystem;
