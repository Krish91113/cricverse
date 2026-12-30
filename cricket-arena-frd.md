# Cricket Arena --- Functional Requirements Document (FRD)

**Document version:** 1.0\
**Date:** 30 December 2026\
**Status:** Initial product requirements baseline\
**Product type:** Browser-based, real-time multiplayer cricket gaming
platform\
**Initial operating constraint:** Use free plans, free/open-source
software and locally runnable tools wherever practical. Do not require
paid subscriptions or paid APIs for the MVP.

------------------------------------------------------------------------

## 1. Executive Summary

Cricket Arena is a browser-based multiplayer platform where friends
create private rooms, invite other players and compete in cricket-themed
games. The platform begins with two core games:

1.  **Cricket Name Chain** --- a turn-based cricket-player name-chain
    game inspired by Antakshari.
2.  **IPL Auction Arena** --- a live multiplayer cricket auction
    simulator in which participants build squads using a virtual purse.

The platform will share one account system, room/lobby system, real-time
communication layer, player profiles, match history and leaderboard
framework. Each game will implement its own rules on top of the shared
multiplayer foundation.

The first release should prioritize a reliable, playable web experience
over advanced graphics, 3D environments, voice chat or a large
collection of games.

### Product vision

Create a fun, competitive place for cricket fans to play with friends,
host private matches, earn points and return for rematches.

### MVP recommendation

Build the common platform foundation and Cricket Name Chain first. Add
the IPL Auction Arena after room management, real-time events,
reconnection and server-authoritative game state have been tested.

------------------------------------------------------------------------

## 2. Goals and Non-Goals

### 2.1 Product goals

-   Let a user create a private multiplayer room and share a room code
    or link.
-   Let friends join a room without complex setup.
-   Support real-time multiplayer gameplay in modern desktop and mobile
    browsers.
-   Prevent invalid, duplicate or out-of-turn submissions.
-   Keep scores, timers, turns, auction bids and results authoritative
    on the server.
-   Provide clear game rules and configurable room settings.
-   Save completed match results and show player history.
-   Keep the initial system affordable by using free tiers and
    open-source software.
-   Make it straightforward to add future cricket games without
    rebuilding the platform foundation.

### 2.2 Non-goals for the first release

The MVP will not require:

-   Native iOS or Android applications.
-   Real-money wagering, entry fees or cash prizes.
-   Paid subscriptions or premium memberships.
-   Voice chat or video chat.
-   A 3D auction room.
-   Public matchmaking at large scale.
-   Complex AI opponents.
-   Official IPL branding, team logos or player photographs without
    appropriate rights.
-   A paid third-party cricket data API.
-   A microservices architecture.

------------------------------------------------------------------------

## 3. Target Users and Roles

### 3.1 User types

  -----------------------------------------------------------------------
  User type                           Description
  ----------------------------------- -----------------------------------
  Guest / visitor                     Can view the landing page and
                                      public information.

  Registered user                     Can create rooms, join rooms, play
                                      games and view their profile.

  Room host                           Creates a room, selects a game and
                                      settings, starts the match and
                                      manages the lobby.

  Player                              Participates in a match and submits
                                      answers or bids.

  Spectator                           Can view a match if spectator mode
                                      is enabled; not required for MVP.

  Platform administrator              Manages game data, player database,
                                      reported issues and platform
                                      configuration.
  -----------------------------------------------------------------------

### 3.2 Permissions

-   The room host can change room settings before a match begins.
-   Only the host can start a match, unless host transfer is
    implemented.
-   A player can only submit actions for their own seat.
-   A player cannot change another player's score, turn, team or bid.
-   Administrators can manage the cricket-player master data and
    platform-level settings.
-   A disconnected host should not permanently block a room; host
    reassignment should be supported in a later MVP iteration.

------------------------------------------------------------------------

## 4. Product Scope and Release Priorities

### 4.1 MVP scope

**Platform foundation** - Landing page and game lobby. - Registration
and login. - User profile and display name. - Create room, join by code
and leave room. - Room lobby and player list. - Host settings and ready
status. - Real-time events. - Reconnection handling. - Match start, end
and result screens.

**Cricket Name Chain** - Round-robin turns. - Required starting-letter
rule. - Cricket-player name validation. - Alias and spelling
normalization. - Duplicate prevention. - Server-controlled timer. -
Configurable scoring and elimination. - Match history and winner
calculation.

**IPL Auction Arena** - Private auction room. - Franchise selection. -
Virtual purse. - Player lots and bidding. - Bid increments and
countdown. - Squad constraints and purse protection. - Unsold and
accelerated rounds. - Playing XI selection and team scoring.

### 4.2 Later releases

-   Cricket Quiz Battle.
-   Guess the Cricketer.
-   Cricket Wordle.
-   Build Your Playing XI challenge.
-   Friends and friend challenges.
-   XP, levels, achievements and daily challenges.
-   Tournaments and multi-round competitions.
-   Spectator mode.
-   AI auction bidders.
-   Voice chat.
-   2.5D or 3D auction table.
-   Native mobile applications.

------------------------------------------------------------------------

## 5. User Journeys

### 5.1 Create and play a private game

1.  User opens Cricket Arena.
2.  User signs in or creates an account.
3.  User selects a game from the lobby.
4.  User selects **Create Room**.
5.  User chooses room settings, such as player limit and game rules.
6.  System creates a unique room code and shareable invite link.
7.  Friends open the link or enter the room code.
8.  Joined players appear in the lobby in real time.
9.  Players mark themselves ready.
10. Host starts the game when the minimum player requirement is met.
11. Server initializes the match and broadcasts the game state.
12. Players compete.
13. Server calculates the final result.
14. Results are displayed and saved.
15. Players can return to the lobby or start a rematch.

### 5.2 Join an existing room

1.  User signs in.
2.  User enters a valid room code or opens an invitation link.
3.  Server checks that the room exists, is joinable and has capacity.
4.  User is added to the room.
5.  Existing players receive a player-joined event.
6.  New user receives the current lobby state.
7.  User selects ready when prepared.

### 5.3 Reconnect after a network interruption

1.  Client detects that the socket connection has been lost.
2.  Client attempts to reconnect using the authenticated session.
3.  Server verifies that the user belongs to the room and match.
4.  Server sends the latest authoritative game snapshot.
5.  Client restores the current screen and timer display.
6.  Player resumes when eligible; a submission already accepted by the
    server must not be applied again.

------------------------------------------------------------------------

## 6. Shared Platform Functional Requirements

Priority labels: **P0** = required for MVP, **P1** = desirable soon
after MVP, **P2** = later enhancement.

### 6.1 Authentication and profile

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  AUTH-001                Users shall be able to  P0
                          register and sign in.   

  AUTH-002                Users shall have a      P0
                          unique internal user    
                          ID.                     

  AUTH-003                Users shall set a       P0
                          display name.           

  AUTH-004                Users shall be able to  P0
                          sign out.               

  AUTH-005                Users shall be able to  P1
                          edit their display name 
                          and avatar.             

  AUTH-006                The system shall        P0
                          prevent unauthorized    
                          users from accessing    
                          protected room actions. 

  AUTH-007                The system shall        P0
                          support a free          
                          authentication option   
                          without a mandatory     
                          paid identity provider. 
  -----------------------------------------------------------------------

### 6.2 Room management

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  ROOM-001                A registered user shall P0
                          be able to create a     
                          room.                   

  ROOM-002                Every room shall have a P0
                          unique, hard-to-guess   
                          room code.              

  ROOM-003                The system shall        P0
                          provide a shareable     
                          room invitation URL.    

  ROOM-004                A user shall be able to P0
                          join using a room code. 

  ROOM-005                The room shall enforce  P0
                          its configured player   
                          limit.                  

  ROOM-006                The room shall show     P0
                          joined players and      
                          their connection/ready  
                          status.                 

  ROOM-007                The host shall be able  P0
                          to configure game       
                          settings before         
                          starting.               

  ROOM-008                The host shall be able  P1
                          to remove a player from 
                          the lobby.              

  ROOM-009                A player shall be able  P0
                          to leave a room.        

  ROOM-010                The system shall reject P0
                          joins after a room is   
                          locked or a match has   
                          started, unless         
                          rejoining an existing   
                          seat.                   

  ROOM-011                The system shall expire P1
                          abandoned waiting rooms 
                          after a configurable    
                          period.                 

  ROOM-012                The system shall        P1
                          support rematches using 
                          the previous room's     
                          participants and        
                          settings.               
  -----------------------------------------------------------------------

### 6.3 Lobby and readiness

-   The lobby shall show room code, game name, host, player list and
    available settings.
-   Each player shall be able to toggle Ready / Not Ready.
-   The host shall see whether the minimum player requirement is met.
-   The host shall not be able to start while required settings are
    invalid.
-   A new player shall not join after the host locks the room.
-   The server, not the browser, shall determine whether the match can
    start.

### 6.4 Shared game lifecycle

Every game shall support these states:

`WAITING → STARTING → IN_PROGRESS → COMPLETED`

Additional states may include `PAUSED`, `CANCELLED` and `ABANDONED`.

-   Only valid state transitions shall be accepted.
-   The server shall create a match ID at game start.
-   The server shall persist the final result.
-   A completed match shall not accept gameplay actions.
-   The client shall receive an authoritative state snapshot after
    joining or reconnecting.

### 6.5 Shared scoring and results

-   Each game shall own its scoring rules.
-   The shared platform shall store player scores and match outcomes in
    a consistent format.
-   Results shall show player, score, rank and outcome.
-   Ties shall be handled by game-specific tie-break rules.
-   Match results shall be saved after completion.
-   The system shall prevent duplicate score application from repeated
    network messages.

------------------------------------------------------------------------

## 7. Game 1 --- Cricket Name Chain

### 7.1 Overview

Cricket Name Chain is a multiplayer, turn-based game inspired by
Antakshari. Players must name a real cricketer whose name begins with
the required letter. The next required letter is derived from the last
alphabet of the accepted name.

Example:

-   Accepted name: **Rohit Sharma**
-   Last alphabet: **A**
-   Next player must submit a cricketer whose name starts with **A**.
-   Example valid answer: **AB de Villiers**
-   Next required letter becomes **S**, based on the final alphabet of
    the normalized accepted name.

The product must define one consistent normalization rule for
punctuation, spaces and suffixes before launch. The example above uses
the final alphabet of the player's display name, ignoring spaces and
punctuation.

### 7.2 Game setup

The host shall be able to configure:

  Setting                                      Default Allowed / notes
  -------------------- ------------------------------- -----------------------------------------
  Minimum players                                    2 Must be at least 2
  Maximum players                                   10 Configurable within platform room limit
  Initial turn timer                        60 seconds 60, 90 or 120 seconds
  Later-turn timer                          45 seconds 30, 45 or 60 seconds
  Warning threshold                         10 seconds Configurable
  Game mode                                      Lives Survival, Lives or Points
  Starting player                               Random Host-selected option may be added later
  Player pool                Approved cricket database Admin-managed
  Duplicate policy       No duplicate player per match Mandatory

The system shall randomly select the first player unless the host
chooses another supported method.

### 7.3 Turn order

-   The server shall create a fixed round-robin order when the match
    starts.
-   Each active player shall receive a turn in sequence.
-   A player shall only be able to submit during their own turn.
-   When a valid answer is accepted, the next active player receives the
    turn.
-   Eliminated players shall be skipped.
-   The server shall decide turn changes; clients shall not advance
    turns locally.
-   If only one active player remains in Survival or Lives mode, that
    player wins.

### 7.4 Answer submission and validation

A submitted answer must pass all checks below:

1.  It is submitted by the player whose turn is active.
2.  The match is in progress.
3.  The submission arrives before the server-side deadline.
4.  The entered text can be normalized.
5.  The normalized name matches an approved cricket-player record or
    alias.
6.  The player's canonical starting letter matches the required letter.
7.  The canonical player ID has not already been used in this match.
8.  The submission has not already been processed.

If all checks pass, the answer is accepted and the player ID is added to
the match's used-player set.

If validation fails, the server shall return a clear reason, apply the
configured penalty and decide whether the same player keeps the turn or
loses the turn. The default recommended rule is: an invalid answer ends
the current turn and applies a penalty. The exact rule must be
configurable before a match starts.

### 7.5 Name normalization and aliases

The system shall support a canonical player record and multiple aliases.

Examples that should resolve to the same canonical player:

-   `AB de Villiers`
-   `A.B. de Villiers`
-   `AB De Villiers`

Normalization should: - Trim leading and trailing whitespace. - Collapse
repeated spaces. - Ignore case. - Normalize common punctuation. - Match
approved aliases to one canonical player ID. - Preserve a canonical
display name for the match history.

The system must not accept arbitrary fuzzy matches as valid answers by
default. Fuzzy suggestions may be shown to the player, but acceptance
must be based on an approved canonical record or alias.

### 7.6 Wrong-name and duplicate handling

  -----------------------------------------------------------------------
  Failure                             Default result
  ----------------------------------- -----------------------------------
  Name not in approved database       Invalid answer

  Wrong starting letter               Invalid answer

  Duplicate canonical player ID       Duplicate answer

  Empty submission                    Reject without consuming turn
                                      unless deadline expires

  Submission by wrong player          Reject

  Submission after deadline           Reject as timeout

  Repeated network submission         Process once using an idempotency
                                      key
  -----------------------------------------------------------------------

A duplicate must be detected by canonical player ID, not raw text. This
prevents punctuation and spelling variants from bypassing duplicate
prevention.

### 7.7 Scoring

Recommended default points:

  Event                                                    Points
  ---------------------------------------------------- ----------
  Valid answer                                                +10
  Valid answer submitted within first 5 seconds          +3 bonus
  Invalid / unrecognized name                                  -5
  Duplicate player                                             -5
  Wrong starting letter                                        -5
  Timeout                                                     -10
  Three consecutive valid answers by the same player     +5 bonus

Scoring settings should be stored with the match so results can be
reproduced. A room host may customize scoring in a later iteration.

### 7.8 Game modes

**Survival** - A player is eliminated after one timeout or invalid
answer. - The last remaining player wins.

**Lives (recommended default)** - Each player starts with three lives. -
Invalid answers, duplicates and timeouts remove one life. - A player is
eliminated when lives reach zero. - The last active player wins. - If
the game reaches a configured turn or time limit, the highest score
wins, with remaining lives as a tie-breaker.

**Points** - No elimination. - Players earn and lose points. - The match
ends after a configured number of rounds or time limit. - Highest score
wins.

### 7.9 Timer requirements

-   The server shall create an absolute deadline for each turn.
-   The client shall display a countdown based on the deadline.
-   The server shall independently enforce the deadline.
-   The server shall broadcast timer start and turn-change events.
-   A client clock must never be trusted to determine a timeout.
-   The UI shall show a warning when the remaining time reaches the
    configured threshold.
-   On timeout, the server shall apply the configured penalty and
    advance or eliminate the player according to game mode.
-   Reconnecting clients shall receive the original active deadline, not
    a fresh timer.

### 7.10 Name Chain user interface

The game screen shall show: - Match name and room code. - Current
round. - Current player's name and avatar. - Required starting letter. -
Last accepted cricketer. - Countdown timer. - Answer input and submit
action. - Player list with score, lives and active/eliminated status. -
Recent accepted answers. - Clear validation feedback. - Connection
status. - Match rules accessible during play.

The input shall support keyboard submission and mobile touch controls.
The UI shall prevent accidental multiple submissions while a request is
pending.

### 7.11 Match completion

The match ends when: - One player remains in Survival or Lives mode. -
The configured turn/round limit is reached. - The configured time limit
is reached. - The host cancels the match, subject to cancellation rules.

The result screen shall show: - Winner. - Final scores. - Player
rankings. - Valid answers per player. - Invalid answers and timeouts. -
Lives remaining, where applicable. - Full accepted-name sequence. -
Rematch action.

------------------------------------------------------------------------

## 8. Game 2 --- IPL Auction Arena

### 8.1 Overview

Ten participants join a virtual auction room. Each participant selects a
unique franchise and bids against other participants using a virtual
purse. An auctioneer presents players one by one. At the end, each
participant selects a playing XI and the system scores the squad.

The game uses virtual currency only. It must not include real-money
betting, cash-out or paid entry for the MVP.

### 8.2 Auction room and team setup

-   The target classic room supports up to 10 human players.
-   AI bots may fill empty seats in a later release.
-   Each participant selects one available franchise.
-   A franchise may be selected only once in a match.
-   The auction cannot start until required seats and franchises are
    assigned.
-   The host selects the auction mode and rules before the match starts.
-   The room shall display each participant's franchise, purse, squad
    count and overseas count.

For public launch, use original fictional franchise names, logos and
artwork unless relevant permissions have been obtained.

### 8.3 Default auction rules

The initial project concept specifies these defaults:

  Rule                            Default
  -------------------------- ------------
  Virtual purse per team       ₹130 crore
  Classic squad size               18--25
  Maximum overseas players              8
  Right to Match                      Off

The host may change supported settings before a match starts. Rules must
be saved with the match.

### 8.4 Game modes

  Mode        Squad size   Overseas maximum Approximate duration
  --------- ------------ ------------------ -----------------------------
  Quick               12                  4 90 minutes
  Classic         18--25                  8 About 2.5 hours
  Full            18--25                  8 3--4 hours; save and resume

The durations are estimates, not system guarantees.

### 8.5 Player pool and categories

The player pool may include: - Current cricket players. - International
players. - Uncapped Indian talent. - Retired legends as an optional
pack.

Player categories and example base prices:

  Order   Set                             Example base price
  ------- ------------------- ------------------------------
  1       Elite / marquee                           ₹2 crore
  2       Star batters                            ₹1.5 crore
  3       Star bowlers                            ₹1.5 crore
  4       All-rounders                            ₹1.5 crore
  5       Wicketkeepers                             ₹1 crore
  6       Overseas picks                            ₹75 lakh
  7       Uncapped players                          ₹30 lakh
  8       Accelerated round     Unsold players at base price

The order within each set should be randomized. Participants should be
able to preview the set list before the auction begins.

Player cards should support: - Name. - Country. - Role. - Batting
style. - Bowling style. - Rating. - Base price. - Optional image or
illustration. - Optional recent-form information if sourced and
maintained reliably.

### 8.6 Bidding rules

Default bid increments:

  Current bid              Increment
  ---------------------- -----------
  Below ₹1 crore             ₹5 lakh
  ₹1 crore to ₹2 crore      ₹10 lakh
  ₹2 crore to ₹3 crore      ₹20 lakh
  Above ₹3 crore            ₹25 lakh

-   The bidding timer defaults to 15 seconds.
-   A valid new bid resets the timer.
-   The server decides which bid was received first.
-   A team cannot outbid itself.
-   A team cannot bid if it would breach squad or overseas limits.
-   A team must retain enough purse to fill its minimum remaining squad
    slots at the configured minimum price.
-   A player is sold to the highest valid bidder when the timer expires.
-   If there are no valid bids, the player is marked unsold.
-   Unsold players may return in the accelerated round.

### 8.7 Squad constraints and purse protection

The server shall validate every bid against: - Current purse. - Current
squad count. - Maximum squad size. - Minimum squad size feasibility. -
Overseas-player limit. - Role or eligibility rules configured for the
match.

Example: If a team has five slots remaining and the minimum player price
is ₹30 lakh, it must retain at least ₹1.5 crore to fill those slots.

A bid that would make the team unable to meet the minimum squad size
shall be rejected.

### 8.8 Playing XI and scoring

After the auction, each participant selects: - Playing XI. - Captain. -
Impact player, if enabled.

The initial scoring model is out of 100:

  Factor                        Points
  --------------------------- --------
  Playing XI player ratings         45
  Role balance                      25
  Bench depth                       15
  Captain and leadership             5
  Value for money                   10

Playing XI requirements: - At least one wicketkeeper. - At least five
bowling options. - No more than four overseas players.

A team must meet minimum squad and role requirements to qualify. Ties
are resolved by the team with more purse remaining.

The scoring formula must be implemented as a documented, testable
function. The admin should be able to maintain player ratings and role
data.

### 8.9 Auction interface

The auction screen shall show: - Auctioneer/player card. - Current
player and base price. - Current highest bid. - Bidder/franchise name. -
Countdown timer. - Bid increment and bid controls. - All teams and
remaining purse. - Squad count and overseas count. - Recent bidding
activity. - Sold / unsold result animation or status. - Connection
status.

Animations and sound effects must not delay or change authoritative
auction processing.

------------------------------------------------------------------------

## 9. Future Game Requirements

These games are outside the initial MVP but should fit the shared
game-engine design.

### 9.1 Cricket Quiz Battle

-   Multiple-choice and true/false questions.
-   Per-question timer.
-   Correct-answer scoring.
-   Speed bonus.
-   Streak bonus.
-   Question categories and difficulty.
-   Match results and leaderboard.

### 9.2 Guess the Cricketer

-   Clues, silhouette or progressively revealed information.
-   Limited attempts.
-   Points decrease as hints are revealed.
-   First-correct-answer mode or round-robin mode.

### 9.3 Cricket Wordle

-   Cricket-related word or player-name puzzle.
-   Limited attempts.
-   Feedback for correct-position and present-but-wrong-position
    letters.
-   Daily challenge may be added later.

### 9.4 Build Your Playing XI

-   Player cards and virtual budget.
-   Role and squad constraints.
-   Team submission deadline.
-   Automated squad scoring.

------------------------------------------------------------------------

## 10. User Interface and Experience Requirements

### 10.1 Visual direction

-   Premium, modern gaming aesthetic.
-   Dark theme as the initial visual direction.
-   Strong contrast and readable typography.
-   Responsive layouts for desktop, tablet and mobile browsers.
-   Clear feedback for active player, timer, score and game state.
-   Avoid unnecessary 3D effects in the MVP.
-   Provide accessible button labels, keyboard navigation and visible
    focus states.

### 10.2 Required screens

  Screen           Main elements
  ---------------- --------------------------------------------------
  Landing page     Product introduction, sign-in and game discovery
  Authentication   Sign-in, registration and validation
  Game lobby       Available games and create/join actions
  Create room      Game selection and room settings
  Join room        Room-code input
  Waiting room     Player list, ready state and host settings
  Name Chain       Letter, timer, input, score and player status
  Auction          Player card, bidding, timer, purse and squads
  Results          Winner, rankings, scores and rematch
  Profile          Avatar, display name and match history
  Admin            Player database and game-data management

### 10.3 Responsive behavior

-   All MVP game actions must work on mobile browser screens.
-   On narrow screens, player lists may collapse into a drawer or
    compact panel.
-   Timers and required actions must remain visible without excessive
    scrolling.
-   Input fields must not be obscured by the mobile keyboard.
-   Desktop layouts may use a wider game board and side panels.

------------------------------------------------------------------------

## 11. Technical Architecture

### 11.1 Recommended stack

Use a TypeScript-first modular monolith.

  -----------------------------------------------------------------------
  Layer                   Recommended technology  Free-first rationale
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js, React,         Open-source framework
                          TypeScript              

  Styling                 Tailwind CSS, shadcn/ui Open-source UI tooling

  Backend                 NestJS, Node.js,        Open-source server
                          TypeScript              framework

  Real-time               Socket.IO               Open-source event
                                                  communication

  Database                PostgreSQL              Open-source relational
                                                  database

  ORM                     Prisma                  Open-source ORM tooling

  Cache / coordination    Redis                   Open-source; optional
                                                  for local MVP

  Validation              Zod / class-validator   Open-source validation

  Testing                 Vitest, Jest,           Open-source test
                          Playwright              tooling

  2D graphics             PixiJS, if needed       Open-source rendering
                                                  library

  3D graphics             Three.js, later         Open-source; not MVP

  Version control         Git and GitHub          Free plan suitable for
                                                  an individual project

  Local development       Docker Compose          Optional local
                                                  infrastructure
  -----------------------------------------------------------------------

### 11.2 Architecture principles

-   Use a modular monolith initially.
-   Keep the frontend and backend logically separated.
-   The backend is authoritative for game state.
-   Use Socket.IO for live room and match events.
-   Use PostgreSQL for persistent records.
-   Use Redis only when needed for multi-instance coordination,
    distributed rate limits or shared ephemeral state.
-   Do not add microservices until measured scale or operational needs
    justify them.
-   Keep game rules in independent modules.

### 11.3 High-level architecture

``` text
Browser (Next.js)
    |
    | HTTPS / WebSocket
    v
NestJS API and Socket.IO Gateway
    |
    +-- Authentication Module
    +-- User / Profile Module
    +-- Room Module
    +-- Match Lifecycle Module
    +-- Shared Game Engine
    |      +-- Name Chain Module
    |      +-- Auction Module
    |      +-- Future Game Modules
    +-- Scoring / Results Module
    +-- Admin / Cricket Data Module
    |
    +-- Prisma
           |
           v
       PostgreSQL

Optional later:
NestJS instances <--> Redis adapter / shared coordination
```

### 11.4 Suggested code organization

``` text
cricket-arena/
  apps/
    web/                    # Next.js frontend
    api/                    # NestJS backend
  packages/
    shared-types/           # Shared DTOs and event types
    game-rules/             # Shared pure rule utilities
    config/                 # Shared lint and TypeScript config
  docs/
    FRD.md
    API.md
    SOCKET_EVENTS.md
    DATA_MODEL.md
  docker-compose.yml
  README.md
```

Suggested backend modules:

``` text
src/
  auth/
  users/
  rooms/
  matches/
  realtime/
  game-engine/
  games/
    name-chain/
    auction/
  cricket-data/
  scoring/
  leaderboard/
  admin/
  common/
```

------------------------------------------------------------------------

## 12. Real-Time Communication Requirements

### 12.1 Socket.IO event conventions

Use consistent event names and typed payloads. Suggested events:

**Client to server** - `room:join` - `room:leave` - `room:ready` -
`room:update-settings` - `match:start` - `match:submit-answer` -
`auction:place-bid` - `match:request-snapshot`

**Server to client** - `room:state` - `room:player-joined` -
`room:player-left` - `room:player-ready` - `match:started` -
`match:state` - `match:turn-started` - `match:answer-result` -
`match:player-eliminated` - `match:completed` - `auction:bid-updated` -
`auction:player-sold` - `auction:player-unsold` - `system:error`

All events must be authenticated and validated. A socket room is a
delivery mechanism, not an authorization boundary by itself.

### 12.2 Event processing

-   Validate the authenticated user and room membership for each action.
-   Validate match state and action eligibility.
-   Assign a unique action or idempotency ID to submissions.
-   Process state changes atomically where possible.
-   Persist important actions and results.
-   Broadcast only after the server has accepted the action.
-   Reject stale or out-of-order actions.
-   Do not trust client-supplied score, timer, turn number, purse or
    highest bid.

### 12.3 Timer implementation

-   Store a server-side deadline timestamp.
-   Use server-side scheduling for timeout processing.
-   On reconnect, send the current deadline and state.
-   In a multi-instance deployment, use a shared coordination mechanism
    so two server instances cannot process the same timeout.
-   For the first single-instance MVP, an in-memory scheduler can be
    used with clear limitations; persist enough match state to recover
    or safely cancel interrupted matches.

------------------------------------------------------------------------

## 13. Data Model Requirements

The following is a logical data model. Exact columns and relationships
should be finalized during implementation.

  -----------------------------------------------------------------------
  Entity                              Important fields / purpose
  ----------------------------------- -----------------------------------
  User                                id, email or auth subject,
                                      displayName, avatar, createdAt

  Game                                id, key, name, enabled

  Room                                id, code, gameId, hostUserId,
                                      status, settings, createdAt,
                                      expiresAt

  RoomPlayer                          id, roomId, userId, seat,
                                      readyStatus, connectionStatus

  Match                               id, roomId, gameId, status,
                                      startedAt, endedAt, rulesSnapshot

  MatchPlayer                         id, matchId, userId, seat, status,
                                      finalScore, rank

  GameEvent                           id, matchId, sequence, eventType,
                                      payload, createdAt

  ScoreEvent                          id, matchId, userId, pointsDelta,
                                      reason, createdAt

  CricketPlayer                       id, canonicalName, normalizedName,
                                      country, role, active

  PlayerAlias                         id, cricketPlayerId, alias,
                                      normalizedAlias

  NameChainSubmission                 id, matchId, userId,
                                      cricketPlayerId, turnNumber,
                                      accepted

  UsedPlayer                          matchId, cricketPlayerId; unique
                                      composite constraint

  AuctionLot                          id, matchId, cricketPlayerId,
                                      basePrice, status

  AuctionBid                          id, matchId, lotId, userId, amount,
                                      createdAt

  AuctionTeam                         id, matchId, userId, franchiseKey,
                                      purseRemaining

  SquadPlayer                         id, teamId, cricketPlayerId,
                                      purchasePrice

  MatchResult                         id, matchId, winnerUserId,
                                      resultPayload
  -----------------------------------------------------------------------

### 13.1 Important database constraints

-   Room codes must be unique.
-   A user must not occupy two seats in the same room.
-   A franchise must not be assigned to two participants in the same
    auction match.
-   A cricket player must not be used twice in the same Name Chain
    match.
-   A cricket player must not be purchased by multiple teams in the same
    auction lot.
-   Bid amounts must be valid and monotonic.
-   Match event sequence numbers should be ordered.
-   A score event must not be applied more than once.

------------------------------------------------------------------------

## 14. API Requirements

The exact routes can evolve, but the MVP should provide equivalent
functionality.

  Method   Example route               Purpose
  -------- --------------------------- ----------------------
  POST     `/auth/register`            Register a user
  POST     `/auth/login`               Sign in
  GET      `/users/me`                 Get current profile
  PATCH    `/users/me`                 Update profile
  GET      `/games`                    List enabled games
  POST     `/rooms`                    Create room
  POST     `/rooms/join`               Join by code
  GET      `/rooms/:roomId`            Get room state
  PATCH    `/rooms/:roomId/settings`   Update room settings
  POST     `/rooms/:roomId/ready`      Update ready status
  POST     `/rooms/:roomId/start`      Start match
  POST     `/matches/:matchId/leave`   Leave match
  GET      `/matches/:matchId`         Get match snapshot
  GET      `/users/me/matches`         Get match history

Gameplay actions should generally use authenticated Socket.IO events to
support real-time interaction. REST endpoints can be used for snapshots,
history and administrative data.

------------------------------------------------------------------------

## 15. Free-First Infrastructure and Tooling Plan

### 15.1 Principle

The project should be developed and tested without paid services. Prefer
local development, open-source packages and free hosted tiers where
available.

**Important:** Free plans have quotas, restrictions and terms that can
change. "Free forever" cannot be guaranteed for third-party hosting,
databases, authentication or deployment providers. The architecture must
allow services to be replaced or self-hosted.

### 15.2 Development setup

Recommended local setup: - Node.js LTS. - pnpm or npm. - Git. - VS Code
or another free editor. - PostgreSQL locally, or PostgreSQL through
Docker. - Redis locally only when needed. - `.env.example` with
documented variables. - Local frontend and backend processes. - Seed
data for sample cricket players.

The complete MVP must be runnable locally without requiring a paid cloud
service.

### 15.3 Free-tier hosting strategy

Potential free options may be evaluated at implementation time:

  -----------------------------------------------------------------------
  Need                                Free-first approach
  ----------------------------------- -----------------------------------
  Frontend hosting                    A provider with a suitable free
                                      developer tier, or self-host

  API / WebSocket hosting             Local hosting during development;
                                      evaluate free compute that supports
                                      persistent WebSockets

  PostgreSQL                          Local PostgreSQL first; evaluate a
                                      free hosted database tier

  Redis                               Local Redis; defer hosted Redis
                                      until needed

  File storage                        Avoid uploads in MVP or use local
                                      development storage

  Authentication                      Implement secure app authentication
                                      or use a suitable free tier

  Error monitoring                    Local structured logs; evaluate
                                      free monitoring quotas

  CI                                  GitHub Actions free allowance,
                                      subject to current limits

  Domain                              Use provider subdomain initially; a
                                      custom domain may cost money
  -----------------------------------------------------------------------

Do not select a hosting provider solely because it advertises a free
tier. Verify: - Whether long-running Node processes are allowed. -
Whether WebSocket connections are supported. - Sleep/idle behavior. -
Monthly hours and bandwidth. - Database storage and connection limits. -
Build and deployment limits. - Terms for commercial or public projects.

### 15.4 Avoid paid dependencies in MVP

-   No paid cricket data API.
-   No paid AI API.
-   No paid voice service.
-   No paid analytics requirement.
-   No paid authentication requirement.
-   No paid design component library requirement.
-   No paid image service requirement.

For cricket-player data, start with an admin-managed seed dataset
compiled from sources that permit the intended use. Record data source,
license/permission, last verified date and editor. Do not scrape
websites in violation of their terms.

------------------------------------------------------------------------

## 16. Security, Fairness and Anti-Cheat

### 16.1 Security requirements

-   All protected API and socket actions must be authenticated.
-   Validate all request payloads.
-   Enforce authorization at room and match level.
-   Apply rate limits to room-code attempts and gameplay submissions.
-   Do not expose secrets in frontend environment variables.
-   Use secure session or token handling.
-   Restrict CORS to approved origins in production.
-   Sanitize user-generated text before rendering.
-   Avoid storing unnecessary personal information.
-   Log administrative actions.
-   Protect admin routes with explicit role checks.

### 16.2 Game fairness requirements

-   Server controls timers, turns, scores, bids and results.
-   The server checks whether a player is eligible to act.
-   Duplicate actions are idempotent.
-   The server determines bid order.
-   The server validates purse and squad constraints.
-   Clients cannot send a claimed score as authoritative data.
-   Match rules are snapshotted at match start.
-   Important game events are stored for dispute investigation.

### 16.3 Abuse handling

-   Users should be able to leave a room.
-   Hosts should be able to remove disruptive users from a waiting room.
-   Rate limiting should protect against spam.
-   Admins should have a basic way to disable abusive accounts.
-   A report/block feature can be added after MVP.

------------------------------------------------------------------------

## 17. Non-Functional Requirements

  -----------------------------------------------------------------------
  ID                                  Requirement
  ----------------------------------- -----------------------------------
  NFR-001                             The UI shall be responsive on
                                      current desktop and mobile
                                      browsers.

  NFR-002                             Normal room and gameplay events
                                      should feel near-real-time under
                                      ordinary network conditions.

  NFR-003                             The server shall be authoritative
                                      for all competitive game decisions.

  NFR-004                             The system shall recover a
                                      connected player's view from a
                                      server snapshot after reconnecting.

  NFR-005                             Gameplay actions shall be validated
                                      and protected against duplicate
                                      processing.

  NFR-006                             The codebase shall use TypeScript
                                      for frontend and backend
                                      application code.

  NFR-007                             Game rules shall be testable
                                      independently of UI components.

  NFR-008                             The MVP shall be runnable locally
                                      without paid services.

  NFR-009                             The application shall provide
                                      useful error messages without
                                      leaking secrets or stack traces.

  NFR-010                             Persistent match results shall
                                      survive application restarts.

  NFR-011                             The application shall use database
                                      migrations and version-controlled
                                      configuration.

  NFR-012                             The system shall support adding a
                                      new game module without rewriting
                                      room management.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 18. Testing and Acceptance Criteria

### 18.1 Platform acceptance tests

-   A user can register and sign in.
-   A host can create a room and receive a unique code.
-   Another user can join with the code.
-   The lobby updates for all connected users.
-   A room rejects users after reaching capacity.
-   Only the host can start the match.
-   A disconnected player can reconnect and receive the latest state.
-   A completed match displays and saves its result.

### 18.2 Name Chain acceptance tests

-   A valid player name with the required starting letter is accepted.
-   A valid alias resolves to the same canonical player.
-   A duplicate canonical player is rejected even if a different alias
    is submitted.
-   A false or unknown player is rejected.
-   A wrong starting letter is rejected.
-   A player cannot submit out of turn.
-   A late answer is rejected even if the client countdown has not
    updated.
-   A timeout applies the correct penalty.
-   Eliminated players are skipped.
-   The last active player wins in elimination modes.
-   Repeated socket messages do not award points twice.
-   Reconnection does not reset the turn timer.

### 18.3 Auction acceptance tests

-   Each franchise can be selected only once.
-   The auction cannot start with invalid team assignments.
-   A valid bid updates all clients.
-   A team cannot bid against itself.
-   A team cannot bid beyond its purse.
-   A team cannot break squad or overseas limits.
-   Purse protection prevents an invalid bid.
-   The highest valid bid wins when the timer expires.
-   An unbid player becomes unsold.
-   A sold player is assigned to exactly one squad.
-   The playing XI validator enforces role and overseas restrictions.
-   The scoring function produces repeatable results for the same
    inputs.

### 18.4 Testing tools

-   Unit tests: Vitest or Jest.
-   API tests: NestJS testing utilities and HTTP test clients.
-   Socket tests: Socket.IO client test scenarios.
-   Browser tests: Playwright.
-   Manual multiplayer testing: multiple browser tabs and devices.
-   Load testing: use an open-source tool such as k6 when needed.

------------------------------------------------------------------------

## 19. Risks, Assumptions and Dependencies

  -----------------------------------------------------------------------
  Risk / dependency                   Mitigation
  ----------------------------------- -----------------------------------
  Free hosting may not support        Run locally first; verify hosting
  persistent WebSockets               capabilities before deployment

  Free quotas may change              Keep deployment portable and
                                      document alternatives

  Cricket player data may be          Maintain an admin-managed canonical
  incomplete                          database and aliases

  Player names, logos and likenesses  Use original branding and verify
  may have usage restrictions         rights before public use

  Browser clock differences           Use server-side deadlines

  Network interruptions               Add reconnection and state
                                      snapshots

  Long auction sessions               Add save/resume and Quick mode

  Users may submit fake or duplicate  Canonical player IDs, aliases and
  names                               unique constraints

  Single backend instance may restart Persist important state and handle
                                      interrupted matches safely

  Real-time scaling becomes complex   Start with one instance; add Redis
                                      coordination when needed
  -----------------------------------------------------------------------

### Assumptions

-   The initial product is a web application.
-   The virtual auction purse has no real-world monetary value.
-   The initial audience is friends, college groups, office groups and
    cricket fans.
-   A curated player dataset is acceptable for the MVP.
-   The first version is developed by a small team or individual.
-   Free-tier services are acceptable only when their current
    restrictions fit the product.

------------------------------------------------------------------------

## 20. Analytics and Success Measures

The MVP should measure basic product usage without requiring paid
analytics.

Recommended metrics: - Rooms created. - Rooms that successfully start. -
Matches completed. - Average number of players per room. - Match
completion rate. - Rematches started. - Users returning within seven
days. - Name Chain invalid-answer and timeout rates. - Auction
completion rate. - Reconnection frequency.

Start with database-backed counters or privacy-conscious self-hosted
logging. Avoid collecting unnecessary personal information.

------------------------------------------------------------------------

## 21. Admin Requirements

A basic admin area should support:

-   Add, edit and deactivate cricket-player records.
-   Add and edit aliases.
-   Set player roles and country.
-   Maintain auction ratings and base prices.
-   Import a validated CSV seed file.
-   View recent matches and match status.
-   Inspect match events for debugging.
-   Disable a user account.
-   Enable or disable a game.
-   Update default game settings.

Admin changes to cricket data should not silently rewrite the rules or
results of already completed matches. Match rules and relevant player
data should be snapshotted where needed.

------------------------------------------------------------------------

## 22. Delivery Plan

### Milestone 0 --- Project setup

-   Create repository and workspace structure.
-   Configure TypeScript, linting and formatting.
-   Set up Next.js and NestJS.
-   Set up local PostgreSQL.
-   Configure Prisma and first migration.
-   Add environment variable documentation.
-   Add local development instructions.

**Exit criteria:** Frontend and backend run locally and connect to the
database.

### Milestone 1 --- Accounts and rooms

-   Authentication.
-   User profile.
-   Create/join room.
-   Room code.
-   Lobby and player list.
-   Ready state.
-   Host permissions.
-   Socket connection and room events.

**Exit criteria:** Multiple browser sessions can join and see
synchronized lobby state.

### Milestone 2 --- Shared match engine

-   Match lifecycle.
-   Server-authoritative state.
-   Socket event validation.
-   Snapshot/reconnect.
-   Idempotency.
-   Event logging.
-   Generic results structure.

**Exit criteria:** A test game can start, process actions and finish
reliably across multiple browser tabs.

### Milestone 3 --- Cricket Name Chain

-   Seed cricket-player data.
-   Alias normalization.
-   Required-letter logic.
-   Turn order.
-   Server timers.
-   Duplicate checks.
-   Scoring and elimination modes.
-   Results and rematch.

**Exit criteria:** All Name Chain acceptance tests pass.

### Milestone 4 --- IPL Auction Arena

-   Franchise selection.
-   Auction player pool.
-   Lots and bidding.
-   Purse and squad rules.
-   Auction timers.
-   Unsold and accelerated rounds.
-   Playing XI.
-   Team scoring.

**Exit criteria:** A full auction can be completed by multiple browser
sessions without inconsistent bids or purse totals.

### Milestone 5 --- Polish and deployment

-   Responsive UI improvements.
-   Error handling.
-   Security review.
-   Browser testing.
-   Deployment evaluation.
-   Backup and recovery plan.
-   Basic monitoring and usage metrics.

**Exit criteria:** A small group can play a complete match using the
deployed free-tier setup, within the selected provider's limits.

------------------------------------------------------------------------

## 23. Open Decisions

These decisions should be confirmed before the corresponding
implementation begins:

1.  Final platform name and branding.
2.  Whether accounts are mandatory to join a private room or guests may
    join with a display name.
3.  Final Name Chain invalid-answer behavior: lose turn, lose life, or
    both.
4.  Whether every accepted answer gives points in Survival mode.
5.  Whether the starting letter is based on the final alphabet of the
    full name or surname.
6.  Whether the cricket-player dataset includes domestic and retired
    players at launch.
7.  Final auction player dataset and licensing approach.
8.  Whether auction host is a participant or a separate auctioneer.
9.  Whether AI bots are required for the first auction release.
10. Hosting provider after WebSocket, database and free-tier limits are
    tested.

Recommended defaults are to require accounts for match history, use the
final alphabet of the normalized full name, use the Lives mode for Name
Chain, and keep AI bots out of the first auction MVP.

------------------------------------------------------------------------

## 24. Definition of MVP Complete

The MVP is considered complete when:

-   Users can register and access the platform.
-   Users can create and join private rooms.
-   Room state is synchronized across browser sessions.
-   The host can configure and start a match.
-   Cricket Name Chain works end-to-end with validated names, duplicate
    prevention, server timers, scoring and results.
-   Reconnection restores the correct match state.
-   Match results are persisted.
-   The application runs locally without paid services.
-   The architecture has a documented path to add the IPL Auction Arena.
-   Automated tests cover core game rules and critical multiplayer
    behavior.

The IPL Auction Arena is the second game milestone and should be
considered complete only after its bidding, purse, squad and scoring
acceptance tests pass.

------------------------------------------------------------------------

## 25. Final Product Recommendation

Build Cricket Arena as one platform, not two separate applications.

The most practical free-first path is:

1.  Build the shared Next.js + NestJS + Socket.IO foundation.
2.  Use local PostgreSQL and open-source dependencies during
    development.
3.  Deliver Cricket Name Chain as the first complete multiplayer game.
4.  Test with friends using multiple browsers and devices.
5.  Add IPL Auction Arena using the same room, match, timer and
    real-time infrastructure.
6.  Evaluate free hosting only after the WebSocket and database
    requirements are proven.

The goal is not to depend on a collection of free services forever. The
goal is to own the code, use portable open-source technologies, avoid
paid APIs, and keep the project capable of running locally or moving to
another host if a free tier changes.
