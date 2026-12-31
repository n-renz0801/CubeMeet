# Plan R20 to R23 (approved by the owner, 31 Dec 2026)

One step per session. R19 is built. Read only the step in hand.

**What people see after they tap Download** (only for a new APK)
1. The dialog stays open and shows a bar: "Downloading, 45%", with Cancel. They stay in the app; no browser, no searching for a file.
2. The first time only, Android asks to allow CubeMeet to install apps. The dialog says so beforehand in one line.
3. At 100% Android's own window opens: "Do you want to update this app?" They tap **Update**. This tap can't be skipped; Android requires it.
4. **Android closes CubeMeet by itself** to replace it. Nobody has to restart anything.
5. Android says **"App installed"**, with **Open**. That is how they know it is done.
6. CubeMeet opens, still logged in, and says once "CubeMeet is up to date". Settings shows the version number from now on.

If they stop halfway, the old app simply keeps working. "New version" stays in Settings, and a finished download is not downloaded again.

**What people see with a small update:** nothing. The app fetches it quietly while it is open, and it is there the next time the app starts. Many people never really close an app, so CubeMeet also starts itself anew when someone comes back after 30 minutes or more, and only on one of the four tabs, so nothing they typed is lost (my choice).

**One thing you should know about APKs:** from 2027 Google plans to make apps from unregistered developers harder to install, worldwide. Registering is separate from this plan. There is a free account for up to 20 phones. I found no date for the Philippines, so we look at it again before you share the app widely.

**3. Phone notifications?** Yes, on Android, also when the app is closed. Three kinds now, and invitations when R23 is built. Everything else stays behind the bell.

| Notification | Who gets it | A tap opens |
|---|---|---|
| **3x3 has ended** / Manila Cube Day. Tap to see the rankings. | everyone in that event | that event's rankings |
| **Manila Cube Day has started** | everyone who joined | the Cubemeet |
| **Renz made a Cubemeet** / Manila Cube Day, Sat 10 Jan, SM North. Are you in? | everyone with an account, except the organizer | the Cubemeet, with "Count me in" |

How the last one stays welcome (my choices, change them if you like):
- It comes once per Cubemeet, when it is created. Private ones and drafts never send it. If a private one goes public later, it is sent then.
- **At most 4 a day on each phone** (I had proposed 1). Further new Cubemeets that day are only behind the bell.
- It arrives **without sound**, and Android can turn off only this kind. The other two keep their sound.

Good to know: any account can make a public Cubemeet, so a stranger's Cubemeet name can appear on every phone, at most 4 times a day.

Nobody gets a notification for something they did themselves, and none shows while the app is open. People on iPhone use the browser version, so they get none. That needs a paid Apple Developer account.

**4. Is the add button in Round 1 needed? No, your idea works.** Everyone who picks an event is already put in its Round 1 by the database. Two small cases remain, and both have an answer:
- The button is today the only way back for someone who was taken out of Round 1 but is still in the event. So in Round 1, "Remove from round" becomes **"Remove from 3x3"**: out of the event, not half in. To come back they pick the event again, or you invite them.
- Someone who joins 3x3 after its Round 2 has started is in no round today. **From now on they join Round 1 automatically, as you said.** What that means:
  - Round 2 goes on undisturbed, and Round 1 stays finished. Their times can still be entered there, and they get a place in Round 1.
  - If they are good enough for Round 2, organizers see the card the app already has for a changed result ("Keep" or "Swap", or "Add" when everyone advances). Nobody is moved without an organizer.
  - Once the **whole event** has ended it can't be joined any more, as today. An event with only one round opens again, also as today.

Later rounds keep their add button. There the ranking decides who is in, and you need a way to fix a mistake.

**5. Inviting people? Yes, both kinds, as you chose.** To the Cubemeet from the People page, and to one event from that event. The event's Invite button takes the place of the old add button, so the page gets no extra button.

## Order

One step per session. I ask before each package, migration, commit, push, build and deploy.

The new APK in R20 already holds the native part of notifications. R21 can then reach phones as the first automatic update, so people reinstall only once. R22 and R23 arrive the same way.

## R20: Updates by themselves, "new version" notice, one new APK, one lasting link

**You do first (I guide you):** create a free Firebase project for `com.renz0801.cubemeet`, download `google-services.json` into the repo folder, create the service account key and upload it to Expo. The key is secret: never in the repo or in chat. I add its file name to `.gitignore` first.

1. **Figma first**, on a new page, for your approval: the "new version" dialog in all its states (question, downloading, ready to install, failed), its row and the version number in Settings, "CubeMeet is up to date", and the notification question of R21.
2. Packages: `npx expo install expo-updates expo-notifications expo-intent-launcher` (the last one opens Android's install window; `expo-file-system` is already there for the download).
3. `app.json`: version 1.1.0, `updates.url`, `runtimeVersion` with the `appVersion` policy, `android.googleServicesFile`, the permission `REQUEST_INSTALL_PACKAGES`, the `expo-notifications` plugin with a white icon (added to `scripts/build-icons.py`) and cobalt.
4. `eas.json`: `channel: "preview"` in the `preview` profile.
5. **"New version" notice** (Android app only), new `src/features/updates/`:
   - A small file `public/version.json` goes online with the web version, at `cubemeet.expo.app/version.json` (address from `src/lib/site.ts`). No database change.
   - Once per start, after Home has opened, the app compares it with its own version (`Updates.runtimeVersion`). No connection: nothing happens.
   - Newer: the existing `ConfirmDialog` says "A new version is ready", with **Download** and **Later**. It asks once per version. After Later, a row "New version" stays in Settings until it is installed.
   - **Download** runs in the app: `File.createDownloadTask` with `onProgress` into the cache folder, then the file's `contentUri` goes to Android's installer through `expo-intent-launcher`. Android refuses a file that is not signed with our key.
   - Cancelled in Android's window: the dialog shows **Install** again, without a new download. Some Android versions may close the app when the permission is given; the file is kept, so the dialog comes back with **Install** at the next start. No connection or no space: the reason and **Try again**.
   - If the installer can't be opened, the link opens in the browser instead.
   - The first start of a newer version deletes the file and says "CubeMeet is up to date" once.
6. **Small updates:** check at start and when the app comes back to the front (at most once an hour), and download quietly. `Updates.reloadAsync()` only after 30 minutes or more away and only on one of the four tabs. Otherwise the next start brings it.
7. Build one APK with EAS and test it on the emulator, including installing it over the present one.
8. **Lasting link:** a GitHub release with the file `CubeMeet.apk`. Both `.apk` links in `site/index.html` and the download in the app use `https://github.com/n-renz0801/CubeMeet/releases/latest/download/CubeMeet.apk`. You upload the file, or log in `gh` and I do it. This needs a public repo; GitHub did not answer me today, so I check that first.
9. `CLAUDE.md` gets two short recipes. Small update: `eas update --channel preview --environment preview`. New APK: raise `version`, build, upload the release, **then** change `version.json` and deploy the web version (otherwise the notice points at the old file).

## R21: The three notifications (database item D19)

**Database** (one new migration, pattern from `docs/ARCHITECTURE.md`)
- Types `cubemeet_started` and `cubemeet_created` in `notifications_type_valid`. Both also appear behind the bell.
- `start_cubemeet` (latest version in `20261219160000_cubemeet_organizers.sql`) adds one row for each person in `cubemeet_participants`, except whoever started it.
- `save_cubemeet_plan` (latest in `20261231120000_private.sql`) adds one row for every profile that is not deleted, except the creator. This goes **at the end** of the function: it publishes first and sets `is_private` after that, so a trigger on the status would announce private ones. It checks `cubemeet_private(...)`, so a private community counts too.
- `update_cubemeet` does the same when a published Cubemeet goes public and was never announced.
- Table `push_devices`: token (unique), profile id, last ticket, a count of "new Cubemeet" messages with the time it started, dates. RLS on, no direct access. RPCs `save_push_device` and `remove_push_device`. A phone belongs to one account at a time: saving moves the token to the account now in use.
- `delete_account_data` also deletes the person's rows.
- One trigger on `notifications`, per statement, only for `event_ended`, `cubemeet_started` and `cubemeet_created`. It sends the row ids through `pg_net` to the Edge Function, with a secret of its own from Vault. If sending fails, creating, starting or ending still works.

**Edge Function `push`** (like `account-email`; `verify_jwt` off, checks that secret)
- Reads the rows, writes the text and sends to Expo in groups of 100. Leaves out date or place when there is none.
- "4 a day" is counted per phone in one update (24 hours from the first), so Cubemeets made at the same moment cannot pass the limit.
- Deletes tokens that Expo reports as gone, and checks the receipts of the previous sending.

**App**
- New `src/features/notifications/push.ts` (does nothing on web and in Expo Go): token, saving, what a tap opens, and two channels: "Your Cubemeets" (sound) and "New Cubemeets" (quiet).
- **When we ask:** after the first log in, once Home has opened, because someone who never joined anything must hear about new Cubemeets too. A `ConfirmDialog`: "Hear about new Cubemeets?", **Yes** and **Not now**. Only Yes brings up Android's own question. After Not now it asks once more, right after their first join (`use-join.tsx`, `event-picker-sheet.tsx`, the button on the Cubemeet page). Never together with the "new version" dialog.
- `logOutAndSwitch` in `account-switch.ts` removes the token before signing out; switching account moves it.
- `notification-text.ts` and `notifications-api.ts` learn the two types. A tap on "has ended" behind the bell opens the same rankings (`/cubemeet?id=&event=`).
- No switch in Settings: Android's own settings turn each kind off.

**Texts and docs**
- Privacy: phone token, Google and Expo as deliverers. I show you the text before it goes in.
- Push leaves the deferred lists in `docs/PRD.md` and decisions section 11. R19 to R23 go in the roadmap, D19 to D21 in `docs/SCREENS.md`.

## R22: Round 1 lists everyone by itself (database item D20)

**Database** (one migration)
- `cubemeet_registration_round_one` (the trigger in `20261228130000_latecomers.sql`): the condition "no later round has started" goes away, so everyone who picks an event gets into Round 1. `cubemeet_revive_round` already leaves a round finished when the next one runs, and `cubemeet_solve_access` already allows times in a finished round.
- `register_for_cubemeet` and `set_my_events` stay as they are (they refuse an ended event with more rounds).
- `add_round_entry` (latest in `20261230190000_no_early_entries.sql`) and `remove_round_entry` (latest in `20261228150000_change_ended_events.sql`) refuse Round 1.
- Anyone in an event that has not ended but missing from its Round 1, in a Cubemeet that is not finished, is put in once.

**App**
- `live/live-cubemeet.tsx`: the add button shows only in a later round that has started. `add-people-sheet.tsx` stays for those.
- `entry/entry-sheet.tsx`: in Round 1 the menu says "Remove from 3x3" and uses the existing `removeParticipantEvent`. The question says which times are lost, also those of later rounds (`solvesLost`). It is hidden for people you may not remove (the creator, and organizers unless you are the creator); they drop the event themselves.
- Check, and fix if needed: the latecomer finds their Round 1 from Home and gets their scrambles there, and `change-card.tsx` reads well for a new person.

## R23: Invitations (database item D21)

**Figma first**, on a new page: the invite sheet, the button at an event, the button on the People page, and the row behind the bell.

**How it works**
- Only organizers invite. The sheet is the one communities have (`invite-people-sheet.tsx`, `PeoplePicker`): friends first, search for anyone, Share for people without an account. For one event, people who already joined the Cubemeet but not that event come first.
- The person gets "Renz invited you to Manila Cube Day", or "to 3x3, Manila Cube Day", under "Waiting for you" behind the bell, with yes and no in the row (`AnswerButtons`).
- Yes to the Cubemeet opens the event choice (`EventPickerSheet`). Yes to an event puts them in the Cubemeet and in that event, and so in Round 1.
- The organizer sees "Invited" at the name and can take it back.

**My choices, change them if you like**
- An invitation also works when registration is closed, but not when the Cubemeet is full. So you can close registration and invite only the people you want.
- It works for a private Cubemeet too: the invited person may open it.
- It also comes to the phone, without sound, and **counts in the same 4 a day**.

**Database** (one migration)
- Table `cubemeet_invitations`, built like `community_invitations` (`20261209150000`), with an optional event. One open invitation per person and target, at most 100 open per Cubemeet. RLS: only the invited person and the organizers read it.
- RPCs `invite_to_cubemeet`, `respond_to_cubemeet_invitation`, `withdraw_cubemeet_invitation`. Joining in any other way closes the open invitation.
- `my_cubemeet_ids` (in `20261231120000_private.sql`) also returns Cubemeets with an open invitation.
- Type `cubemeet_invitation_received`, also in the phone trigger. `delete_account_data` removes the person's invitations.

## Verification

Every step: `npx expo lint`, `npx tsc --noEmit`, `npx expo-doctor`, status, decisions and a new handoff.

- **R20:** install 1.1.0 over the present APK: still logged in. Publish a small visible change with `eas update`: it is there at the next start after it was fetched, and after 30 minutes away, without a new APK and never while someone is typing. Test the notice against a local `version.json` that says 1.2.0: dialog once, Later leaves the row in Settings; with 1.1.0 or without connection nothing shows. Then the whole way with a real second APK: the bar moves, Android asks, the app closes, "Open" starts the new version, still logged in, "up to date" shows once. Also cancel halfway, cancel in Android's window, give the permission for the first time, and lose the connection. The download page works on a phone.
- **R21:** `npx supabase test db` with new tests:
  - who gets a row for each type, and nobody for a draft, a private Cubemeet or one in a private community
  - going public announces once, not twice
  - nobody can read tokens, and account deletion removes them
  - creating, starting and ending still work when sending fails
- **R21 on the emulator**, local database, app closed, two test accounts: create, start and finish. Each gives exactly one notification and a tap opens the right page. The fifth new Cubemeet the same day shows only behind the bell. Nothing for the organizer, with the app open, or after logging out.
- **R22:** new pgTAP tests, and the five test files that add or remove people in Round 1 are changed to the new rule. On the emulator: join, see yourself in Round 1; get removed, pick the event again, be back. Then join while Round 2 runs: listed in Round 1, times can be entered, Round 2 unchanged, and a good result brings the Keep or Swap card (also with "Top %" and with everyone advancing). `latecomers.test.sql` now expects this.
- **R23:** pgTAP: who may invite, answer and take back; closed, full, private and an ended event; others cannot read invitations. On the emulator with two accounts: both kinds, yes and no, for someone new and for someone already in the Cubemeet.

## Sources

[EAS Update](https://docs.expo.dev/eas-update/introduction/), [runtime versions](https://docs.expo.dev/eas-update/runtime-versions/), [Expo pricing](https://expo.dev/pricing) (updates are free up to 1,000 people a month), [push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/), [Firebase key](https://docs.expo.dev/push-notifications/fcm-credentials/), [sending](https://docs.expo.dev/push-notifications/sending-notifications/), [Supabase webhooks](https://supabase.com/docs/guides/database/webhooks), [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net), [when updates are applied](https://docs.expo.dev/eas-update/download-updates/), [opening Android's installer](https://docs.expo.dev/versions/latest/sdk/intent-launcher/), [Google's developer verification](https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html)
