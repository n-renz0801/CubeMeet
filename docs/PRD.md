# CubeMeet - Product Requirements (PRD)

All requirements below are approved unless listed in `DECISIONS_AND_OPEN_ITEMS.md` as open. Do not silently change them. Deferred features are listed in section 17 and must not be built initially.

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

TNoodle exception: scramble generation may need a separate private service because of TNoodle's Java/JVM requirements. Investigate the simplest secure implementation. Never expose privileged credentials, generation secrets or unrestricted generation to clients. If a service is needed, keep it minimal and isolated.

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
- Open membership or approval-based membership. The community owner can change the membership type.
- All communities are discoverable to logged-in users. Membership rules still govern member-only functionality.
- No separate public/private visibility setting.

Roles:
- One owner at a time. Ownership belongs exclusively to the owner and can be transferred to another registered user; the recipient must accept.
- Keep community roles simple. Community permissions are separate from Cubemeet permissions.

Deletion: deleting a community also deletes its associated Cubemeets and community records, subject to the established data-deletion rules.

Invitations:
- Owners can invite existing platform users via in-app notifications; recipients accept or decline.
- Invitations never expire; senders can withdraw pending invitations.
- Duplicate invitations are prevented. Invitations cannot bypass membership rules.

Profiles and sharing:
- Profile pictures; permanent unique shareable URLs; Copy Link; native sharing; QR code display and download.
- Image cropping and repositioning; default images when no image is uploaded.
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
Steps: 1. Basic Details, 2. Events, 3. Rounds, 4. Review.
- Only the Cubemeet name is required. Other details: description, location, start and end dates, cover image, additional notes.
- Drafts: save automatically; allow multiple drafts; the creator can resume drafts; only the creator can access and delete their drafts.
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
- Dates do not automatically change status. Organizers can manage the start. Only the creator can conclude.
- Conclusion is permanent. Concluded Cubemeets are read-only under the normal management workflow. No reopening.
- Cancellation is treated as deletion. No separate Cancelled status.
### 5.10 Editing details
Creators and organizers can edit before conclusion: name, description, cover image, location and online details, dates and times, additional notes.
- Description, notes and cover-image changes are recorded but do not require participant notifications.
- Location and schedule changes notify participants and record old and new values.

### 5.11 Event and round modifications
Creators and organizers can add, edit and remove events and rounds before conclusion, including after registration opens.
- If removal affects registrations or solves: require confirmation; warn about affected participants and data; permanently delete associated registrations and solves; record removal in Activity History; no undo or restoration initially.
- Event format changes after solves exist require confirmation, recalculation, Activity History and notifications.

### 5.12 Deletion
Only the creator can permanently delete a Cubemeet, with confirmation.
- Permanently deletes associated events, rounds, registrations, solves and records.
- The shareable URL and QR code become invalid; the Cubemeet is removed from discovery; participants are notified.

### 5.13 Discovery and sharing
- All Cubemeets are discoverable to logged-in users. No public/private toggle. Community membership is not required for discovery.
- Users can preview Cubemeets before joining.
- Permanent unique shareable URL; Copy Link; native sharing; QR code display and download.
- Logged-out users authenticate and return to their intended page. Links remain valid until deletion.

### 5.14 Cover images
- Landscape crop; upload, replace and remove; default image when absent; crop, reposition and preview; optimize images.
- Validate actual file contents, formats, sizes and dimensions; reject corrupted or invalid files; prevent executable uploads.
- No galleries or advanced image editing initially.
