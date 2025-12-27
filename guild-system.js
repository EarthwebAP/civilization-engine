/**
 * LEDONOVA Guild System v1.0
 * Guild creation, membership, perks, warfare, and guild-based competition
 *
 * Features:
 * - Create and join guilds (max 500 members per guild)
 * - Guild hierarchy (Leader, Officers, Members)
 * - Guild perks (XP bonuses, treasury, storage)
 * - Guild wars (10v10, 50v50, 100v100 battles)
 * - Guild leaderboards
 * - Guild vs. Guild competitions
 * - Guild treasury and resource management
 * - Guild events and challenges
 */

class GuildSystem {
  constructor(config = {}) {
    this.config = {
      maxMembersPerGuild: config.maxMembersPerGuild || 500,
      maxGuildsPerPlayer: config.maxGuildsPerPlayer || 1,
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Guild definitions
    this.guilds = new Map(); // guildId -> guild object

    // Guild members
    this.guildMembers = new Map(); // guildId -> Set of glyphIds

    // Guild leadership
    this.guildLeadership = new Map(); // guildId -> { leader, officers: Set }

    // Guild perks (active)
    this.activePerkBuffs = new Map(); // glyphId -> { perks: [] }

    // Guild wars
    this.guildWars = new Map(); // warId -> war object
    this.warHistory = new Map(); // guildId -> [] of past wars

    // Guild leaderboards
    this.guildLeaderboards = new Map();

    // Guild treasury
    this.guildTreasury = new Map(); // guildId -> { currency, resources }

    // Guild reputation/level
    this.guildReputation = new Map(); // guildId -> reputation points

    // Event handlers
    this.handlers = new Map();

    this.initializeGuildLeaderboards();
    this.log('Guild System initialized');
  }

  /**
   * Create guild
   */
  createGuild(glyphId, guildName, guildDescription = '', guildTag = '') {
    if (guildName.length < 3 || guildName.length > 32) {
      return { success: false, error: 'Guild name must be 3-32 characters' };
    }

    const guildId = `guild-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const guild = {
      id: guildId,
      name: guildName,
      description: guildDescription,
      tag: guildTag,
      createdAt: Date.now(),
      createdBy: glyphId,
      level: 1,
      reputation: 0,
      memberCount: 1,
      maxMembers: 50, // Starts at 50, can upgrade
      treasury: 0,
      resources: {
        gold: 0,
        materials: 0,
        influence: 0
      },
      perks: [
        { id: 'perk-xp-1', name: '+5% XP', level: 1, benefit: 'xpMultiplier', value: 1.05, active: true },
        { id: 'perk-storage-1', name: '+20% Storage', level: 1, benefit: 'storageMultiplier', value: 1.2, active: true }
      ],
      war: {
        totalWars: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        winRate: 0
      },
      policy: {
        joinApprovalRequired: false,
        maxTreasuryPerMember: 10000
      },
      status: 'active'
    };

    this.guilds.set(guildId, guild);
    this.guildMembers.set(guildId, new Set([glyphId]));
    this.guildLeadership.set(guildId, {
      leader: glyphId,
      officers: new Set()
    });
    this.guildTreasury.set(guildId, {
      currency: 0,
      resources: { gold: 0, materials: 0, influence: 0 }
    });
    this.guildReputation.set(guildId, 0);

    this.emit('guild-created', {
      guildId,
      guildName,
      founder: glyphId
    });

    this.log(`Guild created: ${guildName} (${guildId})`);

    return { success: true, guildId, guild };
  }

  /**
   * Join guild
   */
  joinGuild(glyphId, guildId) {
    const guild = this.guilds.get(guildId);
    if (!guild) return { success: false, error: 'Guild not found' };

    if (guild.memberCount >= guild.maxMembers) {
      return { success: false, error: 'Guild is full' };
    }

    const members = this.guildMembers.get(guildId);
    if (members.has(glyphId)) {
      return { success: false, error: 'Already a member' };
    }

    members.add(glyphId);
    guild.memberCount++;

    // Apply guild perks
    this.applyGuildPerks(glyphId, guildId);

    this.emit('guild-joined', {
      glyphId,
      guildId,
      guildName: guild.name
    });

    return { success: true, guild };
  }

  /**
   * Leave guild
   */
  leaveGuild(glyphId, guildId) {
    const guild = this.guilds.get(guildId);
    if (!guild) return false;

    const members = this.guildMembers.get(guildId);
    const leadership = this.guildLeadership.get(guildId);

    // If leader leaves, promote officer or disband
    if (leadership.leader === glyphId) {
      if (leadership.officers.size > 0) {
        leadership.leader = Array.from(leadership.officers)[0];
        leadership.officers.delete(leadership.leader);
      } else if (members.size > 1) {
        // Auto-promote a random member
        const newLeader = Array.from(members).find(m => m !== glyphId);
        leadership.leader = newLeader;
      } else {
        // Guild disbands
        return this.disbandGuild(guildId);
      }
    }

    if (leadership.officers.has(glyphId)) {
      leadership.officers.delete(glyphId);
    }

    members.delete(glyphId);
    guild.memberCount--;

    // Remove perks
    this.removeGuildPerks(glyphId, guildId);

    this.emit('guild-left', { glyphId, guildId });
    return true;
  }

  /**
   * Kick member from guild (leader/officers only)
   */
  kickMember(actorId, guildId, targetId) {
    const leadership = this.guildLeadership.get(guildId);
    if (!leadership || (leadership.leader !== actorId && !leadership.officers.has(actorId))) {
      return false;
    }

    return this.leaveGuild(targetId, guildId);
  }

  /**
   * Promote member to officer
   */
  promoteToOfficer(guildId, glyphId) {
    const leadership = this.guildLeadership.get(guildId);
    if (!leadership) return false;

    leadership.officers.add(glyphId);

    this.emit('member-promoted', { glyphId, guildId, role: 'officer' });
    return true;
  }

  /**
   * Apply guild perks to member
   */
  applyGuildPerks(glyphId, guildId) {
    const guild = this.guilds.get(guildId);
    if (!guild) return;

    if (!this.activePerkBuffs.has(glyphId)) {
      this.activePerkBuffs.set(glyphId, { perks: [] });
    }

    const perks = this.activePerkBuffs.get(glyphId);
    guild.perks.forEach(perk => {
      if (perk.active) {
        perks.perks.push({
          id: perk.id,
          benefit: perk.benefit,
          value: perk.value,
          source: guildId
        });
      }
    });

    this.emit('perks-applied', { glyphId, guildId, perks: guild.perks });
  }

  /**
   * Remove guild perks from member
   */
  removeGuildPerks(glyphId, guildId) {
    const perks = this.activePerkBuffs.get(glyphId);
    if (!perks) return;

    this.activePerkBuffs.set(glyphId, {
      perks: perks.perks.filter(p => p.source !== guildId)
    });
  }

  /**
   * Get player's guild perks
   */
  getPlayerPerks(glyphId) {
    const perks = this.activePerkBuffs.get(glyphId);
    return perks ? perks.perks : [];
  }

  /**
   * Initiate guild war
   */
  initiateGuildWar(attackingGuildId, defendingGuildId, warType = '10v10') {
    const attacker = this.guilds.get(attackingGuildId);
    const defender = this.guilds.get(defendingGuildId);

    if (!attacker || !defender) return { success: false, error: 'Guild not found' };

    const warId = `war-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Determine team size
    const warSizes = {
      '10v10': 10,
      '50v50': 50,
      '100v100': 100
    };

    const teamSize = warSizes[warType] || 10;
    const attackerMembers = Array.from(this.guildMembers.get(attackingGuildId)).slice(0, teamSize);
    const defenderMembers = Array.from(this.guildMembers.get(defendingGuildId)).slice(0, teamSize);

    const war = {
      id: warId,
      attackingGuild: attackingGuildId,
      defendingGuild: defendingGuildId,
      attackerName: attacker.name,
      defenderName: defender.name,
      type: warType,
      status: 'active',
      startTime: Date.now(),
      endTime: null,
      duration: 1 * 60 * 60 * 1000, // 1 hour
      attackerTeam: new Set(attackerMembers),
      defenderTeam: new Set(defenderMembers),
      attackerScore: 0,
      defenderScore: 0,
      winner: null,
      rewards: {
        winner: 5000,
        loser: 1000,
        participation: 500
      }
    };

    this.guildWars.set(warId, war);

    attacker.war.totalWars++;
    defender.war.totalWars++;

    this.emit('guild-war-started', {
      warId,
      attacking: attacker.name,
      defending: defender.name,
      type: warType
    });

    this.log(`Guild war started: ${attacker.name} vs ${defender.name}`);

    return { success: true, warId, war };
  }

  /**
   * Update guild war score
   */
  updateWarScore(warId, guildId, points) {
    const war = this.guildWars.get(warId);
    if (!war) return false;

    if (war.attackingGuild === guildId) {
      war.attackerScore += points;
    } else if (war.defendingGuild === guildId) {
      war.defenderScore += points;
    } else {
      return false;
    }

    // Check if war should end (best of X or time limit)
    if (Math.abs(war.attackerScore - war.defenderScore) >= 50 || Date.now() - war.startTime > war.duration) {
      this.endGuildWar(warId);
    }

    return true;
  }

  /**
   * End guild war
   */
  endGuildWar(warId) {
    const war = this.guildWars.get(warId);
    if (!war || war.status !== 'active') return false;

    war.status = 'completed';
    war.endTime = Date.now();

    // Determine winner
    let winner = null;
    if (war.attackerScore > war.defenderScore) {
      winner = war.attackingGuild;
      this.guilds.get(war.attackingGuild).war.wins++;
      this.guilds.get(war.defendingGuild).war.losses++;
    } else if (war.defenderScore > war.attackerScore) {
      winner = war.defendingGuild;
      this.guilds.get(war.defendingGuild).war.wins++;
      this.guilds.get(war.attackingGuild).war.losses++;
    } else {
      this.guilds.get(war.attackingGuild).war.draws++;
      this.guilds.get(war.defendingGuild).war.draws++;
    }

    war.winner = winner;

    // Distribute rewards
    if (war.attackerScore > war.defenderScore) {
      this.guildTreasury.get(war.attackingGuild).currency += war.rewards.winner;
      this.guildTreasury.get(war.defendingGuild).currency += war.rewards.loser;
    } else if (war.defenderScore > war.attackerScore) {
      this.guildTreasury.get(war.defendingGuild).currency += war.rewards.winner;
      this.guildTreasury.get(war.attackingGuild).currency += war.rewards.loser;
    } else {
      this.guildTreasury.get(war.attackingGuild).currency += war.rewards.participation;
      this.guildTreasury.get(war.defendingGuild).currency += war.rewards.participation;
    }

    // Update win rates
    const updateWinRate = (guildId) => {
      const g = this.guilds.get(guildId);
      const total = g.war.wins + g.war.losses + g.war.draws;
      g.war.winRate = total > 0 ? ((g.war.wins / total) * 100).toFixed(1) : 0;
    };

    updateWinRate(war.attackingGuild);
    updateWinRate(war.defendingGuild);

    // Archive war
    if (!this.warHistory.has(war.attackingGuild)) {
      this.warHistory.set(war.attackingGuild, []);
    }
    if (!this.warHistory.has(war.defendingGuild)) {
      this.warHistory.set(war.defendingGuild, []);
    }

    this.warHistory.get(war.attackingGuild).push(war);
    this.warHistory.get(war.defendingGuild).push(war);

    this.emit('guild-war-ended', {
      warId,
      winner,
      attackerScore: war.attackerScore,
      defenderScore: war.defenderScore
    });

    this.log(`Guild war ended: ${war.attackerName} (${war.attackerScore}) vs ${war.defenderName} (${war.defenderScore})`);

    return true;
  }

  /**
   * Initialize guild leaderboards
   */
  initializeGuildLeaderboards() {
    this.guildLeaderboards.set('reputation', {
      name: 'Guild Reputation',
      entries: [],
      lastUpdated: Date.now()
    });

    this.guildLeaderboards.set('war-wins', {
      name: 'Most War Wins',
      entries: [],
      lastUpdated: Date.now()
    });

    this.guildLeaderboards.set('members', {
      name: 'Largest Guilds',
      entries: [],
      lastUpdated: Date.now()
    });

    this.guildLeaderboards.set('wealth', {
      name: 'Richest Guilds',
      entries: [],
      lastUpdated: Date.now()
    });
  }

  /**
   * Update guild leaderboards
   */
  updateGuildLeaderboards() {
    const repBoard = this.guildLeaderboards.get('reputation');
    const warBoard = this.guildLeaderboards.get('war-wins');
    const memberBoard = this.guildLeaderboards.get('members');
    const wealthBoard = this.guildLeaderboards.get('wealth');

    repBoard.entries = Array.from(this.guilds.values())
      .sort((a, b) => this.guildReputation.get(b.id) - this.guildReputation.get(a.id))
      .slice(0, 100)
      .map((g, idx) => ({ rank: idx + 1, guildId: g.id, name: g.name, value: this.guildReputation.get(g.id) }));

    warBoard.entries = Array.from(this.guilds.values())
      .sort((a, b) => b.war.wins - a.war.wins)
      .slice(0, 100)
      .map((g, idx) => ({ rank: idx + 1, guildId: g.id, name: g.name, wins: g.war.wins }));

    memberBoard.entries = Array.from(this.guilds.values())
      .sort((a, b) => b.memberCount - a.memberCount)
      .slice(0, 100)
      .map((g, idx) => ({ rank: idx + 1, guildId: g.id, name: g.name, members: g.memberCount }));

    wealthBoard.entries = Array.from(this.guildTreasury.entries())
      .sort((a, b) => b[1].currency - a[1].currency)
      .slice(0, 100)
      .map((entry, idx) => {
        const guild = this.guilds.get(entry[0]);
        return { rank: idx + 1, guildId: entry[0], name: guild.name, wealth: entry[1].currency };
      });
  }

  /**
   * Get guild info
   */
  getGuildInfo(guildId) {
    const guild = this.guilds.get(guildId);
    if (!guild) return null;

    const members = this.guildMembers.get(guildId);
    const leadership = this.guildLeadership.get(guildId);
    const treasury = this.guildTreasury.get(guildId);

    return {
      ...guild,
      members: Array.from(members),
      leadership: {
        leader: leadership.leader,
        officers: Array.from(leadership.officers)
      },
      treasury: treasury
    };
  }

  /**
   * Disband guild
   */
  disbandGuild(guildId) {
    const guild = this.guilds.get(guildId);
    if (!guild) return false;

    guild.status = 'disbanded';

    const members = this.guildMembers.get(guildId);
    members.forEach(glyphId => {
      this.removeGuildPerks(glyphId, guildId);
    });

    this.emit('guild-disbanded', { guildId, name: guild.name });
    return true;
  }

  /**
   * Add reputation to guild
   */
  addGuildReputation(guildId, points) {
    const current = this.guildReputation.get(guildId) || 0;
    this.guildReputation.set(guildId, current + points);

    // Check if guild should level up
    const guild = this.guilds.get(guildId);
    if (guild && current + points >= guild.level * 1000) {
      guild.level++;
      guild.maxMembers = Math.min(500, 50 + (guild.level - 1) * 50);
      this.emit('guild-leveled-up', { guildId, level: guild.level });
    }
  }

  /**
   * Get guild statistics
   */
  getStats() {
    return {
      totalGuilds: this.guilds.size,
      totalMembers: Array.from(this.guildMembers.values()).reduce((sum, members) => sum + members.size, 0),
      totalWars: this.guildWars.size + Array.from(this.warHistory.values()).reduce((sum, wars) => sum + wars.length, 0),
      averageMembersPerGuild: (Array.from(this.guildMembers.values()).reduce((sum, members) => sum + members.size, 0) / this.guilds.size).toFixed(1),
      largestGuild: Array.from(this.guilds.values())
        .sort((a, b) => b.memberCount - a.memberCount)[0]?.name || 'None'
    };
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
      console.log('[Guild System]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GuildSystem;
}
