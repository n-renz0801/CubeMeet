# Screens: the final design and how it maps to the code

The whole app was redesigned in Figma and finalized by the owner on 27 Dec 2026. This file is the bridge between those pictures and the code. The look is called "Arena".

**Built, except for the checks of R12 and two motions (page 10).** The look is in the code (colors, fonts, text styles, corners, icons, logo); and so are the Cubemeet page (3.9 to 3.15, 3.17, 3.18, all of page 4) and running it (5.1 to 5.7). What is built so far is in `IMPLEMENTATION_STATUS.md`, the order of building in `ROADMAP.md`.

Figma: [CubeMeet redesign](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN), the pages whose name starts with "Final". Start at [Start here](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=250-16373). All older pages are history: never build from them and never change them.

## How to use this file
1. Find the screen by its number. The number is the same in Figma and here.
2. Look at the picture in Figma for what is on the screen and how it looks.
3. Read its line here for what it does, and which code it replaces.
4. Read the rule in `DECISIONS_AND_OPEN_ITEMS.md` (current rules) or `PRD.md` (requirements).
5. Check "Database work" below. If the screen needs one of those items, ask the owner before writing a migration.

Also read "Rules the pictures do not show" at the end.

When they disagree: the picture wins for the look, `DECISIONS_AND_OPEN_ITEMS.md` wins for the rule. Tell the owner about the difference.

| Figma page | Screens | Holds |
|---|---|---|
| [Final 1 Getting in](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=244-54) | 15 | First screen, sign up, log in, codes |
| [Final 2 Home](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=244-9999) | 26 | Home in every situation |
| [Final 3 Cubemeets](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=244-22940) | 18 | The list, joining, reading |
| [Final 4 Rounds and times](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=246-1407) | 52 | A live Cubemeet: rounds, timer, who goes on |
| [Final 5 Running a Cubemeet](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=247-20860) | 19 | Start, manage, people, scrambles |
| [Final 6 Making a Cubemeet](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=247-22599) | 11 | Three steps |
| [Final 7 Communities](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=248-2165) | 18 | Find, be in, run one |
| [Final 8 Profile and friends](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=249-1384) | 19 | Records, results, friends |
| [Final 9 Settings and notifications](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=249-3454) | 14 | Settings, notifications, error states |
| [Final 10 Motion and small phones](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=250-1890) | 32 | Stills of the animations, 360 by 640 |
| [Final 11 Kinds, private and links](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=299-5) | 27 | Competitive and Casual, private, sharing, times in order. Approved and built |
| [Final 12 Updates](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=313-5) | 10 | New version (built in R20), Settings with Notifications (built in R21) |
| [Final 13 Invitations](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=319-27672) | 9 | Inviting to a Cubemeet or to one event (built in R23) |
| [Result image](https://www.figma.com/design/j4FYGHgxLstw6N59S7Q5UN?node-id=324-5) | 4 | Sharing a result as a picture, and the pictures themselves (built in R24) |

## One Cubemeet, from start to end
This is the flow the app has to get right. Bold steps happen by themselves.

1. 6.1 Someone makes it, in three steps. The phone makes the scrambles (6.10).
2. 3.9 People join with "Count me in" and pick events, or none.
3. 5.2 An organizer starts the Cubemeet. This starts no round.
4. 4.1 An organizer starts Round 1 of an event. Everyone in the event is already in the list.
5. 4.19 Anyone in the Cubemeet enters times for anyone, with the timer or the keypad.
6. **4.5 The round finishes with the last time.** Times can still be fixed.
7. 4.10 An organizer taps "Start Final". The list opens ticked by the rule and can be changed. Starting closes the round if someone was not done.
8. 4.15 The next round is live. "Undo" works until its first time is entered.
9. **4.9 The Final ends the event with its last time** and shows the winners.
10. 5.6 The creator finishes the Cubemeet. Results become final and records count.

A latecomer always joins Round 1 by themselves (D20). A finished Round 1 opens again if the next round has not started; after that it stays finished, but the latecomer still solves there and Home and the live page lead them to it. A result that changes after step 8 shows the Keep or Swap card (4.17).

## Navigation
- Four tabs in a floating pill, icons only: **Home, Cubemeets, Communities, Profile**. Icons are our own solid SVGs. Every icon-only button needs an `accessibilityLabel`.
- Home is `/`. The Cubemeets list moves from `/` to its own tab route, `/cubemeets`. Places that send people to `/` today and must be checked: `edit-profile`, `create-cubemeet-form.tsx`, and "Find a Cubemeet" or "Back to Cubemeets" buttons.
- The bell (notifications) is on the stage of Home; the gear (settings) is on your own Profile.
- Without an account: 1.1 opens after the intro. "Look around" goes to Home (2.11). Home, the Cubemeets list and a Cubemeet page can be read; everything else asks to log in (7.3, 8.7).
- The pill hides on pushed pages, sheets, the timer and all of page 1.

| Route today | Becomes |
|---|---|
| `/` (Cubemeets list) | Home; the list moves to `/cubemeets` |
| `/forgot-password`, `/forgot-username`, `/reset-password`, `/verify-email` | Gone. Steps of `/login` and `/sign-up` |
| none | `/welcome`, the first screen (1.1) |
| `/cubemeet-events` | Gone. The events row, the Rounds sheet and the Events sheet on the Cubemeet page (4.42 to 4.52) |
| `/cubemeet-round` | Gone. The round is on the Cubemeet page (4.1 to 4.9) |
| `/edit-profile` | A sheet on Profile (8.8, 8.9) |
| `/invite-people` | Gone. A sheet on the members page (7.12), also opened by `/community-members?invite=1` |
| none | New pages: Manage a Cubemeet (5.3), its Scrambles (5.17), community members (7.11), records (7.9) and Manage (7.14) |
| all others | Stay, with the new look |

## 1 Getting in
Everything happens on one name badge that turns over. Sign up asks one thing at a time. Code: `src/features/auth/getting-in` (`getting-in.tsx` knows the steps; `/welcome`, `/sign-up` and `/login` only say where it starts).

| No. | Screen | What it does | Code today |
|---|---|---|---|
| 1.1 | First screen | The intro plays first, only for people who are not logged in. Create account, Log in, Look around | `intro.tsx`, `first-screen.tsx` |
| 1.2 | Display name | Any name, up to 40 characters, can be changed later | `sign-up-front.tsx` |
| 1.3 | Username | Empty field, checked while typing. Never filled in from the display name | `sign-up-front.tsx` |
| 1.4 | Private side | Email, password rules, Terms and Privacy tick | `private-sides.tsx` |
| 1.5 | Check your email | Six-digit code. Same words whether or not the email is known | `code-step.tsx` |
| 1.6 | Nice to meet you | The cube of the code becomes the logo, the name stands under it, then the logo opens into the cube of Home. Someone who came from another page goes back there instead | `greeting.tsx`, `features/home/coming-overlay.tsx` |
| 1.7, 1.8 | Log in, no match | Username or email. One answer for every wrong combination | `log-in-fronts.tsx` |
| 1.9 | Can't log in | Switch: forgot password or forgot username | `log-in-fronts.tsx` |
| 1.10 | New password | Code and new password together, then logs in | `private-sides.tsx` |
| 1.11 | Accounts on this phone | Only when the phone has saved accounts | `log-in-fronts.tsx` |
| 1.12 to 1.15 | Something is off | No name yet, username taken, terms not ticked, wrong code | same files |

## 2 Home
"Your cube": the stage shows the one thing that matters now. The cube carries the people in that Cubemeet as stickers; the orange sticker is your place. Drag to turn it, tap a sticker for the name.

What is on the stage, first match wins:
1. Live, and your solves wait (2.1, 2.13). Button "Enter my times" opens 4.19 for yourself.
2. Live, and you are in it, but done or your round is not open (2.14).
3. Live, and you can still join (2.2, 2.16). One with friends in it comes first.
4. Live, closed to new people (2.3). Button "Follow it live".
5. One you were in that ended in the last three days (2.7, 2.19), with the people you met.
6. The next one you are in (2.4 right after joining, 2.5 later).
7. The next one you could join (2.6).
8. Nothing planned (2.8), or your first time (2.9, 2.10).

If two are equal, the one that started first is on top. It never changes while you look at it, only when Home opens again or you pull to refresh.

Below the stage, in this order, and only when there is something:
- **People you met**: under a Cubemeet that just ended. Round pictures: a tap opens the profile; the plus asks to be friends, or says yes to who asked first, and becomes a check.
- **Waiting for you**: rounds you run that need a tap, for example "All 12 finished" with "Start Final" (2.1, 2.15). The button opens 4.10.
- **Also live**: other live ones, three rows at most, then the arrow opens the list (2.12 to 2.17, 2.22). The round button does the next thing: stopwatch, check, plus or arrow.
- **Lately**: records, podiums and friends who are going, written by the app from the last 30 days, six cards at most. A card opens the Cubemeet; "Count me in" joins one friends are going to. No posts, likes or comments.
- **Coming up**: the next Cubemeets by month, with a plus to join.

| No. | Screen | Note |
|---|---|---|
| 2.11, 2.17 | Without an account | Where and when, never who or how many. Cubes without faces. No Lately |
| 2.18 to 2.22 | The same screens, scrolled | One per situation |
| 2.23, 2.24 | Cube turned, a name tapped | One side per drag, layer after layer. It turns back by itself after 4 seconds; a name stays 2 seconds |
| 2.25, 2.26 | Online, a very long name | The name takes up to three lines and gets smaller |

Code: `src/features/home` (`home-stage`, `turning-cube`, `met-people`, `lately-cards`). The bell comes from `bell-button.tsx`; the list rows are shared with page 3.

## 3 Cubemeets

| No. | Screen | What it does | Code today |
|---|---|---|---|
| 3.1 | Coming up | The first live one stands on the stage, then a row each with its day and month. Plus joins and opens 3.10, the check means you are in | `cubemeets-screen`, `meet-row`, `use-join` |
| 3.2 | Mine | Joined, organizing or created. Drafts row on top when there are any | `list_cubemeets` with `p_mine` |
| 3.3 | Finished | Newest first | same |
| 3.4 to 3.6 | Empty, search, no match | Search covers name and place, all three lists at once | `search-screen` (`/cubemeet-search`) |
| 3.7 | Your drafts | Opens a draft where it was left; delete is here | `your-drafts-screen` |
| 3.8 | Without an account | Name, place, date and events only. No Mine | the same screens, `list_public_cubemeets` |
| 3.9 | Before you join | The ticket "Count me in" | `meet-page`, `register-action`, `event-tile`, `faces` |
| 3.10 | Pick your events | None is fine: "or none to come and watch" | `event-picker-sheet` |
| 3.11, 3.12 | You are going, change events | Withdraw is in the same sheet | `use-registration`, `my-events-api` |
| 3.13 | Withdraw | Asks first | `confirm-dialog` |
| 3.14, 3.15 | Full, closed | The ticket says why | `registration-api` |
| 3.16 | One, without an account | No people, no numbers, no host. "Count me in" asks to log in and comes back here | `visitor-meet-screen` |
| 3.17 | A finished one | Winners, your results, who went. Read only | `meet-page`, `outcomes.ts`; its rounds in `live/live-cubemeet` |
| 3.18 | Details of a live one | Behind the "i". Description, time, place or link, organizers | `details-sheet` |

There are no filter pills, status chips or cover pictures any more.

## 4 Rounds and times
The page of a live Cubemeet, `/cubemeet?id=`. All built: the page in `src/features/cubemeets/live/`, starting at `live-cubemeet.tsx`; entering times (4.19 to 4.40) in `src/features/cubemeets/entry/`, starting at `entry-sheet.tsx`; 4.41 is `add-people-sheet.tsx`. The Scrambles button opens 5.18 for organizers and `my-scrambles-sheet.tsx` for people who solve.

**Everyone sees the same page.** Only organizers get the gear, the pencil, the plus after the events, add people, the start and finish buttons, DNS and the three dots.

The events row (stage):
- Order: live, up next, finished. An orange square marks one that waits for you. Only the open event shows its name.
- Up to five fit, with the plus at the end. From six the row slides and a number opens the Events sheet (4.52), where the plus then is.

The rounds switch (stage):
- Up to three rounds show their full names. From four only the open round and the Final keep names: earlier ones are bare numbers, later ones a lock. From six the switch slides.

The list (sheet):
- Heading "Up next" before the round starts, "Standings" after.
- Each person: place, name, average, and their solves in tiles of 60 by 30 below. The dropped best and worst are outlined, never in brackets.
- "Top 8 advance" is a line in the list. No tint on first place, no "8 of 16 finished".
- Your own row stays docked at the bottom in blue. There is no "Enter my times" button here: tap a person or a time.
- Marks: a light "PR" for a personal best, a solid crown for a community record. Only the crown when it is both. On a tile it sits on the top right corner, next to an average it sits on the left. None on a first result ever. Never the letters "CR". They become official when the Cubemeet is finished.
- Every layout has to hold times as long as 1:34.68.

| No. | Screen | What it does |
|---|---|---|
| 4.1 | Round 1, not started yet | Names only. "Start Round 1". Tapping a name does nothing yet |
| 4.2, 4.3 | In progress | For organizers, for people who solve |
| 4.4 | The whole list | "Start Final" at the end, in the quiet style while the round runs |
| 4.5, 4.6 | Finished | The same button, now solid. Times stay open to fix for everyone |
| 4.7, 4.8 | The Final, one person not done | "Finish Final" asks, naming who is not ranked |
| 4.9 | The Final is finished | Winners on the stage. The event has ended |
| 4.10 | Who is included | Ticked by the rule. The number is fixed |
| 4.11, 4.12 | One taken out, swapped | "7 of 8" turns the button off until someone else is ticked. When everyone advances the button stays on, with at least one ticked |
| 4.13 | Two people not finished | A line names them. Starting closes the round |
| 4.14 | A tie at the cut | The tie adds a place |
| 4.15, 4.16 | Undo, started again | Undo only while no time is in. Then it offers a new first scramble |
| 4.17, 4.18 | A result changed afterwards | Keep or Swap. Swap warns when it deletes times |
| 4.19 | Tap someone | Opens on their next attempt with its scramble, whoever it is |
| 4.20, 4.21 | Inspection | Starts at once. The ring fills in 15 seconds, then +2, at 17 DNF |
| 4.22, 4.23 | Holding, solving | Green while holding. While solving only the time is on screen |
| 4.24 | Stopped and saved | Saves by itself. +2, DNF, "Next attempt" |
| 4.25 | Not saved | The time stays on screen until it is saved or closed |
| 4.26, 4.27 | Type a time | 1308 types 13.08. "That isn't a valid time." |
| 4.28 to 4.30 | Fix a time | Shows its scramble first, then "Edit time" |
| 4.31, 4.32 | DNF, DNS | DNS and the three dots are for organizers |
| 4.33 to 4.36 | Big puzzles | Long scrambles and long times |
| 4.37 to 4.40 | The three dots | Redo scramble (only an attempt without a time), Reset solves, Remove from round. In Round 1 it is "Remove from 3x3" (the whole event), hidden for people you may not remove |
| 4.41 | Add people to a round | Organizers, only a later round that has started. Round 1 fills itself (D20) |
| 4.42, 4.43 | Rounds of an event | Behind the pencil. Format, who advances, reset, remove. Only the last round can be removed |
| 4.44 | Add a round | The plus in the Rounds sheet |
| 4.45 to 4.48 | Questions | Change format, reset round, remove round, remove event. Each says what is lost |
| 4.49, 4.50 | No rounds, no events | |
| 4.51, 4.52 | Many events and rounds | |

The Scrambles button: organizers get all scrambles of a started round. People who solve get their own finished ones and their next one there, and anyone else's next one by tapping that person (D13).

## 5 Running a Cubemeet

| No. | Screen | What it does | Code today |
|---|---|---|---|
| 5.1 | The page, organizers | Events with rounds and the number of scrambles ready. People see it without the gear and "Start Cubemeet" | `meet-page` |
| 5.2 | Start it? | "Rounds can begin once it has started." | `meet-page`, `start_cubemeet` |
| 5.3 | Manage, before | Behind the gear. Tiles: People, Registration (switch), Scrambles. Then Organizers, Hand over, Delete | `manage-screen` |
| 5.4 | Manage, live | The same, with "Finish Cubemeet" above the list | same |
| 5.5 | Edit | Behind the pencil. The fields of 6.1 | `edit-cubemeet-form` |
| 5.6 | Finish it? | Creator only. "It can't be reopened." | `manage-screen`, `conclude_cubemeet` |
| 5.7 | Delete it? | Creator only. Always asks for the name, before, live and finished | `delete-cubemeet-sheet`, `delete_cubemeet` |
| 5.8 to 5.10 | People | Search, a person's events, take out of an event, remove. Asks first and says how many solves go | `participants-screen`, `participant-removal-sheet` |
| 5.11, 5.12 | Registration | Open, limit, close by itself. A switch saves at once; the row opens its sheet | `registration-settings-screen` |
| 5.13, 5.14 | Organizers | The creator adds and removes | `organizers-screen`, `add-organizer-sheet` |
| 5.15, 5.16 | Hand it over | Waits for the other person, can be taken back | `transfer-picker-screen` |
| 5.17 | Scrambles | Every event and round with ready and spare. "Make" where there are none | `/cubemeet-scrambles`: `scrambles-screen`, `spares-api` |
| 5.18 | One round | The scrambles themselves, **only once the round has started**. Before that only how many there are. The bin on a spare is not built: scrambles are never deleted (9.8) | `/cubemeet-round-scrambles`: `round-scrambles-screen` |
| 5.19 | Add your own | Make them, or by hand, one on each line. "Line 2 was used". The keys to tap stay under "By hand" | `add-scrambles-sheet`, `scramble-pad`, `add_round_scrambles` |

"Events and rounds" is not in Manage, because the Cubemeet page itself has it.

## 6 Making a Cubemeet
Three steps: Details, Events, Review. Code: `create-cubemeet-form` (holds the steps), `use-cubemeet-form` (the values), `event-plan` (events and rounds before they are saved).

| No. | Screen | What it does | Code |
|---|---|---|---|
| 6.1, 6.2 | Details | Only the name is needed | `details-step`, also used by Edit (5.5) |
| 6.3 to 6.5 | Date, place, community | Each in its own sheet. "Not yet" leaves the place open. Only communities you own | `dates-sheet`, `location-sheet`, `community-sheet` |
| 6.6, 6.7 | Events | Picking an event gives it a usual format and one round | `events-rounds-step`, `add-events-sheet` |
| 6.8 | Rounds of one event | Tapping a round opens its format and who goes on, with the parts of 4.44 | `planned-rounds-sheet`, `live/round-choices` |
| 6.9 | Review | What people will see. Create, or save as a draft | `review-step` |
| 6.10 | Making scrambles | On the phone, can be skipped | `generate-scrambles-modal` |
| 6.11 | Leave? | Only when something was typed | `create-cubemeet-form` |

## 7 Communities

| No. | Screen | What it does | Code today |
|---|---|---|---|
| 7.1, 7.2 | Your communities, none yet | Invitations on top, yours, then the others with "Join" or "Ask to join" | `communities-screen`, `community-row`, `invitation-cards`; search `community-search-screen` |
| 7.3 | Without an account | Asks to log in | `communities-screen` |
| 7.4 to 7.6 | Not in it, asked, invited | One button at the bottom for each | `community-page`, `community-actions` |
| 7.7, 7.8 | The page, members | Cubemeets, records, members. Leave asks first | `community-page`, `top-records`, `community-cubemeets` |
| 7.9 | Records | Single and Average switch, members only | `community-records` |
| 7.10 | The page, owner | "3 people want to join", gear and pencil | same |
| 7.11, 7.12 | Members, invite | Members see the list without the buttons. The owner also sees who is invited, to take it back | `community-members-screen`, `invite-people-sheet`, `community-people-api` |
| 7.13, 7.15 | New, edit | | `community-form`, `community-edit` |
| 7.14, 7.16 to 7.18 | Manage | Who can join, hand over (stay or leave), delete (new words for 7.18: "Rules the pictures do not show") | `community-manage-screen`, `who-can-join-sheet`, `transfer-ownership-screen`, `hand-over-sheet` |

## 8 Profile and friends
One layout for you and for others. The stage has photo, name, username and bio, the Friends button and the switch Records, Results, Cubemeets. It shrinks when you scroll.

| No. | Screen | What it does | Code today |
|---|---|---|---|
| 8.1 | Records | Single and Average switch, each with the Cubemeet where it was set. The crown marks one that is also a community record | `records-part` |
| 8.2, 8.3 | Results | Pick an event. Each finished Cubemeet with its rounds: place, average, solves. In best-of rounds the number is the best solve | `results-part` |
| 8.4 | Cubemeets | Finished ones by month and year, each opens | `meets-part` |
| 8.5, 8.6 | New person | "They count once a Cubemeet is finished." | |
| 8.7 | Without an account | Log in, create, saved accounts, terms | `visitor-profile` |
| 8.8, 8.9 | Edit, photo | Name, about you, photo | `edit-profile-sheet` |
| 8.10 to 8.15 | Someone else | Add friend, take back, answer, unfriend | `person-profile` |
| 8.16 to 8.19 | Friends | Behind the faces. Requests on top; the plus finds people | `friends-screen`, `find-people-sheet`, `person-friends-screen` |

No longer shown: the totals (Cubemeets, events, rounds, solves) and the date someone joined.

## 9 Settings and notifications

| No. | Screen | What it does | Code today |
|---|---|---|---|
| 9.1 | Settings | You and the other accounts on this phone (tap to switch), "Add account", feedback, terms, log out, delete | `auth/settings`, `other-accounts` |
| 9.2 | (removed) | Sign out other devices: gone since 30 Dec 2026 | |
| 9.3, 9.4 | Feedback | Kind, title, what happened, screenshots. The extra details field is gone | `feedback-form`, `feedback-sent` |
| 9.5 | Terms | Privacy and Licenses (not in Figma) look the same | `legal-screen` |
| 9.6 to 9.8 | Delete account | What goes, what stays, password, last question, or what to finish first | `delete-account` |
| 9.9 to 9.11 | Notifications | Grouped: Waiting for you, Today, Earlier. A new one stands on pale blue with a dot, a seen one is white with a quiet title. The tick marks all as read; Clear all is at the end | `notifications-screen`, `notification-text` (every wording) |
| 9.12 to 9.14 | Loading, no connection, not available | The same three on every page | `row-skeleton`, `state-block` |

## 10 Motion and small phones
Moving previews: `docs/design/onboarding-2.html` (intro, badge, outro; its tagline is an old one) and `docs/design/home-1.html` (cube, Home, "Count me in"). They hold the exact shapes and curves. Read numbers from there, never from a picture.

- Three curves everywhere: things that move `.6,0,.2,1`, things that fade `.42,0,.28,1`, things that enter `.2,.65,.3,1`.
- Intro 4.5 s: the cube is solved ("From cube"), the hands meet ("to community."). Badge turns 1.7 s. Outro 6.2 s, into Home.
- Home comes up in 3 s after the outro and after "Look around" (`features/home/coming-up.ts`). When the app opens for someone logged in it takes 1.7 s, out of the splash logo (not in a browser). After a log-in from the badge it turns to the name in 1.9 s, then Home comes up; if another page asked for the log-in, back to that page at once. "Count me in" takes 1.7 s: the stub tears off, the check lands, your own face joins.
- Nothing can be skipped, and taps do nothing while something moves. With the phone's reduce-motion setting everything is a short fade.
- In the app itself nothing takes longer than 0.32 s, what leaves is quicker than what comes, and only what helps to follow a change moves:
  - A button gives way under the finger. A row that fills the width only gets darker.
  - The thumb of a switch slides to the chosen part. The chosen event grows to show its name. A picked tile fills with color.
  - What was loading fades in, coming up a little. What scrolls into view is simply there.
  - A sheet slides up and down, a question comes up a little, the page behind them dims. The timer fades in over everything.
  - A tab fades over the one before it. A page comes from the right, a form from below, a search fades in.
  - In the standings a row glides to its new place, yours in front of the others. With reduce motion it is there at once.
- Taps the phone gives (haptics), one for each thing you do, never for something that happens by itself: a light tick when a choice changes, one tap when something worked and another kind when it did not, a firm one when the timer is ready and when it stops. The words or colors always say the same. The phone's own setting for touch feedback turns them off.
- Vibration at 8 and 12 seconds of inspection.
- 10.18 to 10.32 show 360 by 640. On 320 wide the badge has to scroll.

## 11 Kinds, private and links
Approved by the owner on 30 Dec 2026. 11.25 and 11.26 (R14), Competitive and Casual (R15) private (R16) and sharing (R17) are built; the links open the web version (R18, online). Tab titles are in `src/components/web/page-head.web.tsx`, link previews in `src/app/+html.tsx`; an unknown address shows "Page not found". Code: `src/features/sharing` (`share-sheet`, `share-card`, `qr-code`, `links`, `share-api`, `link-screens`, `private-page`). A link to something private is `/join?code=`, to a public one `/cubemeet?id=` or `/community?id=`. A new private one opens its Share sheet at once. On a screen narrower than 360 the button says "Copy". After the start the two tiles are gone from Edit; Details still says the kind.

| Screens | What | Rule |
|---|---|---|
| 11.1 to 11.4 | Making one | Two tiles: Competitive (chosen at first) and Casual. A Private switch under Community; in a private community it is on and fixed. Review shows the labels |
| 11.5, 11.6, 11.14 | Rows | The kind starts the line of event icons, private adds the lock. As many event icons as fit, then "+2" |
| 11.7, 11.8 | The page | Labels under the name. Everyone can share a public one, only organizers a private one |
| 11.9, 11.10 | Start it? | Says whether times count, and that this can't change afterwards |
| 11.11, 11.12 | Casual, live and finished | Standings and winners, but no crowns, PR marks or records |
| 11.13 | Details of a live one | The kind with its sentence, and Share |
| 11.15 to 11.17 | Share | Name, date, QR code, who can open it, Copy link, Share. "New link" for private ones, asked first |
| 11.18, 11.19 | Private page | For signed-in people without the link: name, labels, date, organizer or owner. Never the place |
| 11.20, 11.21 | From a link | The preview without an account (a community: name, About, "Log in to see its Cubemeets, records and members."); an old link |
| 11.22, 11.23, 11.24, 11.27 | Communities | Who can join: Anyone, Ask first (hand), Private (lock). Private ones are only in Yours |
| 11.25, 11.26 | Entering times | Later attempts are quiet and can't be tapped. The stopwatch on a saved attempt means "Solve again"; the old time stays until the new one is saved. Inspection past 17 seconds is a DNF here too and replaces it (owner, 30 Dec) |

Labels are always icon and word, plain text without a chip, drawn by one part of the code; only in rows the lock may stand alone. The new icons (podium, cup, share, globe, hand) are on the page.

## 12 Updates
Approved by the owner on 31 Dec 2026. Android app only. The rules are in `plan-r20-r23.md`. Code: `src/features/updates`, `src/features/auth/settings.tsx`.

| Screens | What | Rule |
|---|---|---|
| 12.1 to 12.5 | A new version | Asked once per version, after Home has opened. The line about Android's permission only the first time. Downloading, ready to install, download stopped |
| 12.6 | Up to date | A small pill above the tab bar, once, at the first start of the new version. Goes away by itself |
| 12.7, 12.8 | Settings | "New version" is a card at the top until it is installed. The version number stands at the end |
| 12.7 to 12.10 | Notifications in Settings | One switch for all kinds, off at first; no question anywhere else. Blocked in Android: the row opens Android's settings. Only in the Android app |

## 13 Invitations
Organizers only. The sheet is `invite-people-sheet.tsx`, the answer on the page `invitation-action.tsx`, both in `src/features/cubemeets/`.

| No. | Screen | Rule |
|---|---|---|
| 13.1 | People, for organizers | `/cubemeet-participants`. "Invited" above "Going"; the headings show only while someone is invited. The minus asks "Withdraw the invitation?" first. An invitation to an event says "To 2x2" |
| 13.2 | Invite people | Friends first, search for anyone, Share for people without an account. "Invited" or "Going" stands in place of the plus |
| 13.3 | No places left | The note stands above the search and there is no plus |
| 13.4 | The invite button at an event | Beside Scrambles in Round 1, also before it starts, until the event ends. Later rounds keep "Add people" |
| 13.5 | Invite to one event | People in the Cubemeet but not in the event come first, "In this Cubemeet". They can be invited when it is full |
| 13.6 | Behind the bell | Under "Waiting for you", with yes and no in the row |
| 13.7 | The page, when you are invited | "Rina Dela Cruz invited you." under the place, "Count me in" and "Decline". Also when registration is closed or the Cubemeet is private. To an event the line names it |
| 13.8 | Yes to the Cubemeet | "Your events" opens. Closing it leaves the invitation open |
| 13.9 | Yes to an event | In the Cubemeet, the event and Round 1 at once; the row opens the event |

## 14 Result image
Approved by the owner on 31 Dec 2026. Code: `src/features/cubemeets/result-image/`.

| What | Rule |
|---|---|
| Share button | Round, on the podium of a finished Final. In a private Cubemeet only for organizers |
| Share results | Swipe between Podium, Leaderboard and Champion; Story, Portrait or Square (1080 wide). Save image, Share. A browser that can't share files has only Save image |
| In the picture | Cubemeet, event, date, place, names, times, "PR" or "Record" where earned, QR code to the download page. Real names, never "You". Nobody without a place and a time |
| Place | Only a real venue or address, never of a private Cubemeet |
| Champion | Not offered when first place is shared |
| Long names | The text gets smaller, then ends in dots |

Each picture is one svg, drawn from a list of parts (`drawing.ts`, `designs.ts`). Text widths come from `scripts/build-text-widths.py`; run it again when a font changes. The app may only add photos and never reads them.

## Look
- **Stage and sheet.** Every main page is a cobalt stage (`#1B3FB8` to a deeper navy, with the cube) and a white sheet with 30 px corners that slides over it. Small pages use a small stage.
- **Fonts.** Red Hat Display for titles, buttons and numbers; Figtree for everything else. Never a third one.
- **Sizes.** Red Hat Display: stage title 41 (36 small, 26 on Home small), dialog 24, section 22, group 17, button 16 or 17, big time 30. Figtree: body 16, name 17 bold, label 15, caption 14, solve 14.
- **Colors.** Page `#F3F6FE`, sheet white, quiet `#EDF2FF`, soft `#E3EAFB`, strong `#D3DFFF`, primary `#1B3FB8`, accent `#3E6CF0`, ink `#0F172A`, body `#334366`, muted `#46557C`, faint `#66759B`, on cobalt `#DCE6FF`, live `#FF7A33`.
- **Orange means live or waiting for you.** Nothing else is orange. Never as text on white.
- **Corners.** Mark 8, solve tile 11, chip 16, tile 18, card 24, page sheet 30, bottom sheet 34, question 36, buttons round.
- **Buttons.** Icon only when the icon is clear, with a label for screen readers. Controls on the stage are 46 high, touch areas at least 44.
- **Dangerous things** are the last row of a list, in red icon and text, and ask first. No red panels.
- **Words.** Short and plain, no dashes, no ad voice. "Count me in" (never Register), "Finish" and "finished" (never Conclude), "Reset 2 solves?". They or them for people.
- **Logo** Hand in hand (cleaned up), tagline "From cube to community.".
- Light mode only.
- Parts and their states are on the Figma pages "Foundations" and "Components".

## Database work
D1 to D8 and D13 are built (R3a and R3b, 28 Dec 2026; local database, not on hosted yet). The others do not exist. **Ask the owner before each migration.** Everything else in the design works with the functions there are.

| | What | Why | Touches |
|---|---|---|---|
| D1 (built) | A round finishes by itself when everyone in it has every attempt, and is live again when a time is deleted or reset before the next round starts | 4.5 | the solve functions, `set_round_status` |
| D2 (built) | The last round's finish ends the event. Adding a round, or a latecomer in a one-round event, opens it again | 4.9, 4.44 | `cubemeet_finish_event`, `cubemeet_rounds_reopen_event` |
| D3 (built) | Start the next round in one step: close this round if needed, save the list, start | 4.10, 4.13 | `start_next_round`; `wrong_count` when the number of people is not the number of places. When everyone advances, `p_left_out` names who was taken out |
| D4 (built) | Undo that start while the new round has no time. `start_undone` in `list_cubemeet_rounds` tells the next start to ask about a new first scramble | 4.15, 4.16 | `undo_round_start`; then `replace_round_scramble` for attempt 1 (no spare: `add_round_scrambles` first) |
| D5 (built) | Everyone in the Cubemeet can enter and fix times in finished rounds and ended events, until the Cubemeet is finished | 4.6 | `cubemeet_solve_access` |
| D6 (built) | A latecomer opens a finished Round 1 again if the next round has not started | 3.10 | trigger `cubemeet_registration_round_one` |
| D7 (built) | Know that the list no longer fits after a changed result, and remember "Keep" | 4.17 | `list_advancement_changes`; Keep is `keep_advancement`, Swap is `confirm_advancement` |
| D8 (built) | PR and crown marks for the round on screen | 4.2 | `list_round_records` |
| D9 (built) | Visitors can read published Cubemeets: name, dates, place, description, events, live round, whether joining is open. Never people, numbers, organizers, times or the meeting link | 2.11, 3.8, 3.16 | `list_public_cubemeets`, `get_public_cubemeet`, for `anon` only; the tables stay closed |
| D10 (built) | Home: what is on the stage, Waiting for you, people you have cubed with, Lately | page 2 | `cubemeets.finished_at`, `list_home_cubemeets`, `list_home_waiting`, `list_cubed_with`, `list_home_lately` |
| D11 (built) | Results of a person with the place in each round | 8.2 | `list_profile_results` |
| D12 (built) | Search also finds the place | 3.6 | `list_cubemeets` |
| D13 (built) | Anyone in the Cubemeet sees the scrambles a person solved and their next one (D15), for themselves or someone else, once the round has started | 4.19 | `list_attempt_scrambles` |
| D14 | Deleting a community keeps its finished Cubemeets and makes them independent | 7.18 | `delete_community`, the link `cubemeets.community_id` (built, local) |
| D15 (built) | An attempt opens when every one before it has a result (a time, DNF or DNS). Changing a saved one is always allowed | 11.25 | `save_solve`, `list_attempt_scrambles` |
| D16 (built) | The kind of a Cubemeet; Casual stays out of records, marks and profile results | 11.1 | `cubemeets.kind`, the record and result functions |
| D17 (built) | Private Cubemeets and communities, and the private page | 11.18 | `cubemeets.is_private`, `membership_type`, `share_links`, `link_access`, read policies |
| D18 (built) | Getting, renewing, opening and previewing a link | 11.15 | `get_share_link`, `renew_share_link`, `open_share_link`, `preview_share_link`, `get_public_community` |
| D19 (built) | Phone notifications: event ended, Cubemeet started, new public Cubemeet | 12.9 | `push_devices`, `cubemeets.announced_at`, `announce_cubemeet`, trigger `notifications_push`, `start_cubemeet`, `save_cubemeet_plan`, `update_cubemeet`, `delete_account_data` |
| D20 (built) | Everyone who picks an event is in its Round 1, also after a later round started | none | trigger `cubemeet_registration_round_one`, `add_round_entry`, `remove_round_entry`, `list_advancement_changes`, `list_home_cubemeets` |
| D21 (built) | Inviting to a Cubemeet or to one event | 13.1 | `cubemeet_invitations`, `invite_to_cubemeet`, `withdraw_cubemeet_invitation`, `respond_to_cubemeet_invitation`, `register_for_cubemeet`, `my_cubemeet_ids`, `claim_push_messages`, `notifications_push`, `delete_account_data` |

The names in the database stay as they are: `concluded` is shown as "finished", `completed` as "finished", `ongoing` as "live".

## Rules the pictures do not show
Decided by the owner on 27 Dec 2026. There is no open question left about the design.
- **Scrambles are not hidden between people in a started round.** Whoever you open, you see the scramble of their next attempt, even when you have not solved it yourself yet (D13). Before a round starts nobody sees any, only how many there are.
- **A time deleted or reset in a finished round** makes the round live again if the next one has not started. Otherwise it stays finished and that average is blank.
- **A round with nobody in it** never finishes by itself.
- **Undo when there is no spare scramble:** the phone makes a new one.
- **Tapping a locked round** opens the layout of 4.1 with the reason ("Round 1 must be finished first") and no button.
- **An event with one round** calls it "Final".
- **A round of a finished Cubemeet** (from 3.17) opens in the layout of 4.6, read only.
- **Deleting a community** keeps its finished Cubemeets and their results, without a community; its other Cubemeets are deleted (D14). The picture 7.18 still says that all go. Write instead: "Its finished Cubemeets stay, without a community. The others are deleted. It can't be undone."
- **Turning notification kinds off** comes later (PRD 21).
- **Wide web screens** use the same pill, with the content in one column of up to 640.
