# Zors Bot for Betrayed

Zors Bot is being developed test-guild-first. The current milestone provides:

- `/zors status`
- `/zors help`
- Owner-only read-only channel, role, and permission inventories
- Owner-only sanitized JSON inventory export
- A concise public welcome for new test-guild members
- An interactive welcome DM with raid application and PUG Voice actions
- Administrator/Marshal voice move commands with source-channel join behavior
- Database-free Discord-native raid applications (disabled until channels are approved and bound)
- Durable Discord-native 20/40-player raid rosters with Draft/Finalize/Revert
- Guarded desired-state planning and explicitly approved production reconstruction

Production inventory commands remain disabled unless
`ENABLE_PRODUCTION_INVENTORY=true`, and production welcome/onboarding remains
disabled unless `ENABLE_PRODUCTION_WELCOME=true`. Production changes are
separate operator commands protected by inventory binding, live drift checks,
and exact plan-hash approval; the continuously running bot does not apply them
automatically.

Raid applications are independently gated by
`ENABLE_TEST_RAID_APPLICATIONS` and
`ENABLE_PRODUCTION_RAID_APPLICATIONS`. Both default to `false`. Enabling a
scope also requires immutable `applicationChannelId` and `forumChannelId`
values in `config/raid-applications.yaml`.

## Requirements

- Node.js 22 or a currently supported newer LTS release
- A Discord application with a bot user
- `bot` and `applications.commands` OAuth scopes
- View Channels, Send Messages, Embed Links, Connect, Move Members, Mute
  Members, Deafen Members, and Manage Channels permissions
- Server Members Intent enabled in the Discord Developer Portal

Grant only the permissions needed by the enabled runtime features. Temporary
elevation used for an approved reconstruction should be removed afterward.

## Environment

Keep `.env.example` empty of real values. Store the real configuration outside the repository. The current local setup uses:

```text
C:\env\.env
```

Required variables are listed in `.env.example`.

The bot token previously stored in `temp/IDs` was exposed and must be reset in the Discord Developer Portal. Put only the replacement token in the external `.env` file.

## Install and validate

From PowerShell:

```powershell
npm install
$env:ZORS_ENV_FILE = "C:\env\.env"
npm run check:config
npm test
npm run typecheck
```

`check:config` validates values without logging them or connecting to Discord.

## Run in the test guild

After resetting the bot token and enabling Server Members Intent:

```powershell
$env:ZORS_ENV_FILE = "C:\env\.env"
npm run dev
```

The bot always registers `/zors` in Betrayed Test. Joining with a non-bot test
account posts one of 20 shuffled greetings in `👋welcome` and sends an
interactive DM. The three action buttons are sent before a separate Zors
profile-card DM. Discord's native member-join notices use the same channel.
Closed DMs are reported but do not stop the public welcome.

Mature access is handled by Discord onboarding rather than Zors Bot and gates
`🤣zors-talk`, `🍆nsfw`, and `🍝copy-pasta`. Controversial remains manually assigned by
staff. When bound, the welcome DM links to the raid application channel and can
move a connected member into PUG Voice. It can also link members who are
looking around directly to Forever Discussion. Discord cannot move a
disconnected member into voice, so the member must join any server voice
channel before pressing the PUG button.

Channels in Welcome to Betrayed are public-readable but staff-published.
`🔔announcements` is an official Discord announcement channel. `📌server-rules`,
`👋welcome`, and `📝raid-application` deny member messages
while allowing Guild Master, Discord Admin, Marshal, and Zors Bot to publish.
The Test guild has Community enabled so it can mirror the announcement channel;
`📌server-rules` is its rules channel and `👋welcome` receives Community updates.

Every `/zors`, `/zors-owner`, and `/zors-roster` invocation is audited to the private
`📜zors-command-log` channel in the Marshal category. Audit entries include the
executor, source channel, supplied option values, response or error, and a
successful, partially successful, or failed outcome.

Every direct-message delivery attempt from Zors is summarized in the private
Marshal-only `📜bot-message-log` channel. Successful entries contain the
recipient and message type, plus one optional line listing button labels as
non-interactive text. Failed entries contain the recipient, message type,
Discord error code, HTTP status, and sanitized reason. DM contents and normal
guild-channel messages are not copied.

`/zors play sound:Pump It Up` lets the owner, Administrators, Marshals, and
Officers play an approved local sound in their current standard voice
channel. `/zors stop` stops playback and disconnects Zors. Only one sound or
staff voice operation can run per server at a time. The initial catalog expects
an authorized Ogg/Opus file at `content/sounds/pump-it-up.ogg`; deployments
without that file keep the command registered but report that the sound is not
available.

`/zors-roster` is a separate audited command surface for roster management.
The permanent Roster Control post and all roster posts live in
`📋raid-rosters`. Builders use Discord member, class, specialization, group,
slot, Bench, and Overflow selectors. Every saved revision is stored as a
versioned JSON attachment in the Marshal-visible `🗄️zors-raid-control` Forum,
then reconstructed at startup; no Render filesystem or database is required.
Multiple coordinators may edit the same Draft concurrently: unrelated member
and destination changes merge against the latest revision, while overlapping
member or occupied-slot edits stop with the exact conflict reason.
An inactive Draft receives one reminder after 30 minutes. A coordinator can
acknowledge that reminder and keep the Draft open for days without additional
inactivity reminders; finalizing or reverting ends that Draft lifecycle.
Marshals and Officers can use Zors controls but cannot manually create,
reply to, react to, edit, delete, or manage roster/request Forum posts.

Roster buttons support Add Member, Move Member, Swap Members, Change Class /
Spec, Remove Member, Finalize, Revert Draft, Archive, and Send Confirmation.
Send Confirmation opens a paginated finalized Group/Bench member picker. After
Zors successfully sends the selected member a fresh attendance DM, it clears
that member's current-cycle response and disables their older prompt controls;
Overflow members are excluded. Officers may
use every operational roster control through Archive. Create, Edit, and
permanent Delete require the owner, an Administrator, or a Marshal; Delete is
available only through `/zors-roster delete` to prevent accidental clicks. Delete is
blocked until attached signup sheets are Clear and Archived, writes an immutable
deleted-roster snapshot to `🗃️roster-archives`, permanently removes both roster
posts, and preserves member roles. Both formats reserve ten numbered Bench
positions, selected and displayed as **Bench 1** and **Bench 2** with five
local slots each, and an
unnumbered Overflow list. Bench 2 restarts its visible numbering at 1 while
retaining distinct internal slots 6–10. Finalization validates the team role, team channel, members, placements, and
class/spec combinations. Every finalized roster member receives the bound team
role immediately; attendance buttons never control channel access. Zors then
sends new and approved assignments automatically. Group-to-Bench moves and
removals ask the executor whether to notify, defaulting to silent; Group moves,
Bench-to-Group moves, swaps, and class/spec-only edits do not notify members.

`/zors-roster restore` runs from the permanent Zors Roster Control post and
reactivates an archived roster only when its finalized snapshot still exists
and no active roster claims its team role or team channel. Restore preserves the
roster ID and revision history, reopens its post, and restores its controls.

Run `/zors-roster copy-groups` inside the destination roster post to open a
private copy wizard. Choose another active roster, select one or more source
groups, select the first destination group, and confirm the sequential mapping.
The wizard reads the source's current active version, including Draft changes,
and preserves member slots, classes, and specializations. The operation is
atomic: every destination group must be empty and no copied member may already
exist anywhere on the destination roster. A successful copy changes only the
destination Draft; roles and member notifications wait for Finalize.

Each Draft lifecycle may have one inactivity reminder. Zors records its
canonical message, reconciles duplicate reminders after overlapping worker
deployments and during startup, and removes stale duplicates when the Draft is
finalized or reverted. Continue Drafting deletes that reminder, records a
message-free acknowledgement, and suppresses additional reminders until the
current Draft lifecycle ends. The owner, Administrators, Marshals, and Officers
may use the reminder controls.

Every class uses a guild-local `zors_<class>` custom emoji generated from the
same solid-square template. Test and Production keep separate immutable emoji
IDs, which are validated at startup before roster/signup projections refresh.
The validated source PNGs live in `content/class-icons`. The guarded
`src/planning/upload-class-emojis.ts` utility requires an explicit Test or
Production scope, source directory, output binding file, and approved guild ID;
reruns reuse exact emoji names instead of creating duplicates.

`/zors-roster show` is contextual and intentionally has no roster or role
option. Every roster Forum thread is durably mapped to exactly one roster ID,
so Zors resolves the current thread and refuses the command from the control
post or any unrelated channel. This compact response shows Groups and Bench
only; the persistent roster post remains the complete view.

After a roster has a finalized revision, a coordinator runs `/zors-signup create`
inside its roster post. Zors creates one reusable signup sheet in the roster's
bound team channel. Members can **Request a Spot** or **Rescind Request** from
that sheet. A new request collects class/spec and creates one durable private
request post in `📨signup-requests`. Rescinding a pending request marks it
withdrawn, removes it from active request displays, and archives its private
request post. Members
already assigned to a Group or Bench cannot request another spot because their
attendance is handled by cycle-specific Zors DMs. Each DM includes the full
signup name, Discord-localized raid date and time, roster spot, and a direct
signup-sheet link. **I will be at raid** records a durable confirmation;
**Tentative** and **I cannot attend** require an explanation and forward the
response to `📨raider-responses`. Overflow members may request a spot,
including with a different spec.

Rescind never silently removes a Group or Bench assignment. If the member
already has a finalized spot or is staged into a roster Draft, Zors asks whether
they intend to withdraw from the raid and requires an explanation. The roster
spot remains in place, the attendance status becomes **Not Attending**, and a
detailed message is sent to Officers for staff follow-up.

Pending requests are projected into the roster and signup sheet without being
mixed into approved Overflow. Move Member lists assigned members and pending
requests. Selecting a request reuses its submitted class/spec and asks only for
Group, Bench, or Overflow placement. If the applicant is already in Overflow,
approval moves that one assignment instead of duplicating the member. Finalize
approves staged requests and assigns the team role; Revert returns them to
Pending. Staff can reject a still-pending request from its private post.

Regular members see only **Request a Spot** on an open signup sheet. Authorized
Officers, Marshals, Administrators, and the owner manage its lifecycle
contextually from either the roster post or the bound team channel containing
that roster's active sheet with `/zors-signup-admin close`, `reopen`,
`restart-week`, `restart-custom`, `clear`, `bump`, `resend-attendance`, or
`message-roster`.
Bump posts the replacement
first, persists its new durable message link, and only then deletes the old
sheet without changing its cycle, requests, attendance, or status. Close preserves current requests
and attendance responses for staff to finish processing. Reopen returns a
closed sheet to its same open cycle without changing its schedule, requests,
attendance responses, or prompt history. Every Restart writes an
immutable cycle snapshot to `🗃️roster-archives`, then clears that sheet's
requests, keeps the finalized roster—including Group, Bench, and Overflow—and
clears the prior attendance responses, reopens the same sheet, and sends fresh
attendance DMs to Group and Bench members. Clear and Archive also snapshots the
cycle and clears its requests, but permanently clears that sheet and removes
all restart controls. A new sheet can then be created from the roster post.
Restart and Clear refuse while a request is staged in a roster Draft, requiring
staff to Finalize or Revert first.

`/zors-signup-admin message-roster` opens a private form with a required
headline and a 4,000-character message in the contextual roster post or signup
team channel. The headline is displayed as the larger embed title. Officers,
Marshals, Administrators, and the owner can send Markdown and clickable external
links through Zors to every member in the finalized Group and Bench assignments;
Overflow is excluded. The command invocation is recorded in
`📜zors-command-log`, and every successful or failed DM delivery is recorded in
the Marshal-only `📜bot-message-log` without copying the custom message body.
Startup reconstruction recreates a missing active signup message before
refreshing attendance controls.
Resend Attendance disables older unresolved DM controls and sends one fresh
prompt only to finalized Group and Bench members who have not responded.
Zors permits only one non-cleared signup sheet in a team channel, even when
multiple rosters reference that channel.
Raid dates and hour pickers use fixed PST (UTC−8) throughout the year. Raid
applications present the standard window as **6 PM PST / 9 PM EST to 10 PM PST
/ 1 AM EST**.

Group and Bench attendance DMs offer **I will be at raid**, **Tentative**, and
**I cannot attend**. Tentative and declined responses require an explanation.
The signup roster displays confirmed members with a green indicator, tentative
members with yellow, and declined members with red. Coordinator alerts include
the member's Discord mention, class/spec, roster spot, Discord-localized raid
date/time, team-role tag, explanation, and direct signup-sheet link. Discord
mentions are used throughout roster and signup displays so the member's current
server display name is shown even when it differs from an in-game name.
The member-facing signup roster renders each Group and Bench as a full-width
row so Discord has the maximum available width for names, class/spec, and
attendance status. The protected staff roster keeps its compact two-column
layout.
Attendance DM buttons are single-use. Confirming removes all controls;
Tentative and Not Attending replace the original controls with only the valid
follow-up choices. A final follow-up removes the remaining buttons and locks
the response against replayed or stale interactions.
Zors acknowledges attendance buttons and attached response modals immediately
before writing the immutable Discord-backed state, preventing Discord's short
interaction deadline from reporting a false failure during slower persistence.
Runtime logs include the raid, cycle, member, duration, and acknowledged state
for successful or failed attendance processing.
Attendance DMs use the team role's plain-text name in their title, description,
and Team field because guild role mentions cannot resolve inside a private DM.
When Finalize approves a staged signup request, the attendance DM description
confirms that the spot request was approved instead of repeating its title.

When Finalize removes a member from the roster or moves a member from a Group
to Bench, the assignment-change DM includes **Dispute this with Raid
Coordinators**. The single-use modal forwards the member's message, previous
and new placement, roster revision, and roster link to Raider Responses.
Automated attendance responses, withdrawal explanations, assignment issues,
and roster disputes are delivered to one persistent team post in the
protected, bot-managed Raider Responses Forum instead of
`🔐officer-affairs`. A newer actionable DM removes controls from the
member's superseded attendance, withdrawal, or dispute DM.
Declined members retain an **I can make it now** follow-up action. Tentative
members retain **I can make it** and **I can not make it** actions; either change
updates the signup indicator and alerts the officer core. Finalizing a changed
class/spec or placement clears that member's prior attendance response and sends
a fresh confirmation DM for the active signup cycle.

Move, Swap, Change Class / Spec, and Remove use roster-only member menus rather than
Discord-wide member pickers. Rosters larger than Discord's 25-option select
limit are paginated. Add Member intentionally retains Discord's searchable
server member picker because it selects someone not yet assigned to the roster.

Roster creation remains one `/zors-roster create` command. Its team-role field
uses autocomplete and shows only roles containing `20 Team` or `40 Team`
matching the selected format. Discord modals cannot contain role or channel
pickers, so the slash-command form is the only native single-form experience
that preserves those typed selectors.

Run `/zors-roster edit` inside an active roster post to change any combination
of its name, 20/40-player format, team role, or primary channel. Team roles are
unique across active rosters. A 40-player roster cannot shrink until Groups
5–8 are empty in both its finalized and Draft revisions. Primary-channel
changes require its reusable signup sheet to be permanently cleared first.
Changing the team role adds the new role to finalized roster members while
preserving their old role. Historical cycle archives remain immutable and keep
the roster metadata that was active when each archive was created.

`💤 sleep` is the only voice channel in the final `🌙 AFK/Inactive 🌙` category and is
intended for Discord's inactive-member destination. Select it manually under
**Server Settings → Overview → Inactive Channel** and choose the desired
timeout.

Stop the bot with `Ctrl+C`.

## Raid applications

The desired state adds public read-only `📝raid-application` beneath `👋welcome`
and a private `📨raid-applicants` Forum beneath Officer Affairs. Only
Guild Masters, Discord Administrators, Marshals, Officers, and Zors
Bot can view the Forum.

Applicants start from a persistent channel button. Four Discord dropdowns
collect raid availability and choice answers, then one Discord modal collects
the four required written answers. Repeat submissions are allowed. Each
completed submission creates a self-contained Forum starter embed with all
answers, the Discord user ID, and timestamp. There are no decision buttons or
review statuses.

Raid availability covers every day from Monday through Sunday. Each day uses
the same 6–10 PM Pacific / 9 PM–1 AM Eastern time window.

On restart, Zors restores the application panel and reads active and archived
Forum starter messages to reconstruct the number of stored applications. No
SQLite or external database is used. The exact questions are documented in
`content/raid-application.md`.

## Staff voice commands

Discord administrators and members with the immutable Marshal role binding can
run:

- `/zors move-channel source:#Current destination:#Destination`
- `/zors move-members members:@Member1 @Member2 destination:#Destination`
- `/zors move-role role:@Role destination:#Destination`
- `/zors mute-channel channel:#Current`
- `/zors mute-members members:@Member1 @Member2`
- `/zors unmute-channel channel:#Current`
- `/zors unmute-members members:@Member1 @Member2`
- `/zors deafen-channel channel:#Current`
- `/zors deafen-members members:@Member1 @Member2`
- `/zors undeafen-channel channel:#Current`
- `/zors undeafen-members members:@Member1 @Member2`
- `/zors disconnect-channel channel:#Current`
- `/zors disconnect-members members:@Member1 @Member2`
- `/zors mute-soundboard-channel channel:#Current`
- `/zors unmute-soundboard-channel channel:#Current`

The first command moves everyone currently connected to the source voice
channel. The second accepts only Discord member mentions and moves the selected
connected members. The role command moves all connected members with the
selected role. Channel commands affect everyone currently connected to the
selected channel, while member commands accept only Discord member mentions.
When selected members are spread across multiple voice channels, Zors briefly
joins each source channel in turn, performs the action, and then leaves.
Disconnected members, protected members, members already in a move destination,
and failures are reported in the command's private response.

Marshals cannot use these commands against the server owner, Administrators, or
other Marshals. Administrators retain authority over all members allowed by
Discord's role hierarchy, except that mass mute and deafen actions always skip
the server owner and the person executing the command. Move commands may still
move either person when they match the requested channel, member, or role.

Discord does not provide a temporary member-level soundboard mute. The
soundboard commands therefore operate only at channel level by persistently
denying or restoring the channel's inherited Use Soundboard permission. The
desired-state planner treats only this `@everyone` permission bit as
runtime-managed and preserves it during approved permission replacement.

## Safety boundary

Zors Bot registers commands only in the immutable Betrayed Test and production
guild bindings. Voice move commands require Discord Administrator permission or
the bound Marshal role for that guild. Production inventory and onboarding
remain independently controlled by their environment flags.

## Read-only inventory

The configured owner can run:

- `/zors-owner audit-channels`
- `/zors-owner audit-roles`
- `/zors-owner audit-permissions`
- `/zors-owner export-inventory`

`/zors-owner` requires Discord Administrator permission for command visibility,
so regular members do not see it. Zors Bot still verifies the configured owner
ID at runtime; other Administrators can see the command but cannot execute its
subcommands.

Each command responds ephemerally with a JSON attachment. Inventory collects server structure, role metadata, aggregate role member counts, and permission overwrites. To calculate role counts, member data is fetched temporarily but member identities are not exported or persisted. It does not read message content or modify Discord.

Member-specific permission overwrite identities are redacted. Protected channels and sections are classified from `config/protected-resources.yaml`.

Inventory results are cached in memory for two minutes. This lets the owner download several report views without repeatedly requesting the full guild member list or triggering Discord gateway rate limits. Restarting the bot clears the cache.

Keep `ENABLE_PRODUCTION_INVENTORY=false` until all inventory commands pass in the test guild and Zors Bot has been invited to production with read-only permissions.

## Render hosting

Zors Bot runs as a paid Render background worker connected to the
`swoodfork/betrayed` repository and `main` branch. It uses one instance, builds
with `npm ci && npm run build`, and starts with `npm start`. No web port, public
domain, database, or persistent disk is required for the current gateway bot.

Render stores the variables listed in `.env.example`. Never commit the local
`C:\env\.env` file, and do not define `ZORS_ENV_FILE` on Render because it is
only a local file override. Keep `ENABLE_PRODUCTION_INVENTORY=false` for normal
hosting.

GitHub Actions runs tests and the TypeScript build on pushes and pull requests.
Render automatically deploys commits pushed to `main`. Use one worker instance;
multiple instances would duplicate Discord gateway event handling. A successful
deployment log contains `Zors Bot is ready`.

The official Render CLI is authorized locally through browser login and can
inspect logs and status or trigger deploys and restarts. Its local token and any
Render API key must never be committed or copied into chat.

Future Copilot updates follow the normal path: edit and validate locally,
commit, push to `main`, allow CI to pass, and let Render deploy that commit.
Render variables remain unchanged across deployments.

## Test-guild desired state

`config/test-desired-state.yaml` describes the proposed staging structure. It is test-only, forbids deletion, preserves every bot pending review, and uses 30 days only as an archive-review signal.

Generate a dry-run plan from a test-guild inventory:

```powershell
npm run plan:test -- `
  --inventory C:\path\to\test-inventory.json `
  --test-guild-id YOUR_TEST_GUILD_ID `
  --production-guild-id YOUR_PRODUCTION_GUILD_ID
```

The planner refuses a production inventory. It can propose creates, renames, moves, and review items, but it has no apply or delete capability.

Generate a minimal live planner snapshot from Betrayed Test without member or message data:

```powershell
$env:ZORS_ENV_FILE = "C:\env\.env"
npm run snapshot:test -- --output temp\BETRAYED_TEST_PLANNER_INVENTORY.json
```

### Test-only apply

The apply command requires an exact SHA-256 plan hash:

```powershell
npm run plan:hash -- temp\BETRAYED_TEST_DRY_RUN_PLAN.json

$env:ZORS_ENV_FILE = "C:\env\.env"
npm run apply:test -- `
  --plan temp\BETRAYED_TEST_DRY_RUN_PLAN.json `
  --approve EXACT_PLAN_HASH
```

Before applying, the command:

1. Refuses the production guild.
2. Validates that deletion is disabled.
3. Requires the exact plan hash.
4. Connects only to the configured test guild.
5. Requires Manage Channels in the test guild.
6. Rebuilds the plan from live state and refuses drift.
7. Writes an audit log under `logs/`.

The apply engine supports category/channel creation, rename, move, allowlisted role permissions, role ordering, and category permission profiles. Review actions are skipped. It has no deletion operation.

Staff-role staging can also create/update allowlisted roles, establish Guild Master above Marshal, and ensure the private Marshal category overwrites. Discord allows a bot to grant only permissions it currently holds, so Zors Bot requires temporary Administrator in Betrayed Test for a plan that creates an Administrator role. Remove temporary Administrator and Manage Roles immediately after verification.

Marshals and Officers receive Discord's `PinMessages` permission at the role
level, allowing them to pin messages in channels they can access.

Officers receive Discord's native `ManageRoles` permission. Discord role
hierarchy limits them to assigning and managing roles below Officer, including
the configured 20-player and 40-player team roles; Marshal and higher roles
remain protected.

Officers can view and read message history in every 20-player and 40-player
team channel. Team members and Marshals retain their existing write access;
Officer visibility is read-only.

When the Raid-Helper integration is installed, its managed role can view every
20-player and 40-player team channel so those channels appear in its
event destination picker. Raid-Helper retains its integration-managed posting
permissions and receives no access to staff channels. The role is optional in
Test because the integration is installed only in Production.

All configured 20-player and 40-player team roles are mentionable by anyone who
can send a message in the current channel. The desired-state planner enforces
this setting in both Test and Production.

The configured 20-player teams include Caron's Choir. Its Discord role keeps
the apostrophe as **Caron's Choir 20 Team**, while its text channel uses the
Discord-safe normalized name `🗡️carons-choir-20-team`.

All configured 20-player and 40-player team channels are public to Discord
members. Everyone can view, read, and post in them without holding a team role.
Team roles remain mentionable and continue to identify roster membership;
existing staff and bot access remains unchanged.

The Canada 20 Team retains the existing Josh team role/channel IDs and internal
binding keys. Live roster, signup, request, storage, and response projections
replace `Josh` with `Canada` during reconstruction, while immutable historical
revisions and archives remain unchanged.

Discord does not allow a bot to place a role above its own highest role. Provisioned Guild Master and Marshal roles are ordered directly below Zors Bot. After verification, the server owner can manually move Guild Master and Marshal above Zors Bot; Guild Master remains above Marshal.

Test cleanup is a separate command. A cleanup target must be ID/name-bound and proven by an apply audit to have been created by the referenced test plan. The cleanup command refuses production and requires its own exact approval hash.

## Production convergence

`config/production-bindings.yaml` binds the approved desired state to one
production guild, one hashed inventory, and immutable existing resource IDs.

Create a fresh sanitized inventory only after explicitly repeating the
Production guild ID. This read-only snapshot includes aggregate role-member
counts but never member identities:

```powershell
$env:ZORS_ENV_FILE = "C:\env\.env"
npx tsx src/planning/snapshot-production.ts `
  --output temp\BETRAYED_PRODUCTION_INVENTORY.json `
  --approve-production-guild-id YOUR_PRODUCTION_GUILD_ID
```

Generate and hash a non-deleting production reconstruction plan:

```powershell
npm run plan:production -- --bindings config\production-bindings.yaml > temp\BETRAYED_PRODUCTION_RECONSTRUCTION_PLAN.json
npm run plan:production:hash -- temp\BETRAYED_PRODUCTION_RECONSTRUCTION_PLAN.json
```

Apply only an explicitly approved reconstruction hash:

```powershell
$env:ZORS_ENV_FILE = "C:\env\.env"
npm run apply:production -- `
  --plan temp\BETRAYED_PRODUCTION_RECONSTRUCTION_PLAN.json `
  --approve EXACT_RECONSTRUCTION_HASH
```

The production apply command verifies the bound inventory, regenerates the
saved plan, checks live drift before the first write, rejects deletion actions,
and writes an audit under `logs/`.

Resources absent from desired state are handled by a separate exact-ID
retirement plan:

```powershell
npm run plan:production:retirement -- temp\BETRAYED_PRODUCTION_RECONSTRUCTION_PLAN.json > temp\BETRAYED_PRODUCTION_RETIREMENT_PLAN.json
npm run plan:production:hash -- temp\BETRAYED_PRODUCTION_RETIREMENT_PLAN.json

$env:ZORS_ENV_FILE = "C:\env\.env"
npm run retire:production -- `
  --plan temp\BETRAYED_PRODUCTION_RETIREMENT_PLAN.json `
  --approve EXACT_RETIREMENT_HASH
```

Retirement permanently deletes channel history and removes roles from
members. The executor requires separate exact approval, a zero-action
reconstruction state, safe channel-before-category and role-last ordering,
full target preflight, and zero overlap with desired bound resources.
