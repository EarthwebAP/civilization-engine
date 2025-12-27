# PHASE 6 PLAN: WebSocket Real-Time Updates

**Status**: Planning
**Date**: 2025-12-27
**Objective**: Implement real-time governance and evolution updates via WebSocket

---

## Overview

Phase 6 adds real-time, bidirectional communication to the LEDONOVA system. Users will see:
- Live governance changes as they happen
- XP awards in real-time with notifications
- Stage-up celebrations immediately
- Approval workflow updates without refresh
- Collaborative conflict resolution
- Network activation playback synchronized

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│              Browser Clients (3+ interfaces)             │
│  glyph_cp.html | glyph_atlas.html | semantic_gravity    │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ WebSocket
                     │ Messages
                     │
┌────────────────────▼────────────────────────────────────┐
│         WebSocket Server (Node.js/Express)              │
│  - Connection management                                │
│  - Message routing                                       │
│  - State synchronization                                │
│  - Broadcast to subscribed clients                       │
└────────────────────┬────────────────────────────────────┘
                     │
         ┌───────────┼───────────┐
         ▼           ▼           ▼
    ┌────────┐ ┌────────┐ ┌────────┐
    │Glyph   │ │Change  │ │Evolution
    │Manager │ │Logger  │ │Monitor
    └────────┘ └────────┘ └────────┘
```

---

## WebSocket Message Types

### 1. **Governance Messages**
- `governance:change` — Change applied to glyph
- `governance:approval` — Approval request status
- `governance:conflict` — Conflict detected
- `governance:resolved` — Conflict resolved
- `governance:access` — Access control updated

### 2. **Evolution Messages**
- `evolution:xp-gained` — XP awarded
- `evolution:stage-up` — Stage progression
- `evolution:feature-unlock` — Feature unlocked
- `evolution:celebration` — Stage-up celebration

### 3. **Interaction Messages**
- `interaction:quest` — Quest completed
- `interaction:daily-draw` — Daily draw claimed
- `interaction:constellation` — Constellation event
- `interaction:activation` — Activation event

### 4. **RBAC Messages**
- `rbac:role-change` — User role changed
- `rbac:permission-update` — Permissions updated
- `rbac:approval-required` — Operation needs approval

### 5. **Network Messages**
- `network:node-updated` — Node data changed
- `network:activation` — Activation event
- `network:constellation` — Constellation formed
- `network:metrics` — Network metrics updated

---

## Implementation Phases

### Phase 6a: WebSocket Infrastructure
**Files to create**:
1. `websocket-server.js` — Node.js/Express WebSocket server
2. `websocket-client.js` — Client-side WebSocket manager
3. `message-router.js` — Message type routing logic
4. `sync-manager.js` — State synchronization
5. `websocket-server.json` — Server configuration

### Phase 6b: Real-Time Governance Updates
**Files to create/update**:
1. `governance-realtime.js` — Real-time governance module
2. Update Phase 5 UIs to listen for governance messages
3. Live change log updates
4. Real-time approval notifications

### Phase 6c: Real-Time Evolution Updates
**Files to create/update**:
1. `evolution-realtime.js` — Real-time evolution module
2. Live XP animations
3. Instant stage-up celebrations
4. Real-time feature unlock
5. Synchronized evolution displays

### Phase 6d: Collaborative Features
**Files to create/update**:
1. `collaborative-conflict.js` — Multi-user conflict resolution
2. `presence-manager.js` — User presence tracking
3. `live-notifications.js` — Real-time notification system
4. Steward approval workflows with live updates

### Phase 6e: Network Synchronization
**Files to create/update**:
1. `network-sync.js` — Network state synchronization
2. Real-time activation playback
3. Live node updates in semantic_gravity_viewer
4. Collaborative constellation formation

### Phase 6f: Testing & Deployment
**Files to create**:
1. `phase-6-realtime-test.js` — Real-time integration tests
2. `PHASE-6-COMPLETE.md` — Completion report

---

## Key Features

### Real-Time Governance
- [ ] XP awards appear instantly
- [ ] Change log updates live
- [ ] Approval notifications push immediately
- [ ] Conflict alerts shown in real-time
- [ ] Integrity score updates without refresh

### Real-Time Evolution
- [ ] XP bar animates on award
- [ ] Stage-up celebrated instantly
- [ ] Features unlock with animation
- [ ] Evolution multipliers shown live
- [ ] Progress synchronized across tabs

### Collaborative Features
- [ ] Multiple stewards review same approval
- [ ] Conflict resolution voting in real-time
- [ ] Presence indicator (who's viewing)
- [ ] Live notifications to affected users
- [ ] Synchronized state across clients

### Network Updates
- [ ] Activation events broadcast
- [ ] Node data updates instantly
- [ ] Constellation formation visible to members
- [ ] Real-time metric calculations
- [ ] Synchronized playback position

---

## Technology Stack

### Server
- **Runtime**: Node.js (v16+)
- **Framework**: Express.js
- **WebSocket**: ws or socket.io
- **Database**: In-memory with localStorage fallback
- **Port**: 3000 (development) / 8080 (production)

### Client
- **Library**: ws (WebSocket API)
- **Message Format**: JSON
- **Fallback**: Long-polling
- **Reconnection**: Auto-reconnect with exponential backoff

---

## Message Format

```json
{
  "id": "msg-uuid",
  "type": "evolution:xp-gained",
  "timestamp": "2025-12-27T12:34:56Z",
  "user": "user-123",
  "glyph": 101,
  "data": {
    "xpAmount": 2,
    "source": "quest-completion",
    "newTotal": 5,
    "stageUp": false
  }
}
```

---

## Connection Flow

1. **Client connects**
   ```
   Client → WebSocket handshake → Server
   ↓
   Server creates connection + session
   ↓
   Client receives: connection:ready
   ```

2. **Subscribe to updates**
   ```
   Client → subscribe:glyph:101 → Server
   ↓
   Server adds to subscription group
   ↓
   Client receives: subscribed:glyph:101
   ```

3. **Event occurs**
   ```
   Server detects: XP awarded
   ↓
   Server broadcasts: evolution:xp-gained
   ↓
   All subscribed clients receive update
   ↓
   UIs update in real-time
   ```

4. **Disconnect**
   ```
   Client disconnects
   ↓
   Server removes from groups
   ↓
   Other clients notified: user:offline
   ```

---

## Development Timeline

| Task | Status | Time |
|------|--------|------|
| WebSocket infrastructure | ⏳ Planning | |
| Real-time governance | ⏳ Planning | |
| Real-time evolution | ⏳ Planning | |
| Collaborative features | ⏳ Planning | |
| Network synchronization | ⏳ Planning | |
| Testing & documentation | ⏳ Planning | |

---

## Success Criteria

- ✅ All 5 message types working
- ✅ <100ms latency for updates
- ✅ Auto-reconnection on disconnect
- ✅ State consistency across clients
- ✅ Approval workflow live updates
- ✅ XP animations in real-time
- ✅ Stage-up celebrations instant
- ✅ All Phase 5 UIs updated
- ✅ 9/9 real-time tests passing
- ✅ Production-ready deployment

---

## Performance Targets

- **Connection time**: <500ms
- **Message latency**: <100ms
- **Update rendering**: <50ms
- **Memory per connection**: <1MB
- **Server capacity**: 1000+ concurrent connections
- **Message throughput**: 1000+ msg/sec

---

## Security Considerations

- ✅ WebSocket authentication (tokens)
- ✅ Message validation on server
- ✅ Role-based message filtering
- ✅ Rate limiting per client
- ✅ Audit logging of all events
- ✅ Encryption for sensitive data
- ✅ CSRF protection

---

## Compatibility

- ✅ Chrome 43+
- ✅ Firefox 48+
- ✅ Safari 10.1+
- ✅ Edge 14+
- ✅ Mobile browsers
- ⚠️ Fallback to long-polling for older browsers

---

## Next Steps

1. Create WebSocket server infrastructure
2. Implement client-side connection manager
3. Build message router and dispatcher
4. Update Phase 5 UIs for real-time updates
5. Implement real-time governance notifications
6. Implement real-time evolution animations
7. Add collaborative approval workflows
8. Test end-to-end real-time flows
9. Optimize performance
10. Document and deploy

---

**Ready to begin Phase 6 implementation.**
