# CubeMeet handoff 52 (9 Dec 2026) - lean version

You are continuing an in-progress project; nothing carries over from the previous chat. The upload holds only docs (and maybe a picture), NOT the app source. List `/mnt/user-data/uploads` and read from disk before asking Renz to paste anything. The old 78 KB handoff is in `docs/archive/handoff-52-full.md` (do not read it unless needed).

## Read first
1. `CLAUDE.md` (rules, token budget, UI rules), `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS_AND_OPEN_ITEMS.md` (section 9 is Phase 5). That is all you need to start.
2. Read on demand only: `docs/PRD.md` section 5 (Cubemeet management) for rules; `docs/design/README-design-brief-p5.md` (screen list) before screen 09; other docs and design READMEs only if the task needs them.

## Project in one paragraph
CubeMeet organizes speedcubing competitions and meetups for Android, iOS and web from one Expo codebase (SDK 57, Expo Router, TypeScript, NativeWind 4.2.6, Tailwind 3.4.17) talking directly to Supabase. No custom API server, no paid hosting. Folder `C:\Users\Renz\Documents\Personal\Codes\CubeMeet`; Windows, VS Code, Android emulator Medium_Phone and his Android phone with Expo Go, Docker Desktop, hosted project ref `nkajmynmcusknfmgwlgj`.

## State at handoff
- Phases 3 (communities) and 4 (friends, search, notifications) are COMPLETE on Android. Phase 5 is a DESIGN-AND-SHELL pass (fixed sample data, NO database). Screens 01 to 08 are built and checked by Renz on the Android emulator.
- Git: HEAD `4641412` "Document screen 08 Delete draft dialog". Only the untracked `a.out` is left out (never commit it). The docs of this condensing step may be uncommitted.
- Screen 08 was built in another account that hit its limit: its code was not seen. Unrecorded: what the shell does after "Delete draft" and the name of the four-frame preview switch. Read `delete-draft-dialog.tsx` and `drafts-sample-data.ts` before relying on either; keep switch defaults at "ready" (`SHELL_STATE`, `REVIEW_SHELL_STATE`, `DRAFTS_SHELL_STATE`).
- Screen 07 header is FINAL (`GLOW_RINGS` 80, `SHEET_PULL` 16): do not change unless Renz asks.

## What comes next
1. Ask for `git status` and `git log --oneline -5` (two separate code blocks), then `npx tsc --noEmit` and `npx expo lint` (each in its own block); fix anything reported before new work.
2. Check `docs/design/README-design-brief-p5.md` says one confirmation and no undo for screen 08. Then ask Renz, ONE tappable question at a time: (a) does the draft card on the Cubemeets TAB also get a delete; (b) does he want the screen 08 picture saved as `p5-08-delete-draft.png`.
3. Screen 09, autosave states (how a person learns a draft saved or failed to save). Context: the autosave chip was removed from Create; "Save draft" on Review is a shell message; PRD section 5 still says drafts "save automatically": update that line once decided. Ask for the screen 09 picture ONLY when you are about to build it. No database work and no migration until the rules are answered one question at a time and written in the decisions file.
4. Other open design questions (one at a time, only when relevant): orange "Draft" chip on the Cubemeets tab draft cards; default cover image (placeholders); retrofitting older screens with the new shadow and corner scale (one screen at a time, only on request).
5. When all screens are approved, the real BUILD starts with slice 1 (rules, migration, tests, replace sample data; see decisions section 9).
6. New screens follow the corner scale, `CARD_SHADOW` and the standing brief without being asked. Do NOT ask "design only or shell": he chose "design each screen, then build it as a shell right after".

## Code the next session needs
Screen 09 touches the Create flow and Review. Ask for ONE clipboard command:

```powershell
$files = @("src\features\cubemeets\create-cubemeet-screen.tsx", "src\features\cubemeets\review-step.tsx", "src\features\cubemeets\delete-draft-dialog.tsx", "src\features\cubemeets\drafts-sample-data.ts"); $files | ForEach-Object { "===== $_"; Get-Content -LiteralPath $_ } | Set-Clipboard
```

What the files export (so you need not ask unless you edit them):
- `create-cubemeet-screen.tsx`: `CreateCubemeetScreen` (state `step` 0 to 3, `goTo`, `goBack`, `BackHandler` effect, three sheets, `Group`, `LabelledInput`, `FormRow`).
- `review-step.tsx`: `ReviewStep` (props `name`, `description`, `location`, `dates`, `community`, `onEdit`, `onBack`), type `ReviewShellState`, and exported `dateTileOf`, `InfoRow`, `Hairline`, `PillButton` (`label`, `onPress`, `variant`, `icon`, `loading`, `disabled`, `grow`). Move them to a shared file when a third screen needs them.
- `cubemeet-created-screen.tsx`, `created-cubemeet-store.ts` (`setCreatedCubemeet`, `getCreatedCubemeet`); `your-drafts-screen.tsx`, `drafts-sample-data.ts` (`DraftsShellState`, `DRAFTS_SHELL_STATE`, `DraftListItem`, `SAMPLE_DRAFTS`), `drafts-header-backdrop.tsx` (FINAL); `cubemeets-screen.tsx` (`DraftCard` still has the tonal "Resume Draft" button and the orange "Draft" chip).
- Shared: `@/components/ui/card-shadow`, `button`, `gradient-header`; `create-header-backdrop.tsx` (`CREATE_PAGE_BG`, `CreateHeaderBackdrop`), `cubemeet-cover.tsx` (`CubemeetCover` `status`, `size`), `dates-model.ts` (`DEFAULT_DATES`, `formatDatesRow`, `buildPreview`), `community-sheet.tsx` (`CommunitySheet`, `SAMPLE_COMMUNITIES`, `formatCommunity`).
- For a dialog look, `delete-draft-dialog.tsx` is the newest (`ConfirmDialog` is red-action only).

## Working notes still useful
- Renz judges design by looks and reference pictures: compare the picture's STRUCTURE (rows, alignment), not only colors; keep contrast at 4.5:1 and tell him when a request would break it. He tunes values by feel in rounds and sometimes edits files himself.
- NativeWind `h-12 w-12` renders about 42 px here. `boxShadow` blurs on Android (RN 0.76+); `elevation` never does.
- `Intl.DateTimeFormat` punctuation depends on the phone locale: build date text from `formatToParts` in one fixed pattern. Budget widths for a 375 px phone (card inner width about 311 px).
- Migrations: name must sort after the newest on hosted (`20261209170000_list_communities_order_by_name.sql`; check `supabase\migrations`). Order: `migration up`, `test db`, commit, hosted dry run, push, migration list, regenerate types.
- The phone's floating assistive gear in Renz's screenshots is a phone overlay, not the app.
- SQL can be tested in the sandbox (`postgresql-16-pgtap`, stub roles and `auth.uid()`); app code cannot be type-checked there.
