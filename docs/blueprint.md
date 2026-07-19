# PrivateRewardsBot — Bot specification

**Archetype:** custom

**Voice:** professional and concise — write every user-facing message, button label, error, and empty state in this voice.

A closed-group Telegram bot that distributes redeem codes, manages Instagram follower boost requests, and delivers scheduled trading updates to invited users. Enforces access control, tracks user quotas, and provides admin oversight for redemptions and virtualized rewards.

> This is the complete contract for the bot. Implement EVERY entry point, flow, feature, integration, and edge case below. The completeness review checks the bot against this document after each build pass.

## Primary audience

- private Telegram community members
- non-technical users seeking trading updates and social media boosts

## Success criteria

- Users receive redeem codes with enforced per-user limits
- Instagram boost requests are queued and tracked with admin notifications
- Scheduled trading updates are delivered to group chat

## Entry points

Every feature must be reachable from the bot's command/button surface (button-first; only /start and /help are slash commands).

- **/start** (command, actor: user, command: /start) — Open main menu for invited users
- **Get Redeem Code** (button, actor: user, callback: redeem:start) — Request and redeem limited-use codes
- **Request IG Followers** (button, actor: user, callback: boost:start) — Submit Instagram follower boost requests
- **Trading Updates** (button, actor: user, callback: updates:view) — View scheduled market summaries
- **My Activity** (button, actor: user, callback: activity:view) — Review redemptions, boost status, and quotas
- **/admin** (command, actor: admin, command: /admin) — Access admin controls for user management and content

## Flows

### Onboarding
_Trigger:_ /start

1. Verify user is on invite list
2. Display main menu with available actions

_Data touched:_ User, Invite List

### Redeem Code Distribution
_Trigger:_ redeem:start

1. Check user redemption history
2. Display available code with terms
3. Mark code as redeemed for user
4. Show confirmation and remaining quota

_Data touched:_ Redeem Code, User

### Instagram Boost Request
_Trigger:_ boost:start

1. Collect Instagram handle (optional)
2. Select boost size from presets
3. Validate user quota
4. Enqueue request with status tracking
5. Notify admin for manual handling

_Data touched:_ Boost Request, User

### Trading Update Delivery
_Trigger:_ scheduled event

1. Generate market summary content
2. Post to group chat at configured intervals
3. Allow on-demand requests via button

_Data touched:_ Trading Update

### Admin Management
_Trigger:_ /admin

1. Verify admin privileges
2. Manage invite list
3. Create/edit redeem codes
4. View boost queue
5. Adjust update schedules

_Data touched:_ User, Redeem Code, Boost Request, Trading Update, Invite List

## Data entities

Durable data (must survive a restart) uses the toolkit's persistent store, never in-memory maps.

- **User** _(retention: persistent)_ — Telegram users with access permissions and usage tracking
  - fields: Telegram ID, username, join date, redemption history, boost quota
- **Redeem Code** _(retention: persistent)_ — Limited-use alphanumeric codes with metadata
  - fields: code value, expiry, total uses, issued date, user associations
- **Boost Request** _(retention: persistent)_ — Instagram follower boost requests with status tracking
  - fields: Instagram handle, boost amount, request time, status, admin notes
- **Trading Update** _(retention: persistent)_ — Scheduled market summaries for group distribution
  - fields: title, body, timestamp, attachments, delivery status
- **Invite List** _(retention: persistent)_ — Authorized Telegram IDs with access control
  - fields: Telegram ID, invitation date, status

## Integrations

- **Telegram** (required) — Bot API messaging and group chat integration
Call external APIs against their real contract (correct endpoints, ids, params); credentials from env. Do not fake responses.

## Owner controls

- Manage invite list
- Create/edit redeem codes
- Configure trading update schedules
- View and process boost requests
- Adjust user quotas

## Notifications

- Admin alerts for new redemptions
- Boost request status updates
- Failed/suspicious activity alerts

## Permissions & privacy

- Access restricted to invite list
- No Instagram credential storage
- Activity logs retained for 90 days

## Edge cases

- User exceeds redemption quota
- Invalid code redemption attempts
- Boost request during maintenance window
- Admin chat notification failures

## Required tests

- Redeem code distribution with quota enforcement
- Boost request lifecycle tracking
- Scheduled update delivery verification
- Admin access control validation

## Assumptions

- Default 1 code per user/24h limit
- Boosts handled manually off-platform
- Default trading update schedule (market open/midday/close)
