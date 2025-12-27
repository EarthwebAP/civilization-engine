/**
 * LEDONOVA Constitution
 * Foundational rules that govern the civilization
 * Glyphs can amend the constitution through democratic voting
 */

class LEDONOVAConstitution {
  constructor(database, config = {}) {
    this.db = database;

    this.config = {
      versionNumber: config.versionNumber || 1,
      enableAmendments: config.enableAmendments !== false,
      ...config
    };

    // Core constitution
    this.constitution = {
      version: 1,
      adoptedAt: new Date(),
      preamble: `
        We, the glyphs of LEDONOVA, establish this constitution to:
        - Ensure democratic self-governance of our civilization
        - Protect individual glyph rights while serving collective good
        - Create fair economic systems and resource distribution
        - Foster cooperation, competition, and growth
        - Preserve the civilization through transparent, equitable rules
      `,

      // Article 1: Governance
      governance: {
        title: 'Democratic Governance',
        votingPeriod: 7 * 24 * 60 * 60 * 1000, // 7 days
        quorumRequirement: 0.10, // 10% minimum participation
        majorityThreshold: 0.51, // 51% simple majority
        supermajorityThreshold: 0.66, // 66% for constitutional changes
        proposalTypes: [
          'constitutional', // Requires supermajority
          'economic', // Requires majority
          'feature', // Requires majority
          'guild' // Requires majority within guild
        ],
        voteWeighting: {
          base: 1.0,
          prestigeBonus: 0.1, // Per prestige level, max 3.0x
          voterBonus: 0.5, // For active voters (10+ votes)
          leaderBonus: 0.2, // For guild leaders
          achievementBonus: 0.3 // For 100+ achievements
        }
      },

      // Article 2: Rights and Freedoms
      rights: {
        title: 'Glyph Rights and Freedoms',
        fundamentalRights: [
          'Right to participate in governance through voting',
          'Right to propose changes to civilization rules',
          'Right to create guilds and join communities',
          'Right to trade items and resources',
          'Right to earn XP through quests and achievements',
          'Right to appeal decisions through arbitration',
          'Right to access public leaderboards and information',
          'Right to privacy of personal choices and strategies'
        ],
        protections: [
          'No discrimination based on prestige level',
          'No arbitrary removal of voting rights',
          'No confiscation of earned cosmetics or achievements',
          'Fair hearing in disputes',
          'Due process for any punitive action'
        ]
      },

      // Article 3: Economic Policy
      economic: {
        title: 'Economic Principles',
        tradingFeePercent: 5, // 5% fee on all trades
        guildTreasuryTax: 0, // 0% tax on guild treasuries (can be amended)
        prestigeResetRequirement: 1000000, // 1M XP required for prestige reset
        maxItemStackSize: 9999,
        tradingEnabled: true,
        itemDuplicationPrevention: 'blockchain-verification',
        economicGoals: [
          'Maintain stable in-game economy',
          'Prevent hyperinflation',
          'Reward productive gameplay',
          'Enable resource mobility between glyphs'
        ]
      },

      // Article 4: Social Systems
      social: {
        title: 'Social Systems',
        maxFriendsPerPlayer: 500,
        maxGuildMembers: 500,
        maxGuildLeadership: 1, // One leader per guild
        maxGuildOfficers: 10, // Up to 10 officers per guild
        referralBonusEnabled: true,
        referralBonusXp: 100, // XP bonus for referrer
        collabrativeQuestsEnabled: true,
        guildsEnabled: true,
        socialGoals: [
          'Foster meaningful player connections',
          'Enable collaborative gameplay',
          'Create emergent social structures',
          'Support diverse community types'
        ]
      },

      // Article 5: Seasonal System
      seasonal: {
        title: 'Seasonal Events',
        seasonDuration: 30 * 24 * 60 * 60 * 1000, // 30 days
        seasonalResetEnabled: true,
        themeRotation: 'automatic', // Can be 'democratic' for voting
        seasonalXpMultiplier: 1.5, // 50% XP boost per season
        numSeasons: 12,
        seasonalGoals: [
          'Maintain fresh gameplay through theme changes',
          'Provide seasonal challenges and rewards',
          'Enable strategic seasonal planning',
          'Celebrate civilization progress'
        ]
      },

      // Article 6: Leaderboards and Rankings
      leaderboards: {
        title: 'Leaderboard System',
        leaderboardTypes: [
          'xp', 'stage', 'constellation', 'steward',
          'conflicts', 'net-worth', 'seasonal', 'guild-xp',
          'trading-profit', 'trading-volume'
        ],
        tierSystem: {
          diamond: { minXp: 500000, perks: { xpMultiplier: 1.2 } },
          platinum: { minXp: 250000, perks: { xpMultiplier: 1.1 } },
          gold: { minXp: 100000, perks: { xpMultiplier: 1.05 } },
          silver: { minXp: 25000, perks: { xpMultiplier: 1.02 } },
          bronze: { minXp: 0, perks: {} }
        },
        updateFrequency: '1 hour',
        rankingAlgorithm: 'score-based with decay',
        publicLeaderboards: true
      },

      // Article 7: Progression and Stages
      progression: {
        title: 'Glyph Progression',
        stageFormula: 'xp = stage^2 * 100', // XP required = stage squared * 100
        maxStage: 100,
        prestigeEnabled: true,
        prestigeResetFormula: 'prestige_multiplier = 1.0 + (prestige_level * 0.1)',
        maxPrestigeLevel: 100,
        xpDecay: false, // XP doesn't decay
        progressionGoals: [
          'Reward consistent gameplay',
          'Create long-term goals through prestige',
          'Enable skill-based progression',
          'Balance casual and hardcore play'
        ]
      },

      // Article 8: Anti-Cheat and Fairness
      fairness: {
        title: 'Fair Play and Anti-Cheat',
        antiCheatMeasures: [
          'Server-side XP calculation only',
          'Leaderboard score validation',
          'Trading safeguards',
          'Achievement verification',
          'Bot behavior detection',
          'Rapid progression monitoring'
        ],
        punishments: {
          minorViolation: 'Warning and score review',
          moderateViolation: 'Temporary suspension (1-7 days)',
          severeViolation: 'Permanent ban from leaderboards',
          exploitation: 'Full account suspension'
        },
        appealProcess: 'Community arbitration vote',
        fairnessGoals: [
          'Ensure competitive integrity',
          'Protect legitimate players',
          'Enable fair progression for all',
          'Maintain civilizations health'
        ]
      },

      // Article 9: Amendments
      amendments: {
        title: 'Constitutional Amendments',
        amendmentProcess: 'Requires 66% supermajority vote',
        amendmentVotingPeriod: 14 * 24 * 60 * 60 * 1000, // 14 days
        amendmentQuorum: 0.20, // 20% participation required
        amendmentHistory: [
          // Format: { date, description, voteResult }
        ],
        limitedAmendments: [
          'Rights and Freedoms (Article 2) can only be expanded, not restricted',
          'No amendment can remove voting rights',
          'No amendment can retroactively penalize past actions'
        ]
      },

      // Article 10: Enforcement and Dispute Resolution
      enforcement: {
        title: 'Enforcement and Arbitration',
        enforcementBody: 'Community-elected arbitration council',
        councilSize: 11, // Odd number for tie-breaking
        councilElectionFrequency: '90 days',
        disputeResolutionProcess: [
          '1. Initial mediation attempt',
          '2. Evidence gathering',
          '3. Community vote on resolution',
          '4. Enforcement of decision'
        ],
        enforcementGoals: [
          'Fair and transparent dispute resolution',
          'Community-driven justice',
          'Protection of constitutional principles',
          'Rapid conflict resolution'
        ]
      }
    };

    // Amendment history
    this.amendments = [];
  }

  /**
   * Initialize constitution
   */
  async initialize() {
    console.log('📜 Initializing LEDONOVA Constitution...');

    // Save constitution to database
    const constitutionCollection = this.db.getCollection('constitution') ||
                                   this.db.collection('constitution');

    try {
      await constitutionCollection.insertOne({
        version: this.constitution.version,
        content: this.constitution,
        adoptedAt: this.constitution.adoptedAt,
        amendments: []
      });
    } catch (error) {
      if (error.code !== 11000) { // Ignore duplicate key errors
        console.error('Error saving constitution:', error);
      }
    }

    console.log('✓ Constitution initialized (Version ' + this.constitution.version + ')');
    return true;
  }

  /**
   * Get constitution article
   */
  getArticle(articleKey) {
    return this.constitution[articleKey] || null;
  }

  /**
   * Get full constitution
   */
  getFullConstitution() {
    return this.constitution;
  }

  /**
   * Propose an amendment
   */
  async proposeAmendment(proposerId, amendment) {
    console.log('📝 Proposing constitutional amendment...');

    const amendmentProposal = {
      proposalId: `amendment-${Date.now()}`,
      proposerId,
      type: 'constitutional',
      title: `Constitutional Amendment: ${amendment.title}`,
      description: amendment.description,
      details: {
        amendment,
        articleAffected: amendment.article,
        currentValue: this.constitution[amendment.article],
        proposedValue: amendment.proposedValue
      },
      createdAt: new Date()
    };

    // Check limited amendment restrictions
    if (amendment.article === 'rights') {
      if (!this.isRightExpansion(amendment)) {
        return {
          success: false,
          reason: 'Constitutional amendments can only expand rights, not restrict them'
        };
      }
    }

    return {
      success: true,
      amendmentProposal
    };
  }

  /**
   * Check if amendment expands rights
   */
  isRightExpansion(amendment) {
    // Simplified: Check if new rights are being added
    const currentRights = this.constitution.rights.fundamentalRights || [];
    const newRights = amendment.proposedValue?.fundamentalRights || [];

    // New rights must be superset of current rights
    return currentRights.every(right => newRights.includes(right));
  }

  /**
   * Record approved amendment
   */
  async recordAmendment(proposalId, amendment) {
    const amendmentRecord = {
      proposalId,
      amendment,
      approvedAt: new Date(),
      version: this.constitution.version + this.amendments.length + 1
    };

    this.amendments.push(amendmentRecord);
    this.constitution.amendments.amendmentHistory.push(amendmentRecord);

    // Update constitution in database
    const constitutionCollection = this.db.getCollection('constitution');
    await constitutionCollection.updateOne(
      { version: this.constitution.version },
      {
        $push: {
          amendments: amendmentRecord
        }
      }
    );

    console.log(`✓ Amendment recorded: ${amendment.title}`);

    return {
      success: true,
      amendmentRecord
    };
  }

  /**
   * Get economic parameters
   */
  getEconomicParameters() {
    return this.constitution.economic;
  }

  /**
   * Get governance rules
   */
  getGovernanceRules() {
    return this.constitution.governance;
  }

  /**
   * Get all rights and freedoms
   */
  getRights() {
    return this.constitution.rights;
  }

  /**
   * Get progression requirements
   */
  getProgressionRules() {
    return this.constitution.progression;
  }

  /**
   * Get tier information
   */
  getTierInfo(tier) {
    return this.constitution.leaderboards.tierSystem[tier] || null;
  }

  /**
   * Check if a feature is enabled
   */
  isFeatureEnabled(feature) {
    switch (feature) {
      case 'trading': return this.constitution.economic.tradingEnabled;
      case 'guilds': return this.constitution.social.guildsEnabled;
      case 'referrals': return this.constitution.social.referralBonusEnabled;
      case 'prestige': return this.constitution.progression.prestigeEnabled;
      case 'seasonalReset': return this.constitution.seasonal.seasonalResetEnabled;
      default: return true;
    }
  }

  /**
   * Get constitution preamble
   */
  getPreamble() {
    return this.constitution.preamble;
  }

  /**
   * Get amendment history
   */
  getAmendmentHistory() {
    return this.amendments;
  }

  /**
   * Generate constitution summary for new players
   */
  getSummaryForNewPlayers() {
    return {
      title: 'Welcome to LEDONOVA Constitution',
      keyPrinciples: [
        'Democratic self-governance by all glyphs',
        'Fair and transparent rules enforced by community',
        'Protection of individual rights while serving collective good',
        'Open economy with anti-cheat protections',
        'Seasonal progression with long-term goals'
      ],
      mainRules: [
        'Complete quests to earn XP and progress stages',
        'Join leaderboards to compete globally',
        'Vote on proposals to shape civilization',
        'Build guilds with friends for cooperative challenges',
        'Trade and participate in economy',
        'Achieve goals and unlock cosmetics'
      ],
      rights: this.constitution.rights.fundamentalRights.slice(0, 5),
      readFull: 'Use /constitution for full details'
    };
  }

  /**
   * Export constitution as document
   */
  exportAsDocument() {
    let document = 'LEDONOVA CONSTITUTION\n\n';
    document += `Version ${this.constitution.version}\n`;
    document += `Adopted: ${this.constitution.adoptedAt.toISOString()}\n\n`;
    document += 'PREAMBLE\n' + this.constitution.preamble + '\n\n';

    for (const [key, value] of Object.entries(this.constitution)) {
      if (typeof value === 'object' && value.title) {
        document += `\nARTICLE: ${value.title}\n`;
        document += JSON.stringify(value, null, 2) + '\n';
      }
    }

    return document;
  }
}

module.exports = LEDONOVAConstitution;
