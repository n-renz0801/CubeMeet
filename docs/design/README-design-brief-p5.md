# CubeMeet Phase 5 (Cubemeet creation, roles, sharing, cover images): screen list and design brief

Written 9 Dec 2026 (session 41). Phase 5 is designed FIRST: Renz draws or approves each screen before any database or app work. Nothing here is built. The binding rules are in `docs/PRD.md` section 5 (Cubemeet management); where this list and the PRD differ, the PRD wins. Events and rounds belong to Phase 7, registration to Phase 6, Activity History to Phase 10: Phase 5 screens only leave a quiet placeholder for them.

## Slices (proposed in session 41; Renz asked for the screens first, so the order is not yet approved)
1. Create and drafts
2. Cubemeet page and editing (statuses, Start, Conclude, Delete)
3. Roles (organizers, ownership transfer, community association)
4. Discovery and sharing (browse list, link, QR code)
5. Cover images

## Screens

| # | Slice | Screen | What it must show (from the PRD) |
|---|---|---|---|
| 01 | 1 | Entry point | Where "Create Cubemeet" lives, plus "Your drafts" with a count. The tab that hosts it is for the design session to choose against the built tabs. |
| 02 | 1 | Create, Basic Details | Name (the ONLY required field), description, location, dates and time zone, optional community, cover image placeholder (slice 5). |
| 03 | 1 | Location by type | Three types: Physical (venue name, address, optional instructions), Online (optional platform details, meeting link), Not specified (blank allowed). |
| 04 | 1 | Dates and time zone | Start and end date and time, a time zone picker. The original time zone is stored and stays visible to others; show how other people will see the converted time. |
| 05 | 1 | Review | A summary of what was entered, "Create Cubemeet" (it goes live at once as Upcoming, no publish step), "Save draft". A Cubemeet may have no events or rounds. |
| 06 | 1 | Created | A success state that leads to the new Cubemeet page and to sharing. |
| 07 | 1 | Your drafts | Several drafts allowed; each row shows its name (or a placeholder for an unnamed draft) and when it was last saved; tap to resume, delete one. Only the creator sees their drafts. Empty and error states. |
| 08 | 1 | Delete draft dialog | One confirmation, no undo. |
| 09 | 1 | Leave without saving dialog | Built session 53. No autosave: a draft is saved only by Save draft; the dialog asks when leaving with unsaved values (frames: ready, saving, error). |
| 10 | 2 | Cubemeet page, visitor and participant view | Cover or the default image, name, status chip (Upcoming, Ongoing, Concluded), dates with the original time zone and the local time, location block (physical, online link, or none), community tag if any, creator and organizers, description, Share. Quiet placeholders for events and participants (later phases). |
| 11 | 2 | Cubemeet page, creator and organizer view | Adds Edit and "Start Cubemeet" (organizers manage the start). Only the creator can Conclude and Delete. Duplicate names are allowed. |
| 12 | 2 | Edit Cubemeet | The same fields as screen 02 in the groups style of Edit community. Location and schedule changes notify participants (a one-line hint); description and cover changes do not. |
| 13 | 2 | Start, Conclude and Delete dialogs | Conclude is permanent and the page becomes read-only. Delete (creator only) is permanent: it removes events, rounds, registrations and solves, invalidates the link and QR code, and notifies participants. |
| 14 | 2 | Concluded page | Read-only state, no Edit, no Start; the status chip says Concluded. |
| 15 | 3 | Organizers | The creator appoints and removes organizers (any registered user, no acceptance needed, a person picker like Invite people). Organizers cannot appoint or remove anyone. Remove needs a confirmation. |
| 16 | 3 | Transfer ownership | Picker, confirm dialog, pending state with Withdraw, as in the community transfer. After acceptance the old creator becomes an organizer. Transfers do not expire. |
| 17 | 3 | Community association | Independent, or tied to one of the person's communities; can change later and can become independent again. Changing it does not transfer ownership. |
| 18 | 3 | Transfer offer card on the Cubemeet page | For the recipient: "wants to make you the creator" with Accept and Decline. |
| 19 | 3 | New notification rows | "You were appointed organizer" and the ownership offer (with inline Accept and Decline, like the community offer). |
| 20 | 4 | Discover Cubemeets | Every Cubemeet is visible to every signed-in user (no private toggle); search; a card shows cover, name, date, status, location type and community; loading, empty and error states. |
| 21 | 4 | Share | Copy Link, the native share sheet, and a QR code entry. The link is permanent and unique. |
| 22 | 4 | QR code | Show and download. |
| 23 | 4 | Link opened while signed out | Sign in, then return to the intended page. |
| 24 | 5 | Cover image | Choose, a landscape crop with reposition and preview, replace, remove, a default image when none is set. No galleries and no advanced editing. |

## Design questions to settle with Renz (one at a time)
- Which tab hosts "Create Cubemeet" and "Your drafts" (screen 01).
- The PRD lists four creation steps (Basic Details, Events, Rounds, Review). Events and Rounds are built in Phase 7. Should the Phase 5 flow show only Basic Details and Review, or all four with Events and Rounds shown as "later"? (Claude's lean: only the two real steps.)
- Is Basic Details one long screen in groups, or split across screens 02 to 04? (Claude's lean: one screen in groups, with the date and location pickers on their own screens.)
- How the original time zone is shown to other people (screens 04 and 10).
- What a draft with no name is called.
- What the default cover image looks like (screen 24, slice 5).

## Look and process
- Use the shared look in the handoff section "Approved design of slice 3e, Shared look": gradient header `#1B3FB8` to `#3E6CF0`, grey sheet with 28 px top corners, white 16 px groups, 44 px circle header buttons, primary, tonal and danger buttons, contrast of at least 4.5:1. The standing design brief is at the end of `CLAUDE.md`.
- Mockups are drawn one screen at a time with the chat Visualizer (flat colors; say when the real gradient differs). Renz approves each one before the next.
- Approved pictures are saved as `docs/design/p5-NN-name.png` and listed in `docs/design/README-design-reference-p5.md` with the rules that win over the picture. During the BUILD, Renz sends ONE picture at a time, only when that screen is about to be built.
