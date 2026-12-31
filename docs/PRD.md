# CubeMeet - Product Requirements (PRD)

All requirements below are approved unless listed in `DECISIONS_AND_OPEN_ITEMS.md` as open. Do not silently change them. Deferred features are listed in section 17 and must not be built initially.

This text follows the final design (owner, 27 Dec 2026). What is already built is in `IMPLEMENTATION_STATUS.md`; the screens, by number, are in `SCREENS.md` and in Figma. People read "live" and "finished"; the statuses in this text and in the database keep their names (Ongoing, Completed, Concluded).

## 1. Project overview

CubeMeet is a platform for organizing and managing cubing competitions and meetups, particularly speedcubing competitions.

Available as: Android app (downloadable APK), iOS app, web app. All platforms share the same backend, database, user accounts, communities, Cubemeets, and competition results and records.

The product should be comprehensive but intuitive. Avoid unnecessary complexity, excessive roles, redundant services, and features that do not meaningfully improve the user experience.

## 2. Technology stack and architecture

- React Native, Expo, Expo Router, TypeScript, NativeWind / Tailwind CSS
- Supabase: PostgreSQL, Auth, Storage, Realtime, Row Level Security (RLS)
- One Expo codebase for Android, iOS and web (Expo web support). No separate Next.js app.

Backend approach (same direct-Supabase approach as PisoPulse):
- The app talks directly to Supabase with the Supabase client wherever practical.
- PostgreSQL for persistent data; Supabase Auth for authentication and sessions; RLS for authorization and data protection.
- PostgreSQL functions/RPC for secure transactional and atomic operations.
- Realtime for live updates; Storage for profile pictures, cover images and permitted attachments.
- Edge Functions only when server-side execution, secrets or external integrations are necessary.
- Do not introduce: a custom API server, a permanently running background worker, a separate Next.js app, a complicated monorepo, additional hosting providers. Only add a separate backend service when a specific requirement cannot be handled safely or reliably by Supabase.

Scrambles are generated on the phone with cubing.js. TNoodle is not used and no separate service is needed (section 11).

Security requirements:
- Never expose Supabase service-role keys in the app.
- Never rely on client-side checks as the only authorization mechanism.
- Apply RLS to all appropriate tables; validate all inputs.
- Use secure database functions for privileged or transactional operations.
- Prevent users from modifying records they do not own or manage; enforce permissions on the backend.
- Protect against duplicate submissions and concurrent updates; use constraints and transactions.
- Do not weaken security to make direct access easier.

Cost and hosting: no paid hosting commitment at the start; prefer Supabase free-tier capabilities during development; do not assume Railway, Render, Fly.io or similar is required; explain any unavoidable hosting requirement before introducing it; keep production deployment decisions separate from initial development.
## 3. Development instructions

- Start from scratch: do not reuse the old CubeMeet API, worker, schema, migrations or structure.
- Work in well-defined phases. Per phase: explain the intended implementation briefly, identify database changes, implement, add tests, run formatting/linting/type checking/tests, fix issues, update documentation, record completed and remaining work.
- Maintain: README.md, CLAUDE.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/IMPLEMENTATION_STATUS.md, docs/DECISIONS_AND_OPEN_ITEMS.md, docs/ROADMAP.md, docs/RECOVERY.md.
- Working rules: do not repeatedly ask answered questions; treat requirements as approved unless marked unresolved; ask one question at a time and only when necessary; recommend sensible solutions when details are undecided; do not silently change requirements; identify contradictions before implementing them; do not invent excluded features; avoid unnecessary abstraction and overengineering; preserve existing work; never overwrite or delete important files without checking; keep the project buildable at every major milestone.
- "Go with your recommendations" means approval.
## 4. Communities

Membership:
- Open, approval-based or private membership. The community owner can change the membership type.
- Communities are discoverable to logged-in users, except private ones: only people with the link can see and join those. Membership rules still govern member-only functionality.

Roles:
- One owner at a time. Ownership belongs exclusively to the owner and can be transferred to another registered user; the recipient must accept.
- Keep community roles simple. Community permissions are separate from Cubemeet permissions.

Deletion: deleting a community deletes its community records and its Cubemeets that are not finished. Finished Cubemeets stay with their results and become independent.

Invitations:
- Owners can invite existing platform users via in-app notifications; recipients accept or decline.
- Invitations never expire; senders can withdraw pending invitations.
- Duplicate invitations are prevented. Invitations cannot bypass membership rules.

Profiles and sharing:
Moved to section 21 (Future updates).

## 5. Cubemeet management

### 5.1 Types
- Independent Cubemeets and community-associated Cubemeets.
- Any registered user can create an independent Cubemeet.
- A regular community member can organize a community-associated Cubemeet without community admin permissions.
- Community roles and Cubemeet roles are independent.

### 5.2 Roles (three only: Creator, Organizer, Participant)
Creator:
- Owns the Cubemeet; appoints and removes organizers; manages all functionality.
- Has exclusive authority to conclude or permanently delete the Cubemeet.
- Can transfer ownership.

Organizer:
- Helps manage the Cubemeet; cannot exercise creator-only permissions; can also participate.
- Cannot appoint or remove other organizers.

Participant:
- Registers for events, participates in rounds, views applicable competition information and results, submits and manages solves according to the rules.

Creators and organizers may participate without receiving ranking or results advantages.

### 5.3 Organizer management
- Only the creator can appoint or remove organizers. Any registered user can be appointed, including an existing participant.
- Appointment does not require acceptance. Newly appointed organizers receive notifications.
- Removing an organizer immediately revokes management permissions but does not remove their participant registration.
- Appointments and removals are recorded in Activity History. No organizer changes after conclusion.

### 5.4 Ownership transfer
- The creator initiates the transfer; the recipient must be a registered user and receives an in-app notification; they accept or decline.
- Until acceptance the original creator retains ownership.
- After acceptance the recipient becomes creator and the previous creator becomes an organizer. Only one creator exists at a time.
- Transfers do not expire. The original creator can withdraw a pending transfer.
- Declines and withdrawals are recorded in Activity History. The creator can initiate another transfer later.
### 5.5 Creation workflow
Steps: 1. Details, 2. Events (with their rounds), 3. Review, which shows what people will see (6.1 to 6.11).
- Only the Cubemeet name is required. Other details: description, location, start and end dates, community.
- Creating makes the scrambles of every round on the phone; this can be skipped and done later.
- Drafts: saved only when the creator chooses Save draft (no autosave; leaving with unsaved values asks first); allow multiple drafts; the creator can resume drafts at the step they were on when saved; only the creator can access and delete their drafts.
- Completing creation immediately activates the Cubemeet. No separate publishing step or unpublished status.
- A Cubemeet can be created without events or rounds and begins with Upcoming status.
- Duplicate Cubemeet names are allowed.

### 5.6 Community association
- A Cubemeet can be independent or associated with a community; the association can change later and can become independent again.
- Changing association does not transfer ownership. Changes are recorded in Activity History.

### 5.7 Location
Three types:
- Physical: venue name, address, optional instructions.
- Online: optional platform details, meeting link.
- Not specified: location can remain blank.

### 5.8 Dates and time zones
- The creator selects dates, times and time zone. Store the original selected time zone.
- Display converted local times to other users; preserve visibility of the original time zone.
- Creators and organizers can change schedules before conclusion, including while Ongoing.
- Notify participants of schedule changes; record old and new values in Activity History.
- Schedule changes do not automatically change Cubemeet status.

### 5.9 Statuses
Upcoming, Ongoing, Concluded.
- Kind: Competitive (the default; its times count for records) or Casual (standings and winners, but no records). It can change until the start.
- Dates never change a status. The creator or an organizer starts the Cubemeet; this starts no round. Only the creator can finish it ("Finish Cubemeet").
- Finishing is permanent: results become final, records count, and nothing can be changed. No reopening.
- Cancellation is treated as deletion. No separate Cancelled status.
### 5.10 Editing details
Creators and organizers can edit before conclusion: name, description, cover image, location and online details, dates and times.
- Description and cover-image changes are recorded but do not require participant notifications.
- Location and schedule changes notify participants and record old and new values.

### 5.11 Event and round modifications
Creators and organizers can add, edit and remove events and rounds before conclusion, including after registration opens.
- If removal affects registrations or solves: require confirmation; warn about affected participants and data; permanently delete associated registrations and solves; record removal in Activity History; no undo or restoration initially.
- Event format changes after solves exist require confirmation, recalculation, Activity History and notifications.

### 5.12 Deletion
Only the creator can permanently delete a Cubemeet, before it starts, while it is live or after it is finished. The creator always types its name to confirm.
- Permanently deletes associated events, rounds, registrations, solves and records.
- The shareable URL and QR code become invalid; the Cubemeet is removed from discovery; participants are notified.

### 5.13 Discovery and sharing
- Published Cubemeets are discoverable, except private ones and those of a private community. A private one opens for its people and for whoever has its link. Community membership is not required to discover the others.
- Without an account people can look at Cubemeets: name, date and time, place, description, events, whether it is live and whether joining is open. They never see who goes, how many, the organizers, times or the meeting link. Joining asks them to log in or sign up and then returns to the same Cubemeet.
- The list has three parts: Coming up (live ones first, then by month), Mine, Finished. Search covers name and place.
- Users can preview Cubemeets before joining.

### 5.14 Cover images
Moved to section 21 (Future updates).

## 6. Registration and participants

### 6.1 Eligibility
- All registered platform users are eligible. No community membership requirement. No additional eligibility restrictions initially.
- Registration is automatic: no organizer approval and no pending approval queue. The button says "Count me in".

### 6.2 Capacity
- Optional maximum participant capacity; unlimited by default.
- Registration automatically closes when full. Withdrawal or removal frees a slot.
- Creators and organizers can change capacity. Decreasing capacity below the current participant count does not remove existing participants.
- Changes are recorded in Activity History.

### 6.3 Registration deadline
- Optional deadline; none by default. Registration automatically closes at the deadline.
- Creators and organizers can manually close or reopen registration regardless of deadline.
- Changing the deadline does not automatically reopen manually closed registration.
- Deadline changes notify participants and are recorded.

### 6.4 Event registration
- Participants can register for multiple selected events; they do not have to enter every event.
- They can add or remove event registrations while registration is open. Changes are isolated to the selected event.
- No registration changes after conclusion.
- There is no separate round registration. Event registration makes participants eligible for applicable rounds; organizers manage advancement.
- Picking no event while registering is allowed. When a Cubemeet is full, registered people can still change events; after a manual close or passed deadline they cannot. An event that has ended can only be joined when it has one round, which opens again (section 8.3).

### 6.5 Withdrawal and removal
Participants can withdraw from an entire Cubemeet or an individual event before conclusion. Withdrawal:
- requires confirmation; permanently deletes relevant registrations, round assignments and solves;
- notifies the creator and organizers when an event is dropped; is recorded in Activity History;
- allows re-registration if registration remains open.

Creators and organizers can remove participants from an entire Cubemeet or an individual event before conclusion. Only the creator can remove an organizer's registration, and the creator cannot be removed. Removal:
- requires confirmation; permanently deletes associated registrations, assignments and solves;
- notifies the affected participant; is recorded in Activity History;
- does not restore previous data if the participant registers again.

### 6.6 Participant lists
Visible to all logged-in users. Display: display name, username, profile picture, registered events, round assignments, qualification information, results according to the visibility rules. Do not expose private account information.
- Alphabetical by display name; search by display name or username across the entire list.
- Pagination or load more; total participant count; clickable profiles; consistent mobile and web behavior.

### 6.7 Registration confirmation
Moved to section 21 (Future updates).

## 7. Events and rounds

Support the 17 official WCA events plus FTO. Clock becomes inactive from July 2027. Custom Events are deferred.

### 7.1 Event status (derived from round statuses)
- Upcoming: all rounds are Upcoming.
- Ongoing: at least one round is Ongoing and not all rounds are Completed.
- Completed: all rounds are Completed.
- An event with no rounds remains Upcoming.

### 7.2 Round status
- Upcoming, Ongoing, Completed.
- An organizer starts Round 1 of an event, once the Cubemeet is live.
- A round finishes by itself when everyone in it has all their attempts. No one has to press anything. A round with nobody in it does not finish.
- Deleting or resetting a time in a finished round makes it live again if the next round has not started; otherwise it stays finished and that average is blank.
- An organizer starts the next round from the finished one (section 8.2). If someone is not done, starting the next round finishes this one; the last round then has "Finish", which names who will not be ranked.
- A start can be undone until the new round has its first time. The round then gets a new first scramble, because someone may have seen the old one: a spare, or one the phone makes.
- A finished round does not prevent late registration or corrections. Time of day never changes a status.

### 7.3 Round progression
- Later rounds follow earlier rounds. No separate round registration. Organizers manage advancement.
- Participants can view assigned rounds.
- Each round starts with a clean solve set; no solve carryover between rounds.
- Rounds are sequential; arbitrary reordering is not supported.
- Rounds can be added at any time, including after a previous round has been completed.

### 7.4 End of an event
- An event ends by itself when its last round finishes. That round's top three are the winners; ties share a place.
- The last round is called the Final. There is no End Event or Reopen button.
- Adding a round to an ended event opens it again; the winners are then those of the new last round.
- Times can still be corrected after an event has ended, until the Cubemeet is finished.
- Once the Cubemeet is finished, events cannot be changed.

## 8. Qualification and advancement

Supported methods: Top N, Top X%, 100%. Default: 100%.
Organizers configure qualification before a round starts.

Rules:
- Each round has independent qualification settings.
- The system calculates candidates; organizers see that list, already ticked, before the next round starts.
- All participants tied at the qualification cutoff advance, even if this exceeds the configured quota.
- DNF is evaluated according to the selected solve format.
- Participants with only DNF or DNS, or no solves, never advance.
- Incomplete results count: anyone with a successful solve is placed in the live standing.
- Top X% rounds down, with at least one person. The WCA 25 percent minimum is not enforced.
- Manual overrides are supported: an organizer can swap people, but the number of places stays fixed. When everyone advances there is nobody to swap in, so people can be left out; at least one goes on.

### 8.1 Live qualification
During an ongoing round:
- Participants see live rankings and who is currently within qualifying positions.
- Qualification indicators update in real time.
- Organizers can change qualification settings after a round starts, with confirmation. Rankings update immediately. No notification is sent for a rule change.

### 8.2 Final advancement
Starting the next round opens the list of who is included (4.10 to 4.14).
- It is ticked by the rule. Taking someone out leaves a free place, and the round cannot start until someone else is ticked (except when everyone advances). A tie at the cutoff adds a place. People who have not finished are named.
- Starting saves the list and starts the round in one step. Each newly advanced person gets one notification.
- If a result changes after that and someone else should be in, organizers see a card with Keep and Swap. Swap warns when it deletes times.

### 8.3 Late registration and assignments
- Late registration is allowed while registration remains open, even after rounds have started or completed.
- People registered for an event join round 1 automatically. So does someone who joins late, also when a later round has started. A finished Round 1 opens again unless the next round has started. Later rounds are filled by advancement or by organizers.
- Round 1 cannot be filled or emptied by hand: removing a person there removes them from the event. Organizers can add people to or remove them from a later round once it is Ongoing or Completed, before conclusion.
- Round membership changes send no notifications.
- Removing someone from a round permanently deletes their solves in that round. Reassigning does not transfer solves.
- Changing qualification criteria after assignments requires confirmation. The system recalculates the suggested list, keeping manual overrides separately; nothing moves until an organizer starts the next round or answers the card in 8.2.
## 9. Solve submission and management

### 9.1 Who can manage solves
From the start of a round until the Cubemeet is finished, with no time limit, also after the round or the event has finished:
- Participants can record, edit and delete solves for any participant. Participants can change penalties.
- Creators and organizers can also record, edit and delete solves for any participant.
- There is no need to record who originally entered a solve.
- Corrections, deletions and administrative actions are recorded in Activity History with actor and timestamp.

### 9.2 Solve entry
- Manual entry: solve time and penalty (None, +2, DNF).
- Tapping a person opens their next attempt with its scramble; tapping a time shows it and lets you fix it. This is the only way in. Attempts go in order (11.6); a saved one can be solved again, and its old time stays until the new one is saved.
- Integrated timer with WCA inspection. Hold to start, tap to stop. A stopped time saves by itself; +2, DNF and the next attempt are on the same screen. If saving fails, the time stays on the screen.
- External Stackmat integration is deferred, but the architecture should allow it later.

### 9.3 Inspection
- 15 seconds or more: +2. 17 seconds or more: DNF. Optional 8-second and 12-second warnings.
- Verify the thresholds against the applicable official WCA rules before implementation (open item 4).

### 9.4 DNS and DNF
DNS and DNF are distinct.
- No submitted attempt does not automatically mean DNS. If no attempts have started, there is no result yet.
- Only creators and organizers can mark DNS. DNS is treated as the worst attempt under applicable format calculations.
- Organizers can correct DNS to a valid solve or DNF. Changes recalculate results.

### 9.5 Precision and penalties
- Solve times use hundredths of a second; truncate rather than round (12.349 becomes 12.34). Singles of 10 minutes or more use whole seconds.
- Averages and means are rounded to hundredths.
- +2 adds two seconds before result and ranking calculations.

### 9.6 Solve formats
Initial formats: Best of 1, Best of 2, Best of 3, Best of 5, Mean of 3, Average of 5 (3x3 Blindfolded needs Best of 5; 4x4 and 5x5 Blindfolded Best of 3). Custom formats are deferred.
Follow official WCA rules for DNF/DNS and format calculations; verify exact rules before implementation (open item 4).
- Best-of formats use the best valid attempt.
- Average of 5: remove best and worst, average the remaining three; one DNF/DNS is the worst attempt; more than one results in DNF.
- Mean of 3: any DNF/DNS results in DNF.
- Ties in averages or means are resolved by comparing the best individual attempt. If best attempts are also identical, participants share rank.
- Use competition ranking: 1, 2, 2, 4.

### 9.7 Incomplete results
- Submitted solves appear immediately. Show the best single when available.
- Keep the average blank until all required attempts are submitted.
- Incomplete results are excluded from official rankings but count in the live standing used for advancement.
- A complete attempt set resulting in DNF displays DNF. Blank average means incomplete; DNF means complete but unsuccessful.

### 9.8 Solve visibility
Participants can see other participants' submitted individual solve times, penalties, DNF/DNS, and current results and rankings. Unsubmitted attempts remain hidden. Organizers cannot hide individual solve results from participants.
### 9.9 Editing after a round has finished
- The same people can still enter and correct solves until the Cubemeet is finished (9.1).
- Results recalculate; no notification is sent.

### 9.10 Reopening rounds
There is no reopen button. A finished round becomes live again when someone joins late (8.3), as long as the next round has not started.
- Existing solves are preserved; results and qualification update.
- No notification is sent.
- Reopening preserves data; resetting deletes data.

### 9.11 Changing round solve format
Creators and organizers can change the solve format after solves have been submitted, provided the parent Cubemeet is not concluded.
- Require confirmation and explain: previous and new formats, number of attempts counted, whether additional attempts are needed, possible effects on rankings and qualification.
- If the new format needs more attempts: preserve existing solves; average stays blank until complete; incomplete results remain excluded.
- If the new format needs fewer attempts: retain all existing solves; use the first N attempts for the new format; remaining attempts are retained but excluded from the result.
- No notification is sent.

### 9.12 Resetting solves
Creators and organizers can reset all solves for one participant in a round, or all solves in an entire round.
- Require confirmation. Deletion is permanent and cannot be undone.
- Recalculate results. No notification is sent.

### 9.13 Disputes and Flag Solve
Moved to section 21 (Future updates).

### 9.14 Solve timestamps
- Automatically record original submission timestamp and last-modified timestamp. Preserve the original; update last-modified after edits.
- Display in the viewer's local time. No manual timestamp editing. Include timestamps in solve history.

### 9.15 Scramble association
- Each solve is linked to its scramble whenever the round uses scrambles. Each attempt has one assigned scramble.
- Participants and organizers can view the scramble alongside the solve. Editing a solve does not change its scramble association.
- Rounds without scrambles can still accept solve entries.

### 9.16 Solve history
Moved to section 21 (Future updates).

## 10. Results, rankings, PRs and CRs

### 10.1 Results
- Live results during competition; singles; averages and means; event and round rankings; participant performance; podiums.
- Results remain visible after event completion and Cubemeet conclusion. After conclusion, results are read-only under the normal management workflow.

### 10.2 Exports
An event's result can be shared as a picture (R24, `docs/SCREENS.md` page 14). The other exports moved to section 21 (Future updates).

### 10.3 Personal Records (PRs)
- Only concluded Cubemeets count toward official PRs. Independent and community-associated Cubemeets both count, Casual ones don't.
- Organized by WCA event; track best single and average; link each record to Cubemeet, event, round and date.
- A new PR replaces the current PR.
- Do not show PR count in the profile overview.

### 10.4 Community Records (CRs)
- Supported; displayed as profile achievements; attributed to the relevant community; based on finalized results of Competitive Cubemeets.

### 10.5 What a profile shows
- Records: per event the best single or average (a switch) with the Cubemeet where it was set, then the community records the person holds.
- Results: pick an event; every finished Competitive Cubemeet with its rounds, and in each the place, the average and the solves.
- Cubemeets: the finished ones the person took part in, Casual ones too, by month; each opens.
- No totals (Cubemeets, events, rounds, solves, records).
- During a live round a time that beats a personal or community record is marked, not in a Casual one. It becomes official when the Cubemeet is finished.

### 10.6 Record recalculation
Corrections to finalized results must automatically recalculate affected records.
- Recalculate affected rankings and records; award newly qualified PRs or CRs; update or restore previously held records when appropriate; preserve record history rather than silently overwriting it.

Post-conclusion corrections are not built for now (section 21).
## 11. Scramble management

Current rules (these win over anything below that differs): scrambles are generated on the phone with cubing.js (random-state, not the official WCA program), entered with a move pad, or pasted (Clock and Square-1: paste only). TNoodle is not bundled and nothing is generated on a server. Everyone in a round solves the same set, with spares. No notification is sent when a scramble is replaced. Manual lines get a basic per-event character check only.

### 11.1 General requirements
- Store scrambles persistently. Enforce access control.
- Support manual entry and import as fallback. Every round has spares.
- Prevent participants from accessing scrambles before their intended release.
- Show the licence notice of cubing.js in the app before release (open item 3).

### 11.2 Global one-time-use uniqueness
A scramble must never be reused across the entire platform: across attempts, rounds, events and Cubemeets. A scramble assigned once cannot be assigned again anywhere, even in a different Cubemeet.
- Deleting a Cubemeet, round or solve must not make an already-used scramble available again.
- Enforce uniqueness in the database, not merely through client-side checks.

### 11.3 Supported events
- Initially support official WCA events for which the selected scrambling system provides compatible scrambles (open item 5).
- Generate according to the selected event. Allow manual entry when automatic generation is unavailable.
- Custom Events remain deferred. Design the event catalog to accommodate future additions.

### 11.4 Scramble Manager
Manage has a Scrambles page for creators and organizers: every event and round with how many are ready and how many are spare, a button to make missing ones, and a sheet to add your own, one on each line, with duplicate warnings. A round shows its scrambles only after it has started. Participants cannot open it.

### 11.5 Generation and assignment
- Creators and organizers can generate scrambles in batches, or enter and paste them. The first ones fill the attempts, the rest are spares.
- Participants cannot choose or replace their own scrambles.
- Unassigned scrambles can be kept as reserves. The system checks global uniqueness before assignment.

### 11.6 Scramble visibility
- Upcoming round: scrambles remain hidden from everyone, organizers included. Organizers see how many there are.
- Ongoing round: attempts go in order. The next one opens when every attempt before it has a result (a time, DNF or DNS). Anyone in the Cubemeet sees the scrambles of the attempts a person solved and of their next one, for themselves or for someone else, even if they have not solved it yet (owner, 30 Dec 2026).
- Completed attempt: its scramble remains visible alongside the solve record.
- Organizers can view the whole list of a started round, spares included. Participants see it attempt by attempt.
- No Reveal Scramble button: the scramble appears automatically when an attempt is opened in an ongoing round. Displaying the scramble does not start the timer.
### 11.7 Assignment order
- Scrambles are assigned in order. There is no rearranging by hand.
- Global uniqueness is checked on assignment.

### 11.8 Replacing scrambles
An assigned scramble can be replaced only before the corresponding attempt begins.
- Replacement must pass global uniqueness validation. The original scramble is permanently retired and cannot be reused.
- No replacement after the attempt begins.
- One person can get a redo: a spare for that person only, on an attempt without a time.
- Record replacements in Activity History.

### 11.9 Validation and reserves
Manually entered and imported scrambles must: pass event-specific notation and format validation; be rejected if invalid or malformed; give clear validation errors; pass global uniqueness checks; never bypass global uniqueness restrictions.

Reserve pool:
- Generate more scrambles than immediately needed; additional batches can be generated whenever needed.
- Unassigned reserves remain hidden from participants.
- Assigning a reserve permanently consumes its one-time-use availability.
- Unassigned reserves can be deleted. Assigned or previously used scrambles cannot return to the reserve pool.
- Warn organizers when reserves are running low.

If automatic generation fails: explain the failure; allow retry; allow manual entry or import of valid scrambles; do not save partially generated or invalid batches; preserve successfully generated scrambles from earlier batches.

### 11.10 Audit rules
- Do not create a separate scramble generation/assignment audit log.
- Do not add a separate audit trail for scramble generation, importing, assignment or unassigned scramble deletion.
- Existing Activity History rules still apply to relevant competition-management actions, such as replacing an assigned scramble.
## 12. Announcements and Activity History

### 12.1 Announcements
Moved to section 21 (Future updates).

### 12.2 Activity History
Moved to section 21 (Future updates).

## 13. Notifications

In-app notifications. The Android app can also show three of them on the phone, when the person turns them on in Settings: an event ended, a Cubemeet started, a new public Cubemeet (at most 4 a day).

Categories include: event and round updates; qualification decisions; ownership transfers; registration and participant updates; other important competition updates.

- Users can independently disable notification categories, except security notifications (later, section 21).

Notification page:
- Mark one or all as read; clear all (no delete per notification); show unread count.
- Retain indefinitely until cleared. Read notifications remain. Cleared notifications cannot be recovered.
- Deep links to relevant content.
- Three groups: Waiting for you (with the answer buttons in the row), Today, Earlier.
## 14. User profiles and social features

Profiles are visible to logged-in users. Users can edit profile picture, display name and an optional bio. No private profiles initially.

### 14.1 Friends
- Send, accept, reject and cancel friend requests; view incoming and outgoing requests.
- Re-send after rejection, subject to anti-spam.
- Friendships become mutual only after acceptance. Friend lists are visible.
- Search by display name or username; alphabetical by display name.
- Unfriending does not erase competition records or historical activity.
- No Block/Unblock initially. No Friend Activity Feed initially.

### 14.2 Global user search
- Search display name and username. Show picture, name, username and relationship status. Manage requests directly.
- Exclude deleted or suspended accounts. Relevance-based sorting. No advanced filters.

### 14.3 Home and getting around
- Four tabs: Home, Cubemeets, Communities, Profile.
- Home shows the one Cubemeet that matters now, with a cube that carries its people. The order is fixed: live and your solves wait; live and you are in it; live and you can still join (one with friends first); live and closed; your next one; the next one you could join; one that just ended; nothing planned.
- Below it, only when there is something: Waiting for you (rounds you run that need a tap), Also live, Lately, Coming up.
- Lately lists records, podiums and friends who are going. The app writes it. No posts, likes or comments.
- Without an account Home shows where and when, never who.

### 14.4 First visit
- A short intro, then Create account, Log in or Look around. Signing up asks for the display name, the username, then email and password, one screen each.
- The display name and the username are never tied together: the username starts empty.

## 15. Account and security

- Open registration. Email verification.
- Unique permanent username, 3 to 20 letters, numbers or underscores; case-insensitive.
- Changeable display name, 1 to 40 characters.
- Unique verified email.
- Password: minimum 8 characters, uppercase, lowercase and number; special characters optional.
- Login using username or email. Persistent sessions. Forgot password and username.
- Account switching (Android and iOS; web later): several accounts stay signed in on one device and can be switched without the password. Passwords are never stored. An expired session asks to log in again. Log out removes only the current account.
- Rate limiting and account-enumeration protection. Security notifications. Session management and revocation.
- Permanent account deletion with confirmation. Preserve historical competition records as "Deleted User" where appropriate.
- No age restrictions or date-of-birth collection. Google sign-in deferred.
- Terms of Service and Privacy Policy are required.
- Historical competition records must not accidentally disappear when a user account is deleted. Account deletion, ownership transfer and data-retention rules must be designed carefully (open item 6).
## 16. Help, feedback and platform requirements

### 16.1 Help and Support
Moved to section 21 (Future updates).

### 16.2 Feedback
- Categories: 1. Bug Report, 2. Feature Request, 3. Improvement Suggestion.
- Require title and description. Screenshots are optional.
- After submission show: confirmation, unique reference number, category, submission title.
- No public voting, discussion, tracking, editing or deletion of submitted feedback.

### 16.3 Appearance and accessibility (initial version)
- Light mode only. English only. Automatic regional date/time formatting. Metric units by default.
- Dark mode and additional languages are future features.

### 16.4 Performance and offline behavior
- Helpful empty states; loading indicators and skeleton screens; duplicate-submission prevention; retry and error handling.
- Plain-English errors; preserve user input after errors.

## 17. Deferred features - do not implement initially

Keep these in a separate future-feature backlog. Do not implement them simply because they seem useful.
- Cubemeet Discussion Boards
- Participant-to-participant Chat
- Cubemeet Activity Feed
- Friend Activity Feed (the small Lately list on Home is in, section 14.3)
- Phone notifications on iOS and the web, and other kinds than the three in section 13
- Google Sign-in
- Dark Mode
- Additional languages
- Announcement image attachments
- Custom Events
- Advanced analytics
- Advanced discovery filters
- Account deactivation
- Image galleries
- QR customization
- Advanced image editing
- External Stackmat integration
- Custom solve formats
## 18. Important unresolved decisions

Do not silently invent answers. Document them and resolve them before the relevant implementation phase. Do not ask about already approved requirements.
1. Authorized post-conclusion result correction policy.
2. Detailed statistics beyond the already approved profile statistics.
3. Licence notice of cubing.js in the app before release.
4. Exact WCA calculation and inspection-rule verification.
5. Final event-specific scramble support.
6. Exact account deletion and historical record retention behavior.
7. Remaining permission edge cases across Creator, Organizer, Participant, logged-in nonparticipant and logged-out visitor.
8. Remaining round/qualification interactions, particularly manual overrides and recalculation after confirmed advancement.

## 19. Initial development plan

### Phase 0 - Project foundation and architecture
Confirm the simplified architecture; identify genuine limitations of direct Supabase integration; explain whether TNoodle needs a separate service; propose a simple folder structure; define the database and authorization approach; define the development environment and tools; identify technical risks; establish the documentation. Do not create a custom API or worker unless justified by a concrete requirement.

### Phase 1 - Foundation
Create the Expo app; configure Expo Router, TypeScript, NativeWind and Supabase; establish environment variable handling and database migrations; implement RLS from the beginning; configure Android, iOS and web development; create basic navigation and application layout.

### Later phases (order decided by dependencies; see ROADMAP.md)
Authentication and profiles; communities and memberships; friendships and notifications; Cubemeet creation and management; registration and participants; events and rounds; qualification and advancement; solve entry, timer and disputes; Scramble Manager and TNoodle integration; results, rankings, PRs and CRs; announcements and Activity History; archives, sharing, QR codes and exports; help, feedback, accessibility and final platform testing.

## 20. Initial response requirement (completed)

The first response was a proposal (understanding, architecture, removable components, separate-service needs, folder structure, risks, phased roadmap) and implementation waited for approval. This was done and approved in the Phase 0 conversation.

Guiding principle: preserve the product requirements, simplify the architecture, and do not sacrifice features merely to simplify the implementation.

## 21. Future updates

Moved out of the current release (owner, 23 Dec 2026). Do not build until the owner asks. Where the sections above mention Activity History, disputes or cover images, that part waits for the matching item here.

### Community pictures, sharing, links and QR (from 4)
- Profile pictures; permanent unique shareable URLs; Copy Link; native sharing; QR code display and download.
- Image cropping and repositioning; default images when no image is uploaded.

### Cubemeet links, sharing and QR (from 5.13)
- Permanent unique shareable URL; Copy Link; native sharing; QR code display and download.
- Logged-out users authenticate and return to their intended page. Links remain valid until deletion.

### Cubemeet cover images (5.14)
- Landscape crop; upload, replace and remove; default image when absent; crop, reposition and preview; optimize images.
- Validate actual file contents, formats, sizes and dimensions; reject corrupted or invalid files; prevent executable uploads.
- No galleries or advanced image editing initially.

### Registration confirmation view (6.7)
After successful registration display: Cubemeet name, successfully registered events, registration date and time, current registration status, link to the Cubemeet and its events.
- Send an in-app confirmation notification; allow navigation directly to registration details.
- If registration fails, explain why and preserve user selections.

### Disputes and Flag Solve (9.13)
Participants can flag their own and other participants' solves. Creators and organizers can flag any solve, including their own.
- A reason is required. Flags notify creators and organizers. A flag does not automatically change a result.
- Organizers review and either correct or dismiss the dispute.
- The person who submitted a flag cannot resolve that same dispute; another eligible creator or organizer must. If no other eligible person is available, the dispute stays open until someone eligible can review it.
- One active dispute per participant per solve.
- After dismissal the same issue cannot be repeatedly submitted; new evidence or a different issue can justify a new flag. Organizers can reopen a dismissed dispute before conclusion when there is new evidence or a different issue; reopening requires a reason, notification and an Activity History entry.
- Resolution explanation is optional and visible to the flagger.
- Statuses: Resolved - Corrected; Resolved - Dismissed.
- Flagging and resolution actions are recorded and notifications are sent.
- No new flags after Cubemeet conclusion. Unresolved flags cannot change finalized results.

### Solve history (9.16)
- Participants can view their own detailed solve history. Creators and organizers can view solve histories of all participants in their Cubemeet.
- Show: submitted times, penalties, Cubemeet/event/round, solve date and time, final adjusted result, whether a solve was edited or deleted where applicable.
- Deleted solves do not need separate entries in solve history.

### Exports: PDF, CSV, PNG (10.2)
- PDF, CSV, PNG (the picture of an event's result is built, 10.2). PNG exports include overall rankings, individual round results and individual participant results.
- Exports reflect the latest results. PDF and CSV are available to authorized users and visitors to public Cubemeet Results pages.
- Export branding can include: app accent color, Cubemeet cover image, community logo or optional independent Cubemeet logo, Cubemeet name.

### Competition History (from 10.3)
Historical records remain accessible through Competition History.

### Detailed statistics (from 10.5)
Detailed statistics (solve-by-solve analytics, performance progression, total +2/DNF counts) remain pending confirmation (open item 2).

### Post-conclusion result correction (from 10.6)
UNRESOLVED POLICY CONFLICT (open item 1): concluded Cubemeets are normally permanently read-only, but finalized-result corrections must be able to trigger record recalculation. Do not silently weaken the permanent-conclusion rule. First propose a narrowly scoped post-conclusion correction process covering: who can authorize or perform the correction; which fields can be corrected; required reason and confirmation; participant notifications; preservation of original finalized values and correction history. Do not implement this exception until the policy is approved.

### Announcements (12.1)
- Creators and organizers can publish announcements. Participants receive in-app notifications. Newest announcements appear first.
- Creators and organizers can edit and delete announcements while the Cubemeet is ongoing. Announcements remain visible in concluded archives.
- Text-only initially. Support bold, italic, lists, clickable URLs, line breaks and paragraphs.
- No comments or reactions. Image attachments are deferred.

### Activity History (12.2)
- Record who performed an action, what happened, when it happened, and old and new values where applicable.
- Activity History is separate from a future Activity Feed. Do not include a Cubemeet Activity Feed in the initial version.

### Notifications (from 13)
- Announcements, new PRs and CRs, Cubemeet conclusion, and disputes.
- Turning notification kinds off.

### Help screen and contact email (16.1). Terms of Service and Privacy Policy stay in Settings now.
FAQs, guides, contact email, Terms of Service, Privacy Policy. No ticketing system or live chat initially.

### Accessibility pass (from 16.3)
- Text scaling, screen reader labels, sufficient contrast, keyboard navigation on web, reduced motion where practical.

### Offline awareness (from 16.4)
- Basic offline awareness; cached viewing where practical. No critical offline actions or submission queue initially.

### iOS and web testing
- Final testing on iOS and web. Almost everything has been checked on the Android emulator only.
