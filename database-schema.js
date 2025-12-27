/**
 * LEDONOVA Database Schema
 * MongoDB Collections and Indexes for Complete Persistence
 *
 * Supports:
 * - Phase 1-3: Glyph data, governance, changes
 * - Phase 4-7: Governance, real-time, mobile
 * - Phase 8: Gamification (leaderboards, achievements, quests, guilds, trading, etc.)
 * - Phase 2: Security, backups, audit trails
 */

class DatabaseSchema {
  constructor(mongoClient) {
    this.client = mongoClient;
    this.db = null;
    this.collections = {};
    this.migrations = [];
  }

  /**
   * Initialize all collections and indexes
   */
  async initialize() {
    try {
      this.db = this.client.db('ledonova');

      await this.createCollections();
      await this.createIndexes();
      await this.runMigrations();

      console.log('✓ Database schema initialized successfully');
      return true;
    } catch (error) {
      console.error('✗ Database initialization failed:', error);
      throw error;
    }
  }

  /**
   * Create all collections
   */
  async createCollections() {
    const collectionDefinitions = {
      // ==================== CORE GLYPH DATA (Phases 1-3) ====================
      glyphs: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['glyphId', 'name', 'data', 'createdAt', 'version'],
            properties: {
              glyphId: { bsonType: 'string', description: 'Unique glyph identifier' },
              name: { bsonType: 'string', description: 'Glyph display name' },
              description: { bsonType: 'string', description: 'Glyph description' },
              data: {
                bsonType: 'object',
                properties: {
                  content: { bsonType: 'array' },
                  metadata: { bsonType: 'object' },
                  formulas: { bsonType: 'array' }
                }
              },
              state: {
                bsonType: 'object',
                properties: {
                  xp: { bsonType: 'int', minimum: 0 },
                  stage: { bsonType: 'int', minimum: 0 },
                  nextStageXp: { bsonType: 'int', minimum: 0 },
                  prestigeLevel: { bsonType: 'int', minimum: 0 },
                  prestigeMultiplier: { bsonType: 'double', minimum: 1.0 }
                }
              },
              governance: {
                bsonType: 'object',
                properties: {
                  changes: { bsonType: 'array' },
                  approvalCount: { bsonType: 'int' },
                  conflictCount: { bsonType: 'int' },
                  resolutions: { bsonType: 'array' },
                  reputationScore: { bsonType: 'int' }
                }
              },
              evolution: {
                bsonType: 'object',
                properties: {
                  phase: { bsonType: 'int' },
                  completedUpdates: { bsonType: 'int' },
                  failedUpdates: { bsonType: 'int' },
                  adaptationHistory: { bsonType: 'array' }
                }
              },
              gamification: {
                bsonType: 'object',
                properties: {
                  questProgress: { bsonType: 'array' },
                  dailyStreak: { bsonType: 'int' },
                  achievementCount: { bsonType: 'int' },
                  leaderboardRank: { bsonType: 'int' }
                }
              },
              encryption: {
                bsonType: 'object',
                properties: {
                  publicKey: { bsonType: 'string' },
                  keyVersion: { bsonType: 'int' }
                }
              },
              auditLog: {
                bsonType: 'array',
                description: 'Immutable append-only change log'
              },
              version: { bsonType: 'int', description: 'Schema version for migrations' },
              createdAt: { bsonType: 'date' },
              updatedAt: { bsonType: 'date' },
              lastBackupAt: { bsonType: 'date' }
            }
          }
        }
      },

      // ==================== GOVERNANCE (Phase 4) ====================
      changes: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['changeId', 'glyphId', 'type', 'hash', 'timestamp'],
            properties: {
              changeId: { bsonType: 'string' },
              glyphId: { bsonType: 'string' },
              proposerId: { bsonType: 'string' },
              type: { enum: ['data', 'formula', 'governance', 'evolution'] },
              title: { bsonType: 'string' },
              description: { bsonType: 'string' },
              content: { bsonType: 'object' },
              hash: { bsonType: 'string', description: 'SHA-256 hash for integrity' },
              previousHash: { bsonType: 'string', description: 'Previous hash for chain validation' },
              approvals: {
                bsonType: 'object',
                properties: {
                  count: { bsonType: 'int' },
                  approvers: { bsonType: 'array' },
                  threshold: { bsonType: 'int' }
                }
              },
              conflicts: { bsonType: 'array' },
              status: { enum: ['pending', 'approved', 'rejected', 'conflicted', 'resolved'] },
              timestamp: { bsonType: 'date' },
              resolvedAt: { bsonType: 'date' }
            }
          }
        }
      },

      conflicts: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['conflictId', 'change1Id', 'change2Id', 'timestamp'],
            properties: {
              conflictId: { bsonType: 'string' },
              change1Id: { bsonType: 'string' },
              change2Id: { bsonType: 'string' },
              glyphId: { bsonType: 'string' },
              description: { bsonType: 'string' },
              resolution: {
                bsonType: 'object',
                properties: {
                  strategy: { enum: ['merge', 'priority', 'timestamp', 'manual', 'community-vote'] },
                  result: { bsonType: 'object' },
                  communityVotes: { bsonType: 'array' },
                  resolvedAt: { bsonType: 'date' }
                }
              },
              status: { enum: ['unresolved', 'resolved', 'escalated'] },
              timestamp: { bsonType: 'date' }
            }
          }
        }
      },

      // ==================== REAL-TIME DATA (Phase 6) ====================
      realTimeState: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['glyphId', 'timestamp'],
            properties: {
              glyphId: { bsonType: 'string' },
              activeConnections: { bsonType: 'int' },
              lastActivityAt: { bsonType: 'date' },
              temporaryState: { bsonType: 'object' },
              broadcastQueue: { bsonType: 'array' },
              timestamp: { bsonType: 'date' },
              ttl: { bsonType: 'int', description: 'Time-to-live in seconds' }
            }
          }
        }
      },

      // ==================== GAMIFICATION (Phase 8) ====================
      leaderboards: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['leaderboardId', 'type', 'season', 'entries'],
            properties: {
              leaderboardId: { bsonType: 'string' },
              type: { enum: ['xp', 'stage', 'constellation', 'steward', 'conflicts', 'net-worth', 'seasonal', 'guild-xp', 'trading-profit', 'trading-volume'] },
              season: { bsonType: 'int' },
              entries: {
                bsonType: 'array',
                items: {
                  bsonType: 'object',
                  properties: {
                    rank: { bsonType: 'int' },
                    glyphId: { bsonType: 'string' },
                    score: { bsonType: 'long' },
                    tier: { enum: ['diamond', 'platinum', 'gold', 'silver', 'bronze'] },
                    previousRank: { bsonType: 'int' },
                    promoted: { bsonType: 'bool' },
                    demoted: { bsonType: 'bool' },
                    updatedAt: { bsonType: 'date' }
                  }
                }
              },
              lastUpdated: { bsonType: 'date' },
              resetAt: { bsonType: 'date' }
            }
          }
        }
      },

      achievements: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['achievementId', 'playerId', 'unlockedAt'],
            properties: {
              achievementId: { bsonType: 'string' },
              playerId: { bsonType: 'string' },
              achievementName: { bsonType: 'string' },
              category: { enum: ['progression', 'governance', 'social', 'competition', 'economic'] },
              rarity: { enum: ['common', 'rare', 'epic', 'legendary'] },
              points: { bsonType: 'int' },
              progress: { bsonType: 'int' },
              targetProgress: { bsonType: 'int' },
              unlockedAt: { bsonType: 'date' },
              reward: {
                bsonType: 'object',
                properties: {
                  xp: { bsonType: 'int' },
                  cosmetic: { bsonType: 'string' },
                  title: { bsonType: 'string' }
                }
              }
            }
          }
        }
      },

      questProgress: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['progressId', 'playerId', 'questId'],
            properties: {
              progressId: { bsonType: 'string' },
              playerId: { bsonType: 'string' },
              questId: { bsonType: 'string' },
              questType: { enum: ['daily', 'weekly', 'campaign', 'seasonal'] },
              completed: { bsonType: 'bool' },
              completedAt: { bsonType: 'date' },
              progress: { bsonType: 'int' },
              targetProgress: { bsonType: 'int' },
              reward: { bsonType: 'int' },
              streakCount: { bsonType: 'int' },
              streakBonus: { bsonType: 'double' },
              lastCompletedAt: { bsonType: 'date' },
              campaignChapter: { bsonType: 'int' },
              choices: { bsonType: 'array' }
            }
          }
        }
      },

      guilds: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['guildId', 'name', 'leaderGlyphId', 'createdAt'],
            properties: {
              guildId: { bsonType: 'string' },
              name: { bsonType: 'string' },
              description: { bsonType: 'string' },
              leaderGlyphId: { bsonType: 'string' },
              members: {
                bsonType: 'array',
                items: {
                  bsonType: 'object',
                  properties: {
                    glyphId: { bsonType: 'string' },
                    role: { enum: ['leader', 'officer', 'member'] },
                    joinedAt: { bsonType: 'date' },
                    contribution: { bsonType: 'long' },
                    xpContribution: { bsonType: 'long' }
                  }
                }
              },
              perks: {
                bsonType: 'array',
                items: {
                  bsonType: 'object',
                  properties: {
                    name: { bsonType: 'string' },
                    bonus: { bsonType: 'double' },
                    type: { enum: ['xp', 'storage', 'tradeFee'] }
                  }
                }
              },
              treasury: {
                bsonType: 'object',
                properties: {
                  totalXp: { bsonType: 'long' },
                  totalGold: { bsonType: 'long' },
                  contributors: { bsonType: 'array' }
                }
              },
              guildLevel: { bsonType: 'int' },
              guildWars: { bsonType: 'array' },
              createdAt: { bsonType: 'date' },
              disbandedAt: { bsonType: 'date' }
            }
          }
        }
      },

      trades: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['tradeId', 'buyerId', 'sellerId', 'timestamp'],
            properties: {
              tradeId: { bsonType: 'string' },
              buyerId: { bsonType: 'string' },
              sellerId: { bsonType: 'string' },
              items: {
                bsonType: 'array',
                items: {
                  bsonType: 'object',
                  properties: {
                    itemId: { bsonType: 'string' },
                    quantity: { bsonType: 'int' },
                    price: { bsonType: 'long' }
                  }
                }
              },
              totalPrice: { bsonType: 'long' },
              tradeFee: { bsonType: 'long' },
              netProfit: { bsonType: 'long' },
              type: { enum: ['direct', 'auction', 'counter-offer'] },
              status: { enum: ['pending', 'accepted', 'completed', 'cancelled', 'disputed'] },
              counterOffers: { bsonType: 'array' },
              completedAt: { bsonType: 'date' },
              timestamp: { bsonType: 'date' },
              hash: { bsonType: 'string', description: 'Transaction hash for verification' }
            }
          }
        }
      },

      friendships: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['friendshipId', 'glyphId', 'friendId'],
            properties: {
              friendshipId: { bsonType: 'string' },
              glyphId: { bsonType: 'string' },
              friendId: { bsonType: 'string' },
              status: { enum: ['pending', 'active', 'blocked'] },
              createdAt: { bsonType: 'date' },
              bonusApplied: { bsonType: 'bool' },
              lastInteraction: { bsonType: 'date' },
              mutualAchievements: { bsonType: 'int' }
            }
          }
        }
      },

      cosmetics: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['cosmeticId', 'playerId', 'type'],
            properties: {
              cosmeticId: { bsonType: 'string' },
              playerId: { bsonType: 'string' },
              type: { enum: ['skin', 'title', 'badge', 'frame', 'emote'] },
              name: { bsonType: 'string' },
              rarity: { enum: ['common', 'rare', 'epic', 'legendary'] },
              source: { enum: ['achievement', 'seasonal', 'prestige', 'shop', 'event'] },
              equipped: { bsonType: 'bool' },
              equippedSlot: { bsonType: 'string' },
              unlockedAt: { bsonType: 'date' }
            }
          }
        }
      },

      seasonalEvents: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['eventId', 'season', 'theme', 'startDate'],
            properties: {
              eventId: { bsonType: 'string' },
              season: { bsonType: 'int' },
              theme: { bsonType: 'string' },
              multiplier: { bsonType: 'double' },
              startDate: { bsonType: 'date' },
              endDate: { bsonType: 'date' },
              participants: { bsonType: 'array' },
              rewards: {
                bsonType: 'object',
                properties: {
                  cosmetics: { bsonType: 'array' },
                  titles: { bsonType: 'array' }
                }
              }
            }
          }
        }
      },

      // ==================== SECURITY & AUDIT (Phase 2) ====================
      auditTrail: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['auditId', 'glyphId', 'action', 'timestamp'],
            properties: {
              auditId: { bsonType: 'string' },
              glyphId: { bsonType: 'string' },
              actor: { bsonType: 'string' },
              action: { bsonType: 'string' },
              actionType: { enum: ['create', 'update', 'delete', 'approve', 'reject', 'conflict', 'resolve', 'trade', 'achievement'] },
              details: { bsonType: 'object' },
              ipAddress: { bsonType: 'string' },
              userAgent: { bsonType: 'string' },
              timestamp: { bsonType: 'date' },
              immutable: { bsonType: 'bool', description: 'Append-only, never modified' }
            }
          }
        }
      },

      sessions: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['sessionId', 'glyphId', 'token'],
            properties: {
              sessionId: { bsonType: 'string' },
              glyphId: { bsonType: 'string' },
              token: { bsonType: 'string', description: 'JWT token hash' },
              createdAt: { bsonType: 'date' },
              expiresAt: { bsonType: 'date' },
              revokedAt: { bsonType: 'date' },
              ipAddress: { bsonType: 'string' },
              userAgent: { bsonType: 'string' },
              active: { bsonType: 'bool' }
            }
          }
        }
      },

      suspiciousActivity: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['activityId', 'glyphId', 'type', 'timestamp'],
            properties: {
              activityId: { bsonType: 'string' },
              glyphId: { bsonType: 'string' },
              type: { enum: ['xp-anomaly', 'rapid-leveling', 'trade-manipulation', 'duplicate-achievement', 'score-spike', 'bot-behavior'] },
              severity: { enum: ['low', 'medium', 'high', 'critical'] },
              details: { bsonType: 'object' },
              flaggedAt: { bsonType: 'date' },
              investigatedAt: { bsonType: 'date' },
              status: { enum: ['flagged', 'investigating', 'resolved', 'ignored'] },
              action: { enum: ['none', 'warning', 'temporary-suspension', 'permanent-ban'] },
              timestamp: { bsonType: 'date' }
            }
          }
        }
      },

      // ==================== BACKUP METADATA (Phase 2) ====================
      backups: {
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['backupId', 'timestamp', 'type'],
            properties: {
              backupId: { bsonType: 'string' },
              type: { enum: ['hourly-snapshot', 'daily-full', 'real-time-replica', 'point-in-time'] },
              timestamp: { bsonType: 'date' },
              completedAt: { bsonType: 'date' },
              size: { bsonType: 'long', description: 'Backup size in bytes' },
              status: { enum: ['pending', 'completed', 'verified', 'archived'] },
              location: { bsonType: 'string', description: 'Regional backup location' },
              verified: { bsonType: 'bool' },
              verifiedAt: { bsonType: 'date' },
              checksum: { bsonType: 'string', description: 'SHA-256 checksum for integrity' },
              collections: {
                bsonType: 'array',
                items: {
                  bsonType: 'object',
                  properties: {
                    name: { bsonType: 'string' },
                    documentCount: { bsonType: 'long' }
                  }
                }
              },
              restorable: { bsonType: 'bool' }
            }
          }
        }
      }
    };

    for (const [name, config] of Object.entries(collectionDefinitions)) {
      try {
        const collection = await this.db.createCollection(name, config);
        this.collections[name] = collection;
        console.log(`✓ Created collection: ${name}`);
      } catch (error) {
        if (error.codeName === 'NamespaceExists') {
          this.collections[name] = this.db.collection(name);
          console.log(`→ Collection already exists: ${name}`);
        } else {
          throw error;
        }
      }
    }
  }

  /**
   * Create all indexes for performance
   */
  async createIndexes() {
    const indexDefinitions = {
      glyphs: [
        { key: { glyphId: 1 }, unique: true },
        { key: { 'governance.reputationScore': -1 } },
        { key: { 'state.xp': -1 } },
        { key: { 'state.stage': -1 } },
        { key: { 'state.prestigeLevel': -1 } },
        { key: { createdAt: -1 } },
        { key: { updatedAt: -1 } },
        { key: { 'gamification.leaderboardRank': 1 } }
      ],
      changes: [
        { key: { changeId: 1 }, unique: true },
        { key: { glyphId: 1 } },
        { key: { hash: 1 }, unique: true },
        { key: { status: 1 } },
        { key: { timestamp: -1 } },
        { key: { type: 1, timestamp: -1 } }
      ],
      conflicts: [
        { key: { conflictId: 1 }, unique: true },
        { key: { glyphId: 1 } },
        { key: { status: 1 } },
        { key: { timestamp: -1 } }
      ],
      leaderboards: [
        { key: { leaderboardId: 1 }, unique: true },
        { key: { type: 1, season: 1 }, unique: true },
        { key: { 'entries.glyphId': 1 } },
        { key: { 'entries.rank': 1 } }
      ],
      achievements: [
        { key: { achievementId: 1 }, unique: true },
        { key: { playerId: 1 } },
        { key: { category: 1 } },
        { key: { unlockedAt: -1 } }
      ],
      questProgress: [
        { key: { progressId: 1 }, unique: true },
        { key: { playerId: 1 } },
        { key: { questId: 1 } },
        { key: { questType: 1 } }
      ],
      guilds: [
        { key: { guildId: 1 }, unique: true },
        { key: { name: 1 }, unique: true },
        { key: { 'members.glyphId': 1 } },
        { key: { createdAt: -1 } }
      ],
      trades: [
        { key: { tradeId: 1 }, unique: true },
        { key: { buyerId: 1, timestamp: -1 } },
        { key: { sellerId: 1, timestamp: -1 } },
        { key: { status: 1 } },
        { key: { hash: 1 }, unique: true }
      ],
      friendships: [
        { key: { friendshipId: 1 }, unique: true },
        { key: { glyphId: 1, friendId: 1 }, unique: true },
        { key: { status: 1 } }
      ],
      cosmetics: [
        { key: { cosmeticId: 1 }, unique: true },
        { key: { playerId: 1 } },
        { key: { type: 1 } },
        { key: { equipped: 1 } }
      ],
      seasonalEvents: [
        { key: { eventId: 1 }, unique: true },
        { key: { season: 1 }, unique: true },
        { key: { 'participants.glyphId': 1 } }
      ],
      auditTrail: [
        { key: { auditId: 1 }, unique: true },
        { key: { glyphId: 1, timestamp: -1 } },
        { key: { actionType: 1, timestamp: -1 } },
        { key: { timestamp: -1 } }
      ],
      sessions: [
        { key: { sessionId: 1 }, unique: true },
        { key: { glyphId: 1 } },
        { key: { token: 1 }, unique: true },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0 } // TTL index
      ],
      suspiciousActivity: [
        { key: { activityId: 1 }, unique: true },
        { key: { glyphId: 1, timestamp: -1 } },
        { key: { type: 1 } },
        { key: { status: 1 } }
      ],
      backups: [
        { key: { backupId: 1 }, unique: true },
        { key: { timestamp: -1 } },
        { key: { type: 1, timestamp: -1 } },
        { key: { status: 1 } }
      ]
    };

    for (const [collection, indexes] of Object.entries(indexDefinitions)) {
      for (const indexSpec of indexes) {
        try {
          await this.collections[collection].createIndex(indexSpec.key, {
            unique: indexSpec.unique,
            expireAfterSeconds: indexSpec.expireAfterSeconds
          });
        } catch (error) {
          console.log(`→ Index already exists on ${collection}: ${JSON.stringify(indexSpec.key)}`);
        }
      }
    }

    console.log('✓ All indexes created');
  }

  /**
   * Run database migrations
   */
  async runMigrations() {
    const migrations = [
      {
        version: 1,
        name: 'Initial schema setup',
        up: async () => {
          console.log('✓ Migration 1: Initial schema setup (implicit in collection creation)');
        }
      },
      {
        version: 2,
        name: 'Add encryption fields',
        up: async () => {
          await this.collections.glyphs.updateMany({}, {
            $set: { 'encryption.keyVersion': 1 }
          });
          console.log('✓ Migration 2: Add encryption fields');
        }
      },
      {
        version: 3,
        name: 'Add audit trail immutability',
        up: async () => {
          await this.collections.auditTrail.updateMany({}, {
            $set: { immutable: true }
          });
          console.log('✓ Migration 3: Add audit trail immutability');
        }
      }
    ];

    for (const migration of migrations) {
      try {
        await migration.up();
        this.migrations.push(migration);
      } catch (error) {
        console.error(`✗ Migration ${migration.version} failed:`, error);
      }
    }
  }

  /**
   * Get a collection by name
   */
  getCollection(name) {
    return this.collections[name];
  }

  /**
   * Drop all collections (for testing/reset)
   */
  async dropAll() {
    const collectionNames = await this.db.listCollections().toArray();
    for (const collection of collectionNames) {
      await this.db.collection(collection.name).drop();
    }
    console.log('✓ All collections dropped');
  }

  /**
   * Get database statistics
   */
  async getStats() {
    const stats = {};
    for (const [name, collection] of Object.entries(this.collections)) {
      stats[name] = await collection.countDocuments();
    }
    return stats;
  }

  /**
   * Validate collection schema
   */
  async validateCollection(collectionName) {
    try {
      const result = await this.db.validateCollection(collectionName);
      return result;
    } catch (error) {
      console.error(`✗ Validation failed for ${collectionName}:`, error);
      return null;
    }
  }

  /**
   * Backup collection to archive
   */
  async backupCollection(collectionName, timestamp = new Date()) {
    const collection = this.collections[collectionName];
    const backupName = `${collectionName}_backup_${timestamp.getTime()}`;

    const documents = await collection.find({}).toArray();
    const backupCollection = this.db.collection(backupName);

    if (documents.length > 0) {
      await backupCollection.insertMany(documents);
    }

    return {
      backupName,
      documentCount: documents.length,
      timestamp
    };
  }
}

/**
 * Export for use in other modules
 */
module.exports = DatabaseSchema;
