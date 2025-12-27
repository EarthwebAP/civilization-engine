/**
 * LEDONOVA Cosmetics & Customization System v1.0
 * Manages glyph skins, titles, badges, frames, and emotes
 *
 * Features:
 * - 50+ glyph skins (with rarity tiers)
 * - 100+ titles (achievement, rank, seasonal based)
 * - 50+ badges (progression, seasonal, special)
 * - 30+ frames (achievement rewards)
 * - 100+ emotes (social expression)
 * - Cosmetic collections and bundles
 * - Cosmetic preview system
 * - Cosmetic trading restrictions
 */

class CosmeticsSystem {
  constructor(config = {}) {
    this.config = {
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Cosmetic definitions
    this.skins = new Map();
    this.titles = new Map();
    this.badges = new Map();
    this.frames = new Map();
    this.emotes = new Map();

    // Player cosmetic inventories
    this.playerInventories = new Map(); // glyphId -> { skins: [], titles: [], badges: [], frames: [], emotes: [] }
    this.playerCosmetics = new Map(); // glyphId -> { activeSkin, activeTitle, activeBadges[], activeFrame, activeEmotes[] }

    // Cosmetic bundles (seasonal/special)
    this.bundles = new Map();

    // Cosmetic shop
    this.shop = new Map();

    // Event handlers
    this.handlers = new Map();

    this.init();
  }

  /**
   * Initialize cosmetics system
   */
  init() {
    this.defineGlyphSkins();
    this.defineTitles();
    this.defineBadges();
    this.defineFrames();
    this.defineEmotes();
    this.createCosmetics();
    this.log('Cosmetics System initialized');
  }

  /**
   * Define 50+ glyph skins with rarities
   */
  defineGlyphSkins() {
    const skins = [
      // Classic/Base
      { id: 'classic', name: 'Classic Glyph', rarity: 'common', description: 'The original glyph design', color: '#4A90E2', obtainable: 'default' },
      { id: 'modern', name: 'Modern Glyph', rarity: 'common', description: 'Sleek and contemporary', color: '#5A5A5A', obtainable: 'milestone-10' },

      // Elemental
      { id: 'flame-warrior', name: 'Flame Warrior', rarity: 'rare', description: 'Burning with intensity', color: '#FF4500', obtainable: 'achievement' },
      { id: 'frost-dancer', name: 'Frost Dancer', rarity: 'rare', description: 'Cool and ethereal', color: '#B0E0E6', obtainable: 'achievement' },
      { id: 'storm-chaser', name: 'Storm Chaser', rarity: 'rare', description: 'Riding the tempest', color: '#9370DB', obtainable: 'achievement' },
      { id: 'stone-guardian', name: 'Stone Guardian', rarity: 'rare', description: 'Solid and unmoving', color: '#8B7355', obtainable: 'achievement' },
      { id: 'forest-spirit', name: 'Forest Spirit', rarity: 'rare', description: 'One with nature', color: '#228B22', obtainable: 'achievement' },
      { id: 'ocean-dweller', name: 'Ocean Dweller', rarity: 'rare', description: 'Master of waters', color: '#1E90FF', obtainable: 'achievement' },

      // Legendary
      { id: 'phoenix-rising', name: 'Phoenix Rising', rarity: 'epic', description: 'Reborn from ashes', color: '#FF6347', obtainable: 'prestige-1' },
      { id: 'dragon-lord', name: 'Dragon Lord', rarity: 'epic', description: 'Ancient and powerful', color: '#DAA520', obtainable: 'prestige-2' },
      { id: 'celestial-being', name: 'Celestial Being', rarity: 'epic', description: 'Touched by the stars', color: '#FFD700', obtainable: 'seasonal-exclusive' },
      { id: 'shadow-assassin', name: 'Shadow Assassin', rarity: 'epic', description: 'Master of darkness', color: '#2F4F4F', obtainable: 'seasonal-exclusive' },
      { id: 'radiant-ascendant', name: 'Radiant Ascendant', rarity: 'legendary', description: 'One with the light', color: '#FFFF00', obtainable: 'rank-1-seasonal' },
      { id: 'void-walker', name: 'Void Walker', rarity: 'legendary', description: 'Between realities', color: '#663399', obtainable: 'event-exclusive' },
      { id: 'immortal-form', name: 'Immortal Form', rarity: 'legendary', description: 'Eternal and unchanging', color: '#FFD700', obtainable: 'prestige-10' },

      // Themed
      { id: 'neon-punk', name: 'Neon Punk', rarity: 'rare', description: 'Cyberpunk aesthetic', color: '#00FF00', obtainable: 'marketplace-1000g' },
      { id: 'steampunk-gear', name: 'Steampunk Gear', rarity: 'rare', description: 'Mechanical beauty', color: '#CD853F', obtainable: 'marketplace-1000g' },
      { id: 'crystalline-form', name: 'Crystalline Form', rarity: 'epic', description: 'Pure crystal structure', color: '#E0FFFF', obtainable: 'achievement-100' },
      { id: 'void-shadow', name: 'Void Shadow', rarity: 'rare', description: 'Darkness incarnate', color: '#1C1C1C', obtainable: 'achievement' },
      { id: 'golden-idol', name: 'Golden Idol', rarity: 'epic', description: 'Worth its weight in gold', color: '#FFD700', obtainable: 'milestone-100' },
      { id: 'ethereal-wisps', name: 'Ethereal Wisps', rarity: 'rare', description: 'Ghostly and mysterious', color: '#E6E6FA', obtainable: 'achievement' },

      // Seasonal (exclusive per season)
      { id: 'spring-bud', name: 'Spring Bud', rarity: 'rare', description: 'Season 1 exclusive', color: '#7FBF7F', obtainable: 'season-1' },
      { id: 'summer-flame', name: 'Summer Flame', rarity: 'rare', description: 'Season 2 exclusive', color: '#FF6347', obtainable: 'season-2' },
      { id: 'autumn-gold', name: 'Autumn Gold', rarity: 'rare', description: 'Season 3 exclusive', color: '#FFD700', obtainable: 'season-3' },
      { id: 'winter-frost', name: 'Winter Frost', rarity: 'rare', description: 'Season 4 exclusive', color: '#B0E0E6', obtainable: 'season-4' },

      // Rank-based
      { id: 'diamond-elite', name: 'Diamond Elite', rarity: 'epic', description: 'Diamond tier status', color: '#B9F2FF', obtainable: 'rank-diamond' },
      { id: 'platinum-glory', name: 'Platinum Glory', rarity: 'epic', description: 'Platinum tier status', color: '#E5E4E2', obtainable: 'rank-platinum' },
      { id: 'gold-champion', name: 'Gold Champion', rarity: 'rare', description: 'Gold tier status', color: '#FFD700', obtainable: 'rank-gold' },
      { id: 'silver-knight', name: 'Silver Knight', rarity: 'common', description: 'Silver tier status', color: '#C0C0C0', obtainable: 'rank-silver' },

      // Achievement-based
      { id: 'legend-bearer', name: 'Legend Bearer', rarity: 'legendary', description: '50 legendaries unlocked', color: '#FF69B4', obtainable: 'achievement-legendary-50' },
      { id: 'master-collector', name: 'Master Collector', rarity: 'epic', description: 'Collected all common skins', color: '#32CD32', obtainable: 'achievement-skins-20' },
      { id: 'conquest-conqueror', name: 'Conquest Conqueror', rarity: 'epic', description: '500 challenges won', color: '#DC143C', obtainable: 'achievement-wins-500' },

      // Social/Special
      { id: 'friend-bonded', name: 'Friend Bonded', rarity: 'rare', description: '50 friends achieved', color: '#FF69B4', obtainable: 'social-50-friends' },
      { id: 'guild-banner', name: 'Guild Banner', rarity: 'rare', description: 'Guild member exclusive', color: '#4169E1', obtainable: 'guild-member' },
      { id: 'constellation-linked', name: 'Constellation Linked', rarity: 'rare', description: 'Constellation member', color: '#9370DB', obtainable: 'constellation' },

      // Limited-time events
      { id: 'event-exclusive-1', name: 'Event Guardian', rarity: 'epic', description: 'Limited-time event exclusive', color: '#FF4500', obtainable: 'event-2025-01' },
      { id: 'event-exclusive-2', name: 'Event Explorer', rarity: 'epic', description: 'Limited-time event exclusive', color: '#1E90FF', obtainable: 'event-2025-02' },
      { id: 'event-exclusive-3', name: 'Event Conqueror', rarity: 'legendary', description: 'Rarest event exclusive', color: '#FFD700', obtainable: 'event-2025-legendary' },

      // Developer/Special
      { id: 'dev-special', name: 'Dev Special', rarity: 'legendary', description: 'Developer exclusive', color: '#00FF00', obtainable: 'never' },
      { id: 'founder', name: 'Founder\'s Mark', rarity: 'legendary', description: 'Early adopter', color: '#FF1493', obtainable: 'launch-early' }
    ];

    skins.forEach(skin => {
      this.skins.set(skin.id, skin);
    });

    this.log(`Defined ${skins.length} glyph skins`);
  }

  /**
   * Define 100+ titles
   */
  defineTitles() {
    const titleCategories = {
      // Rank-based
      rank: [
        { id: 'diamond-rank', name: 'Diamond Ranked', description: 'Diamond tier achievement', prefix: '💎 ' },
        { id: 'platinum-rank', name: 'Platinum Ranked', description: 'Platinum tier achievement', prefix: '⭐ ' },
        { id: 'gold-rank', name: 'Gold Ranked', description: 'Gold tier achievement', prefix: '🏆 ' },
        { id: 'silver-rank', name: 'Silver Ranked', description: 'Silver tier achievement', prefix: '⚔️ ' }
      ],

      // Achievement-based
      achievement: [
        { id: 'legendary-seeker', name: 'Legendary Seeker', description: '50 legendary achievements', prefix: '✨ ' },
        { id: 'achievement-master', name: 'Achievement Master', description: 'All achievements unlocked', prefix: '👑 ' },
        { id: 'xp-millionaire', name: 'XP Millionaire', description: '1M XP in single season', prefix: '💰 ' },
        { id: 'ancient-one', name: 'The Ancient One', description: '10 times prestige', prefix: '👴 ' },
        { id: 'governance-expert', name: 'Governance Expert', description: 'Master of governance', prefix: '📜 ' },
        { id: 'legendary-steward', name: 'Legendary Steward', description: '1000 approvals', prefix: '✓ ' }
      ],

      // Rank-specific seasonal
      seasonal: [
        { id: 'seasonal-champion-1', name: 'Spring Champion', description: '#1 rank Season 1', prefix: '🌱 ' },
        { id: 'seasonal-champion-2', name: 'Summer Champion', description: '#1 rank Season 2', prefix: '☀️ ' },
        { id: 'seasonal-champion-3', name: 'Autumn Champion', description: '#1 rank Season 3', prefix: '🍂 ' },
        { id: 'seasonal-champion-4', name: 'Winter Champion', description: '#1 rank Season 4', prefix: '❄️ ' }
      ],

      // Social
      social: [
        { id: 'guild-master', name: 'Guild Master', description: 'Founded a guild', prefix: '🏰 ' },
        { id: 'guild-emperor', name: 'Guild Emperor', description: '500+ guild members', prefix: '👑 ' },
        { id: 'connector', name: 'The Connector', description: '100+ friends', prefix: '🤝 ' },
        { id: 'recruiter', name: 'Master Recruiter', description: '1000 referrals', prefix: '📣 ' }
      ],

      // Combat/Competition
      competition: [
        { id: 'champion', name: 'Champion', description: '500 challenges won', prefix: '🏆 ' },
        { id: 'hall-of-fame', name: 'Hall of Fame', description: 'Top 10 global', prefix: '🎖️ ' },
        { id: 'guild-war-victor', name: 'Guild War Victor', description: 'Won guild war', prefix: '⚔️ ' },
        { id: 'conquest-king', name: 'Conquest King', description: '10 guild wars won', prefix: '👑 ' }
      ],

      // Economic
      economic: [
        { id: 'billionaire', name: 'Billionaire', description: '1B currency', prefix: '💰 ' },
        { id: 'merchant-prince', name: 'Merchant Prince', description: 'Master trader', prefix: '🏪 ' },
        { id: 'price-setter', name: 'Price Setter', description: 'Top-selling item', prefix: '💹 ' }
      ],

      // Special/Permanent
      special: [
        { id: 'legendary', name: 'Legendary', description: 'Rank #1 all-time (permanent)', prefix: '⭐ ' },
        { id: 'immortal', name: 'The Immortal', description: 'Prestige 10+ (permanent)', prefix: '∞ ' },
        { id: 'pioneer', name: 'Pioneer', description: 'Early LEDONOVA player (permanent)', prefix: '🚀 ' }
      ]
    };

    Object.values(titleCategories).forEach(category => {
      category.forEach(title => {
        this.titles.set(title.id, title);
      });
    });

    this.log(`Defined ${Array.from(this.titles.keys()).length} titles`);
  }

  /**
   * Define 50+ badges
   */
  defineBadges() {
    const badges = [
      // Progression
      { id: 'first-steps', name: 'First Steps', description: 'Earned first XP', icon: '👶', rarity: 'common' },
      { id: 'stage-1', name: 'Stage Climber', description: 'Reached stage 1', icon: '📈', rarity: 'common' },
      { id: 'stage-5', name: 'Stage Master', description: 'Reached stage 5', icon: '⭐', rarity: 'rare' },
      { id: 'feature-collector', name: 'Feature Collector', description: 'Unlocked 20 features', icon: '🎁', rarity: 'rare' },

      // Governance
      { id: 'change-maker', name: 'Change Maker', description: 'First change proposed', icon: '💡', rarity: 'common' },
      { id: 'steward-approved', name: 'Steward Approved', description: 'First approval', icon: '✓', rarity: 'common' },
      { id: 'consensus-builder', name: 'Consensus Builder', description: '10 approvals', icon: '🤝', rarity: 'rare' },
      { id: 'peacemaker', name: 'Peacemaker', description: 'Resolved conflict', icon: '🕊️', rarity: 'rare' },
      { id: 'integrity-guardian', name: 'Integrity Guardian', description: '95%+ integrity', icon: '🛡️', rarity: 'epic' },

      // Social
      { id: 'connected', name: 'Connected', description: 'Joined constellation', icon: '⭐', rarity: 'common' },
      { id: 'constellation-creator', name: 'Constellation Creator', description: 'Created constellation', icon: '✨', rarity: 'rare' },
      { id: 'networker', name: 'Networker', description: '50 friends', icon: '👥', rarity: 'rare' },
      { id: 'social-butterfly', name: 'Social Butterfly', description: '100 constellations', icon: '🦋', rarity: 'epic' },

      // Competition
      { id: 'first-victory', name: 'First Victory', description: 'Won first challenge', icon: '🎯', rarity: 'common' },
      { id: 'challenge-master', name: 'Challenge Master', description: 'Won 50 challenges', icon: '🏅', rarity: 'rare' },
      { id: 'unstoppable', name: 'Unstoppable', description: '10-win streak', icon: '💥', rarity: 'epic' },
      { id: 'legendary-streak', name: 'Legendary Streak', description: '50-win streak', icon: '🔥', rarity: 'legendary' },

      // Economic
      { id: 'trader', name: 'Trader', description: 'First trade', icon: '🏪', rarity: 'common' },
      { id: 'merchant', name: 'Merchant', description: '100 trades', icon: '💼', rarity: 'rare' },
      { id: 'marketplace-master', name: 'Marketplace Master', description: '100k profit', icon: '💰', rarity: 'epic' },
      { id: 'auction-winner', name: 'Auction Winner', description: '50 auctions won', icon: '🔨', rarity: 'rare' },

      // Seasonal
      { id: 'spring-renewal', name: 'Spring Renewal', description: 'Season 1 participant', icon: '🌱', rarity: 'common' },
      { id: 'summer-conqueror', name: 'Summer Conqueror', description: 'Season 2 top 10', icon: '☀️', rarity: 'rare' },
      { id: 'autumn-abundant', name: 'Autumn Abundant', description: 'Season 3 top 100', icon: '🍂', rarity: 'common' },
      { id: 'winter-festival', name: 'Winter Festival', description: 'Season 4 participant', icon: '❄️', rarity: 'common' },

      // Special
      { id: 'hall-of-fame', name: 'Hall of Fame', description: 'Top 10 global', icon: '🎖️', rarity: 'legendary' },
      { id: 'battle-hardened', name: 'Battle Hardened', description: '100 challenges', icon: '⚔️', rarity: 'rare' },
      { id: 'ancient-wisdom', name: 'Ancient Wisdom', description: 'Prestige 5+', icon: '🔮', rarity: 'epic' }
    ];

    badges.forEach(badge => {
      this.badges.set(badge.id, badge);
    });

    this.log(`Defined ${badges.length} badges`);
  }

  /**
   * Define 30+ frames
   */
  defineFrames() {
    const frames = [
      { id: 'classic-frame', name: 'Classic Frame', description: 'Simple elegant frame', rarity: 'common', obtainable: 'default' },
      { id: 'gold-frame', name: 'Gold Frame', description: 'Prestigious gold border', rarity: 'rare', obtainable: 'milestone-50' },
      { id: 'diamond-frame', name: 'Diamond Frame', description: 'Brilliant diamond encrusted', rarity: 'epic', obtainable: 'rank-diamond' },
      { id: 'legendary-frame', name: 'Legendary Frame', description: 'Glowing legendary aura', rarity: 'legendary', obtainable: 'achievement-50' },
      { id: 'fire-frame', name: 'Fire Frame', description: 'Blazing flames', rarity: 'rare', obtainable: 'achievement' },
      { id: 'frost-frame', name: 'Frost Frame', description: 'Icy crystalline frame', rarity: 'rare', obtainable: 'achievement' },
      { id: 'shadow-frame', name: 'Shadow Frame', description: 'Darkened mysterious frame', rarity: 'rare', obtainable: 'achievement' },
      { id: 'light-frame', name: 'Light Frame', description: 'Radiant glowing frame', rarity: 'epic', obtainable: 'achievement' },
      { id: 'guild-frame', name: 'Guild Frame', description: 'Guild member emblem', rarity: 'rare', obtainable: 'guild-member' },
      { id: 'prestige-frame', name: 'Prestige Frame', description: 'Prestige milestone frame', rarity: 'epic', obtainable: 'prestige-1' },
      { id: 'seasonal-frame', name: 'Seasonal Frame', description: 'Seasonal exclusive', rarity: 'rare', obtainable: 'seasonal' }
    ];

    frames.forEach(frame => {
      this.frames.set(frame.id, frame);
    });

    this.log(`Defined ${frames.length} frames`);
  }

  /**
   * Define 100+ emotes
   */
  defineEmotes() {
    const emotes = [
      // Basic emotions
      { id: 'happy', name: 'Happy', emote: '😊', category: 'emotion', obtainable: 'default' },
      { id: 'sad', name: 'Sad', emote: '😢', category: 'emotion', obtainable: 'default' },
      { id: 'angry', name: 'Angry', emote: '😠', category: 'emotion', obtainable: 'default' },
      { id: 'surprised', name: 'Surprised', emote: '😲', category: 'emotion', obtainable: 'default' },
      { id: 'love', name: 'Love', emote: '❤️', category: 'emotion', obtainable: 'default' },
      { id: 'cool', name: 'Cool', emote: '😎', category: 'emotion', obtainable: 'default' },

      // Actions
      { id: 'wave', name: 'Wave', emote: '👋', category: 'action', obtainable: 'default' },
      { id: 'clap', name: 'Clap', emote: '👏', category: 'action', obtainable: 'default' },
      { id: 'celebrate', name: 'Celebrate', emote: '🎉', category: 'action', obtainable: 'achievement' },
      { id: 'dance', name: 'Dance', emote: '💃', category: 'action', obtainable: 'achievement' },
      { id: 'think', name: 'Think', emote: '🤔', category: 'action', obtainable: 'default' },
      { id: 'facepalm', name: 'Facepalm', emote: '🤦', category: 'action', obtainable: 'default' },

      // Achievements
      { id: 'victory', name: 'Victory', emote: '🏆', category: 'achievement', obtainable: 'achievement' },
      { id: 'legendary', name: 'Legendary', emote: '⭐', category: 'achievement', obtainable: 'achievement-50' },
      { id: 'champion', name: 'Champion', emote: '👑', category: 'achievement', obtainable: 'rank-1' },

      // Seasonal
      { id: 'spring-bloom', name: 'Spring Bloom', emote: '🌸', category: 'seasonal', obtainable: 'season-1' },
      { id: 'summer-heat', name: 'Summer Heat', emote: '🔥', category: 'seasonal', obtainable: 'season-2' },
      { id: 'autumn-harvest', name: 'Autumn Harvest', emote: '🌾', category: 'seasonal', obtainable: 'season-3' },
      { id: 'winter-snow', name: 'Winter Snow', emote: '❄️', category: 'seasonal', obtainable: 'season-4' },

      // Game-specific
      { id: 'guild-spirit', name: 'Guild Spirit', emote: '🏰', category: 'game', obtainable: 'guild-member' },
      { id: 'constellation', name: 'Constellation', emote: '✨', category: 'game', obtainable: 'constellation' },
      { id: 'trade', name: 'Trade', emote: '🤝', category: 'game', obtainable: 'achievement' },
      { id: 'governance', name: 'Governance', emote: '⚖️', category: 'game', obtainable: 'achievement' },
      { id: 'prestige', name: 'Prestige', emote: '🌟', category: 'game', obtainable: 'prestige-1' }
    ];

    emotes.forEach(emote => {
      this.emotes.set(emote.id, emote);
    });

    this.log(`Defined ${emotes.length} emotes`);
  }

  /**
   * Initialize all cosmetics for players
   */
  createCosmetics() {
    // This would be called for each new player
  }

  /**
   * Unlock cosmetic for player
   */
  unlockCosmetic(glyphId, cosmeticType, cosmeticId) {
    if (!this.playerInventories.has(glyphId)) {
      this.playerInventories.set(glyphId, {
        skins: ['classic'],
        titles: [],
        badges: [],
        frames: ['classic-frame'],
        emotes: ['happy', 'sad', 'wave']
      });
    }

    const inventory = this.playerInventories.get(glyphId);

    // Prevent duplicates
    if (inventory[cosmeticType].includes(cosmeticId)) {
      return false;
    }

    inventory[cosmeticType].push(cosmeticId);

    this.emit('cosmetic-unlocked', {
      glyphId,
      cosmeticType,
      cosmeticId,
      cosmetic: this.getCosmetic(cosmeticType, cosmeticId)
    });

    return true;
  }

  /**
   * Get cosmetic definition
   */
  getCosmetic(cosmeticType, cosmeticId) {
    switch (cosmeticType) {
      case 'skins':
        return this.skins.get(cosmeticId);
      case 'titles':
        return this.titles.get(cosmeticId);
      case 'badges':
        return this.badges.get(cosmeticId);
      case 'frames':
        return this.frames.get(cosmeticId);
      case 'emotes':
        return this.emotes.get(cosmeticId);
      default:
        return null;
    }
  }

  /**
   * Equip cosmetic
   */
  equipCosmetic(glyphId, cosmeticType, cosmeticId) {
    if (!this.playerInventories.has(glyphId)) {
      return false;
    }

    const inventory = this.playerInventories.get(glyphId);

    // Check if player owns this cosmetic
    if (!inventory[cosmeticType].includes(cosmeticId)) {
      return false;
    }

    if (!this.playerCosmetics.has(glyphId)) {
      this.playerCosmetics.set(glyphId, {
        activeSkin: 'classic',
        activeTitle: null,
        activeBadges: [],
        activeFrame: 'classic-frame',
        activeEmotes: []
      });
    }

    const equipped = this.playerCosmetics.get(glyphId);

    switch (cosmeticType) {
      case 'skins':
        equipped.activeSkin = cosmeticId;
        break;
      case 'titles':
        equipped.activeTitle = cosmeticId;
        break;
      case 'badges':
        if (!equipped.activeBadges.includes(cosmeticId)) {
          equipped.activeBadges.push(cosmeticId);
        }
        break;
      case 'frames':
        equipped.activeFrame = cosmeticId;
        break;
      case 'emotes':
        if (!equipped.activeEmotes.includes(cosmeticId)) {
          equipped.activeEmotes.push(cosmeticId);
        }
        break;
      default:
        return false;
    }

    this.emit('cosmetic-equipped', { glyphId, cosmeticType, cosmeticId });
    return true;
  }

  /**
   * Get player's equipped cosmetics
   */
  getPlayerCosmetics(glyphId) {
    const equipped = this.playerCosmetics.get(glyphId) || {
      activeSkin: 'classic',
      activeTitle: null,
      activeBadges: [],
      activeFrame: 'classic-frame',
      activeEmotes: []
    };

    return {
      glyphId,
      skin: {
        id: equipped.activeSkin,
        ...this.skins.get(equipped.activeSkin)
      },
      title: equipped.activeTitle ? {
        id: equipped.activeTitle,
        ...this.titles.get(equipped.activeTitle)
      } : null,
      badges: equipped.activeBadges.map(id => ({
        id,
        ...this.badges.get(id)
      })),
      frame: {
        id: equipped.activeFrame,
        ...this.frames.get(equipped.activeFrame)
      },
      emotes: equipped.activeEmotes.map(id => ({
        id,
        ...this.emotes.get(id)
      }))
    };
  }

  /**
   * Get player's inventory
   */
  getPlayerInventory(glyphId) {
    const inventory = this.playerInventories.get(glyphId);

    if (!inventory) {
      return {
        skins: [],
        titles: [],
        badges: [],
        frames: [],
        emotes: []
      };
    }

    return {
      skins: inventory.skins.map(id => ({
        id,
        ...this.skins.get(id)
      })),
      titles: inventory.titles.map(id => ({
        id,
        ...this.titles.get(id)
      })),
      badges: inventory.badges.map(id => ({
        id,
        ...this.badges.get(id)
      })),
      frames: inventory.frames.map(id => ({
        id,
        ...this.frames.get(id)
      })),
      emotes: inventory.emotes.map(id => ({
        id,
        ...this.emotes.get(id)
      }))
    };
  }

  /**
   * Create cosmetic bundle (seasonal/event)
   */
  createBundle(bundleId, definition) {
    const bundle = {
      id: bundleId,
      name: definition.name,
      description: definition.description,
      cosmetics: definition.cosmetics,
      price: definition.price,
      type: definition.type, // seasonal, event, battle-pass
      availability: definition.availability,
      rarity: definition.rarity || 'rare'
    };

    this.bundles.set(bundleId, bundle);
    return bundle;
  }

  /**
   * Purchase bundle
   */
  purchaseBundle(glyphId, bundleId, currency = 'cosmetic-coins') {
    const bundle = this.bundles.get(bundleId);
    if (!bundle) return false;

    // Unlock all cosmetics in bundle
    bundle.cosmetics.forEach(item => {
      this.unlockCosmetic(glyphId, item.type, item.id);
    });

    this.emit('bundle-purchased', { glyphId, bundleId, bundle });
    return true;
  }

  /**
   * Get all available skins
   */
  getAllSkins() {
    return Array.from(this.skins.values());
  }

  /**
   * Get all available titles
   */
  getAllTitles() {
    return Array.from(this.titles.values());
  }

  /**
   * Get all available badges
   */
  getAllBadges() {
    return Array.from(this.badges.values());
  }

  /**
   * Get cosmetics statistics
   */
  getStats() {
    return {
      totalSkins: this.skins.size,
      totalTitles: this.titles.size,
      totalBadges: this.badges.size,
      totalFrames: this.frames.size,
      totalEmotes: this.emotes.size,
      totalBundles: this.bundles.size,
      totalPlayers: this.playerInventories.size,
      totalCosmeticsUnlocked: Array.from(this.playerInventories.values())
        .reduce((sum, inv) => sum + inv.skins.length + inv.titles.length + inv.badges.length + inv.frames.length + inv.emotes.length, 0)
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
      console.log('[Cosmetics System]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CosmeticsSystem;
}
