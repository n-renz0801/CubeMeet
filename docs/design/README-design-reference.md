# CubeMeet communities: approved screen designs (reference pictures)

Approved by the owner on 8 Dec 2026 (slice 3c). The binding rules, sizes and copy are in `docs/DECISIONS_AND_OPEN_ITEMS.md`, section "Phase 3 screens design, finished". These pictures only SHOW those rules. If a picture and the text disagree, ask Renz. The pictures are drawn in HTML (`design-reference.html` holds every size and color as readable code), with Tabler icons standing in for the app's Ionicons.

| File | Shows |
|---|---|
| `01-communities-list.png` | The list: heading, tonal "New" button, search, cover cards. Three cards: 128 members (two circles plus "+126"), 3 members (two circles plus "+1"), 1 member (one circle, no "+n"). Long names are cut with an ellipsis. |
| `02-list-states.png` | Loading skeleton, no communities yet, no search result. |
| `03-detail-screen.png` | Detail screen for the owner (Edit community, approve and decline buttons, the Remove and Cancel expansion on one member row) and for a member (Leave community, names only). |
| `04-create-edit-form.png` | Create form with the live preview, Edit form with the Delete community section. |

Variants not drawn (rules in the decisions file): a person who is not a member sees a PRIMARY "Join community" (open community) or "Request to join" (approval community); a person with a pending request sees a tonal "Cancel request". The Join requests group is hidden when no request is pending.

Not decided yet (do not treat the pictures as final on these):
- Whether the list screen keeps the tab `ScreenHeader` (title and bell) above the heading, or uses its own heading row as drawn. Ask Renz.
- The list card emblem is 60 px, the detail emblem 68 px with a 4 px ring. Ask Renz whether the list card should match.
- The delete confirmation and all other membership dialogs (slice 3d), and a load-error state.
