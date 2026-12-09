# CubeMeet Phase 5 (Cubemeet creation, roles, sharing, cover images): approved screen designs (reference pictures)

Pictures are made or approved by the owner in the Phase 5 design session and saved as `docs/design/p5-NN-name.png`. During the BUILD the owner sends ONE picture at a time, only when that screen is about to be built. The screen list is `README-design-brief-p5.md`; the binding rules are in `docs/PRD.md` section 5 and `docs/DECISIONS_AND_OPEN_ITEMS.md`. Where a picture and the written rules differ, the written rules win.

| File | Shows | Rules that win over the picture |
|---|---|---|
| `p5-01-cubemeets-tab.png` | Screen 01, the Cubemeets tab: gradient header with the title and the bell; a search field "Search your Cubemeets"; a "Create Cubemeet" card (cube icon, "Start a new meetup or competition.", round arrow button); sections Drafts, Ongoing, Upcoming, Concluded, each with "See all"; one card each: a draft (name, "Last saved 2m ago", orange "Draft" chip, "Resume Draft" button), an Ongoing, an Upcoming (Creator chip) and a Concluded Cubemeet, with a square cover, name, status chip, dates, location and a role chip (Organizer or Creator). | The built header gradient wins: top to bottom `#1B3FB8` to `#3E6CF0`. The bell badge is white with blue text, not red (shared bell button). The Drafts heading gets a gray count pill (the brief asks for a count; the picture has none). A plain participant has no role chip. Covers in the picture are placeholders: the default image is still open (screen 24). See the decisions file, section "Phase 5 screen 01". |

## Updates (session 42)
- New row: `p5-01b-header-reference.png` shows only the header and the top of the sheet of the Cubemeets tab: the owner's reference for the header look (large title, cobalt backdrop with a left glow and a lower-right wave, pale bell circle with a red badge, a pale search pill). The rules that win over it are in the decisions file, section "Phase 5 screen 01, Cubemeets tab shell, BUILT".
- The row of `p5-01-cubemeets-tab.png` is partly out of date: the header and bell rules in its last column were replaced by the owner's later requests (header copied from `p5-01b`, red badge on a pale bell circle, search pill on the sheet, a switch for the status groups, very faint card shadows, sheet corners 28 px). Newest wins.

## Screen 02 (session 44)
| File | Shows | Rules that win over the picture |
|---|---|---|
| `p5-02-create-basic-details.png` | Screen 02, Create Cubemeet, Basic Details (made with another AI): header with back circle, title, bell with a red badge and floating cubes; four-step indicator (Basic details active, Events, Rounds and Review dimmed); white cards for the name (28/100), description (38/500) and cover image with a default image and a button; rows for Location, Dates and Time Zone and Community; a green autosave line; Back and Next buttons. | Name is the only required field. Add Additional notes. The autosave chip goes in the header with three states. One primary Next, no bottom Back. Groups: Details, Where and when, Extras (the cover image is in Extras). Community defaults to Independent. The counter limits are not confirmed. The header look (lighter blue with cubes) is the owner's choice. See the decisions file, section "Phase 5 screen 02, Create Cubemeet Basic Details, shell BUILT". |

## Screen 03 (session 45)
| File | Shows | Rules that win over the picture |
|---|---|---|
| `p5-03-location.png` | Screen 03, Location (made with another AI from a written brief), four frames: Physical (venue name, address, finding instructions), Online (platform, meeting link, a callout), Not specified (a map pin with a question mark, "Location not set") and Online with a link error. A deep blue header that fades to white with faint cubes, a white switch card with three rounded pills, icons left of the labels, a "Confirm Location" button. | Built as a modal BOTTOM SHEET with a PLAIN header (no blue band). Every field is optional (no "(optional)" labels, one line "All fields are optional."). One fixed icon per switch pill. "Confirm location" in sentence case. The link error shows only for a typed link that does not start with https://. Border `#C3CDEE` as in the picture. See the decisions file, section "Phase 5 screen 03, Location bottom sheet, shell BUILT". |

## Screen 04 (session 46)

| File | Shows | Rules that win over the picture |
|---|---|---|
| `p5-04-dates-time-zone.png` | Screen 04, Dates and time zone (made with another AI from a written brief), four frames: empty, filled (with the "How others will see it" card), the time zone search, and the end-before-start error. | Built as a modal BOTTOM SHEET; the time zone search swaps the content of the same sheet. The preview shows the viewer's local time and a second line with the original zone only when the offsets differ. Offsets are calculated for the start date. Clear on both Start and End. A chevron-down on all four fields, the 44 px close circle, Confirm disabled while the end is not after the start. See the decisions file, section "Phase 5 screen 04, Dates and time zone bottom sheet, shell BUILT". |

## Screens 06 and 07 (session 49 and 50)

| File | Shows | Rules that win over the picture |
|---|---|---|
| `p5-06-created.png` | Screen 06, Cubemeet created (made with another AI from a written brief), two frames: complete and minimal. | Built with eight adjustments, no close circle, the success mark lower and the content pulled up. See the decisions file, section "Phase 5 screen 06, Cubemeet created, shell BUILT". |
| `p5-07-your-drafts.png` | Screen 07, Your drafts (made with another AI from a written brief), four frames: five drafts, empty, error and loading. A blue header with the count next to the title, pixel-like squares at the top right and a white fade; draft rows with different icons, a name, "Last saved ..." and a chevron. | No Draft badge. One cover icon for all rows, a trash button instead of the chevron, names cut at 2 lines, no count while loading or on error. The header was copied closely from the picture and tuned by the owner (translucent count pill, fewer squares, a circular white glow in the lower right). See the decisions file, section "Phase 5 screen 07, Your drafts, shell BUILT (header still being tuned)". |
