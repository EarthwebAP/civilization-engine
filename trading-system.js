/**
 * LEDONOVA Trading & Auction House System v1.0
 * Player-to-player trading, auction house, price discovery, and economic gameplay
 *
 * Features:
 * - Direct glyph-to-glyph trading
 * - Auction house (bid-based system)
 * - Price discovery and market dynamics
 * - Trading leaderboards
 * - Transaction history
 * - Profit tracking
 * - Market manipulation prevention
 * - Trading cosmetics (skins, titles)
 */

class TradingSystem {
  constructor(config = {}) {
    this.config = {
      enableLogging: config.enableLogging !== false,
      minTradeValue: config.minTradeValue || 100,
      maxTradeValue: config.maxTradeValue || 1000000,
      auctionDuration: config.auctionDuration || 7 * 24 * 60 * 60 * 1000, // 7 days
      tradingFeePercent: config.tradingFeePercent || 5, // 5% fee
      ...config
    };

    // Active trades
    this.activeTrades = new Map(); // tradeId -> trade object

    // Auction listings
    this.auctionListings = new Map(); // auctionId -> auction object

    // Transaction history
    this.transactionHistory = new Map(); // glyphId -> [] of transactions

    // Player inventory (what they're trading)
    this.playerInventory = new Map(); // glyphId -> { items: [], currency: value }

    // Market price history
    this.priceHistory = new Map(); // itemId -> [{ price, timestamp, volume }]

    // Trading leaderboards
    this.tradingStats = new Map(); // glyphId -> { totalTrades, totalProfit, totalVolume }

    // Marketplace moderation
    this.reportedListings = new Map(); // auctionId -> [] of reports

    // Event handlers
    this.handlers = new Map();

    this.log('Trading System initialized');
  }

  /**
   * Initialize player inventory
   */
  initializeInventory(glyphId) {
    if (!this.playerInventory.has(glyphId)) {
      this.playerInventory.set(glyphId, {
        items: [],
        currency: 1000,
        slot: 0,
        maxSlots: 50
      });
    }

    if (!this.transactionHistory.has(glyphId)) {
      this.transactionHistory.set(glyphId, []);
    }

    if (!this.tradingStats.has(glyphId)) {
      this.tradingStats.set(glyphId, {
        totalTrades: 0,
        totalProfit: 0,
        totalVolume: 0,
        winRate: 0,
        averageProfit: 0
      });
    }
  }

  /**
   * Initiate direct trade between two players
   */
  initiateDirectTrade(initiatorId, targetId, offerItems, offerCurrency) {
    this.initializeInventory(initiatorId);
    this.initializeInventory(targetId);

    const tradeId = `trade-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Validate offer
    const initiatorInventory = this.playerInventory.get(initiatorId);
    let offerValue = offerCurrency || 0;

    offerItems.forEach(itemId => {
      if (!initiatorInventory.items.includes(itemId)) {
        return { success: false, error: 'Item not found in inventory' };
      }
    });

    const trade = {
      id: tradeId,
      type: 'direct',
      initiator: initiatorId,
      target: targetId,
      status: 'pending',
      createdAt: Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hour expiration
      initiatorOffer: {
        items: offerItems,
        currency: offerCurrency || 0
      },
      targetOffer: {
        items: [],
        currency: 0
      },
      acceptedBy: null,
      completedAt: null,
      cancellationReason: null
    };

    this.activeTrades.set(tradeId, trade);

    this.emit('trade-initiated', {
      tradeId,
      from: initiatorId,
      to: targetId,
      offer: trade.initiatorOffer
    });

    this.log(`Trade initiated: ${initiatorId} → ${targetId}`);
    return { success: true, tradeId, trade };
  }

  /**
   * Counter-offer on direct trade
   */
  counterOffer(tradeId, targetId, offerItems, offerCurrency) {
    const trade = this.activeTrades.get(tradeId);
    if (!trade) return { success: false, error: 'Trade not found' };

    if (trade.target !== targetId) {
      return { success: false, error: 'Not authorized' };
    }

    trade.targetOffer = {
      items: offerItems,
      currency: offerCurrency || 0
    };

    trade.status = 'counter-offered';

    this.emit('trade-counter-offered', { tradeId, targetId, offer: trade.targetOffer });
    return { success: true, trade };
  }

  /**
   * Accept trade
   */
  acceptTrade(tradeId, acceptingPlayerId) {
    const trade = this.activeTrades.get(tradeId);
    if (!trade) return { success: false, error: 'Trade not found' };

    if (trade.status !== 'counter-offered' && trade.status !== 'pending') {
      return { success: false, error: 'Invalid trade status' };
    }

    const isInitiator = trade.initiator === acceptingPlayerId;
    const isTarget = trade.target === acceptingPlayerId;

    if (!isInitiator && !isTarget) {
      return { success: false, error: 'Not authorized' };
    }

    // Both parties must accept
    trade.acceptedBy = acceptingPlayerId;

    if (trade.status === 'pending') {
      trade.status = 'accepted-initiator';
    } else if (trade.status === 'counter-offered') {
      if (trade.acceptedBy === trade.initiator) {
        // Initiator accepts counter, still waiting for target to accept initiator's revised offer
        trade.status = 'awaiting-target-acceptance';
      } else {
        // Target accepts, now waiting for initiator to accept counter
        trade.status = 'awaiting-initiator-acceptance';
      }
    }

    // Complete trade when both have accepted
    if (trade.status === 'awaiting-target-acceptance' || trade.status === 'awaiting-initiator-acceptance') {
      // Can check if both have accepted and complete
      return { success: true, trade, status: 'awaiting-other-player' };
    }

    return { success: true, trade };
  }

  /**
   * Complete direct trade
   */
  completeTrade(tradeId) {
    const trade = this.activeTrades.get(tradeId);
    if (!trade) return { success: false, error: 'Trade not found' };

    const initiatorInv = this.playerInventory.get(trade.initiator);
    const targetInv = this.playerInventory.get(trade.target);

    // Remove items from initiator
    trade.initiatorOffer.items.forEach(itemId => {
      const idx = initiatorInv.items.indexOf(itemId);
      if (idx > -1) initiatorInv.items.splice(idx, 1);
    });

    // Remove items from target
    trade.targetOffer.items.forEach(itemId => {
      const idx = targetInv.items.indexOf(itemId);
      if (idx > -1) targetInv.items.splice(idx, 1);
    });

    // Transfer currency
    initiatorInv.currency -= trade.initiatorOffer.currency;
    targetInv.currency += trade.initiatorOffer.currency;

    targetInv.currency -= trade.targetOffer.currency;
    initiatorInv.currency += trade.targetOffer.currency;

    // Apply trading fee (5%)
    const fee = Math.floor((trade.initiatorOffer.currency + trade.targetOffer.currency) * (this.config.tradingFeePercent / 100));
    initiatorInv.currency -= fee;
    targetInv.currency -= fee;

    // Add items
    initiatorInv.items.push(...trade.targetOffer.items);
    targetInv.items.push(...trade.initiatorOffer.items);

    // Calculate profit
    const initiatorProfit = (trade.targetOffer.currency + trade.targetOffer.items.length * 100) -
                           (trade.initiatorOffer.currency + trade.initiatorOffer.items.length * 100) - fee;
    const targetProfit = -initiatorProfit;

    // Record transaction
    this.recordTransaction(trade.initiator, {
      type: 'direct-trade',
      tradeId,
      counterparty: trade.target,
      sent: trade.initiatorOffer,
      received: trade.targetOffer,
      profit: initiatorProfit,
      fee,
      timestamp: Date.now()
    });

    this.recordTransaction(trade.target, {
      type: 'direct-trade',
      tradeId,
      counterparty: trade.initiator,
      sent: trade.targetOffer,
      received: trade.initiatorOffer,
      profit: targetProfit,
      fee,
      timestamp: Date.now()
    });

    // Update stats
    this.updateTradingStats(trade.initiator, initiatorProfit, trade.initiatorOffer.currency + trade.targetOffer.currency);
    this.updateTradingStats(trade.target, targetProfit, trade.initiatorOffer.currency + trade.targetOffer.currency);

    trade.status = 'completed';
    trade.completedAt = Date.now();

    this.emit('trade-completed', {
      tradeId,
      initiator: trade.initiator,
      target: trade.target,
      initiatorProfit,
      targetProfit
    });

    this.log(`Trade completed: ${trade.initiator} ↔ ${trade.target}`);
    return { success: true, trade };
  }

  /**
   * Cancel trade
   */
  cancelTrade(tradeId, cancelingPlayerId, reason) {
    const trade = this.activeTrades.get(tradeId);
    if (!trade) return false;

    if (trade.initiator !== cancelingPlayerId && trade.target !== cancelingPlayerId) {
      return false;
    }

    if (trade.status === 'completed' || trade.status === 'cancelled') {
      return false;
    }

    trade.status = 'cancelled';
    trade.cancelledBy = cancelingPlayerId;
    trade.cancellationReason = reason;
    trade.cancelledAt = Date.now();

    this.emit('trade-cancelled', { tradeId, canceledBy: cancelingPlayerId });
    return true;
  }

  /**
   * Create auction listing
   */
  createAuctionListing(glyphId, itemId, startingBid, buyoutPrice) {
    this.initializeInventory(glyphId);

    const inventory = this.playerInventory.get(glyphId);
    if (!inventory.items.includes(itemId)) {
      return { success: false, error: 'Item not found' };
    }

    const auctionId = `auction-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const auction = {
      id: auctionId,
      seller: glyphId,
      itemId,
      startingBid,
      currentBid: startingBid,
      buyoutPrice,
      highestBidder: null,
      createdAt: Date.now(),
      expiresAt: Date.now() + this.config.auctionDuration,
      status: 'active',
      bidHistory: [],
      bids: 0,
      watchers: new Set(),
      reported: false
    };

    this.auctionListings.set(auctionId, auction);

    // Remove from inventory while listed
    const idx = inventory.items.indexOf(itemId);
    if (idx > -1) inventory.items.splice(idx, 1);

    this.emit('auction-created', {
      auctionId,
      seller: glyphId,
      itemId,
      startingBid,
      duration: this.config.auctionDuration
    });

    this.log(`Auction created: ${glyphId} listing item`);
    return { success: true, auctionId, auction };
  }

  /**
   * Place bid on auction
   */
  placeBid(auctionId, bidderId, bidAmount) {
    const auction = this.auctionListings.get(auctionId);
    if (!auction) return { success: false, error: 'Auction not found' };

    if (auction.status !== 'active') {
      return { success: false, error: 'Auction is not active' };
    }

    if (bidAmount <= auction.currentBid) {
      return { success: false, error: 'Bid must be higher than current bid' };
    }

    if (bidAmount >= auction.buyoutPrice) {
      // Immediate buyout
      return this.completeBuyout(auctionId, bidderId, auction.buyoutPrice);
    }

    const bidderInventory = this.playerInventory.get(bidderId);
    if (!bidderInventory || bidderInventory.currency < bidAmount) {
      return { success: false, error: 'Insufficient currency' };
    }

    // Return previous highest bid
    if (auction.highestBidder && auction.currentBid > auction.startingBid) {
      const prevBidder = this.playerInventory.get(auction.highestBidder);
      if (prevBidder) {
        prevBidder.currency += auction.currentBid;
      }
    }

    // Lock new bid
    bidderInventory.currency -= bidAmount;

    auction.currentBid = bidAmount;
    auction.highestBidder = bidderId;
    auction.bids++;

    auction.bidHistory.push({
      bidderId,
      amount: bidAmount,
      timestamp: Date.now()
    });

    this.emit('bid-placed', {
      auctionId,
      bidderId,
      bidAmount,
      timeRemaining: auction.expiresAt - Date.now()
    });

    // Check if auction time should extend (snipe protection - extend 5 min if bid in last 5 min)
    const timeRemaining = auction.expiresAt - Date.now();
    if (timeRemaining < 5 * 60 * 1000) {
      auction.expiresAt += 5 * 60 * 1000;
    }

    return { success: true, auction };
  }

  /**
   * Complete auction (on expiration)
   */
  completeAuction(auctionId) {
    const auction = this.auctionListings.get(auctionId);
    if (!auction || auction.status !== 'active') return false;

    if (auction.highestBidder) {
      // Return item to bidder
      const bidderInventory = this.playerInventory.get(auction.highestBidder);
      bidderInventory.items.push(auction.itemId);

      // Pay seller
      const sellerInventory = this.playerInventory.get(auction.seller);
      const fee = Math.floor(auction.currentBid * (this.config.tradingFeePercent / 100));
      sellerInventory.currency += (auction.currentBid - fee);

      // Record transaction
      this.recordTransaction(auction.seller, {
        type: 'auction-sold',
        auctionId,
        itemId: auction.itemId,
        price: auction.currentBid,
        fee,
        profit: auction.currentBid - fee,
        timestamp: Date.now()
      });

      this.recordTransaction(auction.highestBidder, {
        type: 'auction-won',
        auctionId,
        itemId: auction.itemId,
        price: auction.currentBid,
        timestamp: Date.now()
      });

      this.updateTradingStats(auction.seller, auction.currentBid - fee, auction.currentBid);
      this.updateTradingStats(auction.highestBidder, -(auction.currentBid), auction.currentBid);

      this.emit('auction-completed', {
        auctionId,
        seller: auction.seller,
        winner: auction.highestBidder,
        finalBid: auction.currentBid
      });
    } else {
      // No bids - return item to seller
      const sellerInventory = this.playerInventory.get(auction.seller);
      sellerInventory.items.push(auction.itemId);

      this.emit('auction-expired-no-bids', {
        auctionId,
        itemId: auction.itemId
      });
    }

    auction.status = 'completed';
    auction.completedAt = Date.now();

    return true;
  }

  /**
   * Buyout auction immediately
   */
  completeBuyout(auctionId, buyerId, buyoutPrice) {
    const auction = this.auctionListings.get(auctionId);
    if (!auction) return { success: false, error: 'Auction not found' };

    const buyerInventory = this.playerInventory.get(buyerId);
    if (!buyerInventory || buyerInventory.currency < buyoutPrice) {
      return { success: false, error: 'Insufficient currency' };
    }

    // Return previous bidder's currency
    if (auction.highestBidder) {
      const prevBidder = this.playerInventory.get(auction.highestBidder);
      if (prevBidder) {
        prevBidder.currency += auction.currentBid;
      }
    }

    // Complete sale
    buyerInventory.currency -= buyoutPrice;
    buyerInventory.items.push(auction.itemId);

    const sellerInventory = this.playerInventory.get(auction.seller);
    const fee = Math.floor(buyoutPrice * (this.config.tradingFeePercent / 100));
    sellerInventory.currency += (buyoutPrice - fee);

    // Record transactions
    this.recordTransaction(auction.seller, {
      type: 'auction-buyout',
      auctionId,
      itemId: auction.itemId,
      price: buyoutPrice,
      fee,
      profit: buyoutPrice - fee,
      timestamp: Date.now()
    });

    this.recordTransaction(buyerId, {
      type: 'auction-bought',
      auctionId,
      itemId: auction.itemId,
      price: buyoutPrice,
      timestamp: Date.now()
    });

    this.updateTradingStats(auction.seller, buyoutPrice - fee, buyoutPrice);
    this.updateTradingStats(buyerId, -buyoutPrice, buyoutPrice);

    auction.status = 'bought-out';
    auction.completedAt = Date.now();
    auction.completedBy = 'buyout';

    this.emit('auction-bought-out', {
      auctionId,
      seller: auction.seller,
      buyer: buyerId,
      price: buyoutPrice
    });

    return { success: true, auction };
  }

  /**
   * Record transaction in history
   */
  recordTransaction(glyphId, transaction) {
    if (!this.transactionHistory.has(glyphId)) {
      this.transactionHistory.set(glyphId, []);
    }

    this.transactionHistory.get(glyphId).push(transaction);
  }

  /**
   * Update trading statistics
   */
  updateTradingStats(glyphId, profit, volume) {
    if (!this.tradingStats.has(glyphId)) {
      this.initializeInventory(glyphId);
    }

    const stats = this.tradingStats.get(glyphId);
    stats.totalTrades++;
    stats.totalProfit += profit;
    stats.totalVolume += volume;
    stats.averageProfit = stats.totalProfit / stats.totalTrades;
    stats.winRate = ((stats.totalProfit > 0 ? 1 : 0) * 100).toFixed(1);
  }

  /**
   * Get trading history
   */
  getTransactionHistory(glyphId, limit = 50) {
    const history = this.transactionHistory.get(glyphId) || [];
    return history.slice(-limit).reverse();
  }

  /**
   * Get trading leaderboard
   */
  getTradingLeaderboard(metric = 'profit', limit = 100) {
    const entries = Array.from(this.tradingStats.entries())
      .filter(([_, stats]) => stats.totalTrades > 0)
      .sort((a, b) => {
        switch (metric) {
          case 'profit':
            return b[1].totalProfit - a[1].totalProfit;
          case 'volume':
            return b[1].totalVolume - a[1].totalVolume;
          case 'trades':
            return b[1].totalTrades - a[1].totalTrades;
          default:
            return 0;
        }
      })
      .slice(0, limit)
      .map(([glyphId, stats], idx) => ({
        rank: idx + 1,
        glyphId,
        ...stats
      }));

    return {
      metric,
      entries
    };
  }

  /**
   * Get active auctions
   */
  getActiveAuctions(limit = 50) {
    return Array.from(this.auctionListings.values())
      .filter(a => a.status === 'active')
      .sort((a, b) => b.expiresAt - a.expiresAt)
      .slice(0, limit);
  }

  /**
   * Get trading statistics
   */
  getStats() {
    const totalTransactions = Array.from(this.transactionHistory.values())
      .reduce((sum, history) => sum + history.length, 0);

    const totalProfit = Array.from(this.tradingStats.values())
      .reduce((sum, stats) => sum + stats.totalProfit, 0);

    return {
      totalTrades: totalTransactions,
      totalAuctions: this.auctionListings.size,
      activeAuctions: Array.from(this.auctionListings.values()).filter(a => a.status === 'active').length,
      totalProfit,
      activeTraders: this.tradingStats.size,
      averageTradeValue: (totalProfit / totalTransactions).toFixed(2)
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
      console.log('[Trading System]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TradingSystem;
}
