import { Stack, router, useIsFocused, useNavigationContainerRef } from "expo-router";
import { CommonActions } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  Keyboard,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type TextInput,
} from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { LogoMark } from "@/components/ui/logo-mark";
import { RoundButton } from "@/components/ui/round-button";
import { listAccounts, type SavedAccount } from "@/features/auth/account-store";
import { switchAccount } from "@/features/auth/account-switch";
import { useSession } from "@/features/auth/auth-provider";
import { BadgeFace, FrontSide } from "@/features/auth/getting-in/badge-face";
import { CodeStep } from "@/features/auth/getting-in/code-step";
import { FirstScreen } from "@/features/auth/getting-in/first-screen";
import { Greeting, boxOf } from "@/features/auth/getting-in/greeting";
import {
  IntroCube,
  IntroSky,
  introLength,
  introPlayed,
  introPlays,
  logoShown,
} from "@/features/auth/getting-in/intro";
import { MAX_FONT, isCompact, layOut } from "@/features/auth/getting-in/layout";
import { AccountsFront, LogInFront, RecoverFront } from "@/features/auth/getting-in/log-in-fronts";
import { lookAround } from "@/features/auth/getting-in/looked-around";
import { MainButton } from "@/features/auth/getting-in/main-button";
import {
  BACK_SPEED,
  INTRO,
  LENGTH,
  LOGGED_IN,
  OUTRO,
  between,
  ease,
  part,
} from "@/features/auth/getting-in/motion";
import { NameSide } from "@/features/auth/getting-in/name-side";
import { NewPasswordSide, PrivateSide } from "@/features/auth/getting-in/private-sides";
import { SignUpFront } from "@/features/auth/getting-in/sign-up-front";
import { Glow } from "@/features/auth/getting-in/stage-glow";
import { StepPill } from "@/features/auth/getting-in/step-pill";
import { Strap } from "@/features/auth/getting-in/strap";
import { useEmailCode } from "@/features/auth/getting-in/use-email-code";
import {
  expectedKeyboard,
  keyboardOpensItself,
  useKeyboard,
} from "@/features/auth/getting-in/use-keyboard";
import { useLogIn } from "@/features/auth/getting-in/use-log-in";
import { useRecovery } from "@/features/auth/getting-in/use-recovery";
import { useSignUp } from "@/features/auth/getting-in/use-sign-up";
import { fetchNames, type Names } from "@/features/auth/profile-api";
import { comeUp, type LogoPlace } from "@/features/home/coming-up";
import { useWindowColor } from "@/lib/window-color";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

type Step =
  | "first"
  | "accounts"
  | "name"
  | "username"
  | "private"
  | "login"
  | "recover"
  | "newPassword"
  | "code";
type Front = "signUp" | "login" | "recover" | "accounts";
type Move = keyof typeof LENGTH;

const MOVES: Move[] = ["enter", "username", "turn", "code"];
const FRONT: Partial<Record<Step, Front>> = {
  accounts: "accounts",
  name: "signUp",
  username: "signUp",
  private: "signUp",
  login: "login",
  recover: "recover",
  newPassword: "recover",
};
const NUMBER: Partial<Record<Step, number>> = { name: 1, username: 2, private: 3, code: 4 };
// When the keyboard comes, and when the next sticker of the step pill turns white, in milliseconds.
const KEYBOARD_AFTER: Partial<Record<Move, number>> = {
  enter: 860,
  username: 600,
  turn: 1080,
  code: 900,
};
const STICKER_AFTER: Partial<Record<Step, number>> = { username: 400, private: 950, code: 800 };

// Which moves are behind you at a step. The code can be reached from both sides of the badge, so it
// keeps what was done before it.
function doneAt(step: Step, before: Record<Move, boolean>): Record<Move, boolean> {
  if (step === "code") return { ...before, code: true };
  return {
    enter: step !== "first",
    username: step === "username" || step === "private",
    turn: step === "private" || step === "newPassword",
    code: false,
  };
}

const NOTHING: Record<Move, boolean> = { enter: false, username: false, turn: false, code: false };

// After a log in: how long the badge waits for the name, in milliseconds. Without it Home comes at once.
const NAMES_WAIT = 1200;
const TURN_FROM = 0.4;

type Start = "first" | "name" | "login";

// Everything between a stranger and Home: one screen, on which the badge comes down, turns and leaves.
// The accounts on the phone and the size of the screen are read before anything is drawn on the stage.
export function GettingIn({ start, identifier = "" }: { start: Start; identifier?: string }) {
  const { session } = useSession();
  const focused = useIsFocused();
  const [accounts, setAccounts] = useState<SavedAccount[] | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  // Logged in already: another account is being added, from the list of accounts itself.
  const [adding] = useState(session !== null);
  // The intro before the first screen: its time, in seconds.
  const [withIntro] = useState(() => start === "first" && !introPlayed());
  const intro = useSharedValue(withIntro ? 0 : INTRO);
  useWindowColor(colors.primary, focused);

  useEffect(() => {
    let active = true;
    void listAccounts()
      .catch(() => [])
      .then((saved) => {
        if (active) setAccounts(saved);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View
      className="flex-1 bg-primary"
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      {focused ? <StatusBar style="light" /> : null}
      <IntroSky time={intro} />
      {accounts && size ? (
        <Flow
          start={start}
          withIntro={withIntro}
          intro={intro}
          identifier={identifier}
          accounts={adding ? [] : accounts}
          width={size.width}
          height={size.height}
        />
      ) : null}
    </View>
  );
}

function Flow({
  start,
  withIntro,
  intro,
  identifier,
  accounts,
  width,
  height,
}: {
  start: Start;
  withIntro: boolean;
  intro: SharedValue<number>;
  identifier: string;
  accounts: SavedAccount[];
  width: number;
  height: number;
}) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigationContainerRef();
  const { fontScale } = useWindowDimensions();
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [canLeave] = useState(() => router.canGoBack());

  const logInStep: Step = accounts.length > 0 ? "accounts" : "login";
  const firstStep: Step = start === "login" ? (identifier ? "login" : logInStep) : start;

  // The way here, so Back takes it in reverse. The last one is the step in view.
  const [trail, setTrail] = useState<Step[]>([firstStep]);
  const step = trail[trail.length - 1];
  const [front, setFront] = useState<Front>(FRONT[firstStep] ?? "signUp");
  const [back, setBack] = useState<"private" | "newPassword">("private");
  // The code step stays in place while it moves out again.
  const [codeDrawn, setCodeDrawn] = useState(false);
  const [switchProblem, setSwitchProblem] = useState<string | null>(null);

  // Taps do nothing while the badge moves.
  const moving = useRef(false);
  const done = useRef<Record<Move, boolean>>(NOTHING);
  // The name of the log in is filled in already, so the password is asked first.
  const nameKnown = useRef(identifier !== "");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const signUp = useSignUp();
  const logIn = useLogIn(identifier);
  const recovery = useRecovery();
  const code = useEmailCode(() => {
    // Someone new is greeted by name first.
    if (code.known || signUp.displayName.trim() === "") leave();
    else greet(signUp.displayName.trim());
  });

  const nameRef = useRef<TextInput>(null);
  const usernameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const loginRef = useRef<TextInput>(null);
  const loginPasswordRef = useRef<TextInput>(null);
  const recoverRef = useRef<TextInput>(null);
  const newCodeRef = useRef<TextInput>(null);
  const newPasswordRef = useRef<TextInput>(null);
  const codeRef = useRef<TextInput>(null);

  // ---- Where everything stands ----

  const keyboard = useKeyboard(height);
  const expected = expectedKeyboard(height);
  // The keyboard is on its way: the badge already goes to its place above it.
  const [waiting, setWaiting] = useState(false);
  const compact = isCompact(height, insets.top, expected);
  const input = {
    width,
    height,
    top: insets.top,
    bottom: insets.bottom,
    compact,
    font: Math.min(Math.max(fontScale, 1), MAX_FONT),
    accounts: accounts.length,
  };
  const shownKeyboard = keyboard > 0 ? keyboard : waiting ? expected : 0;
  const layout = layOut({ ...input, keyboard: shownKeyboard });
  // The strap and the cube keep their size while the keyboard moves.
  const steady = layOut({ ...input, keyboard: expected });

  const onAccounts = front === "accounts";
  const place = onAccounts ? layout.accounts : layout.badge;
  const card = onAccounts ? layout.accountsCard : layout.card;

  const cardY = useSharedValue(place.cardY);
  const cardHeight = useSharedValue(card);
  const buttonY = useSharedValue(place.buttonY);
  const cubeY = useSharedValue(layout.code.cubeY);
  const wordsY = useSharedValue(layout.code.y);

  const enter = useSharedValue(0);
  const username = useSharedValue(0);
  const turn = useSharedValue(0);
  const codeTime = useSharedValue(0);
  const times: Record<Move, SharedValue<number>> = { enter, username, turn, code: codeTime };
  // The questions on the front of the badge, and everything at once.
  const words = useSharedValue(1);
  const all = useSharedValue(0);
  // The intro is drawn until it is over. Then what comes after the right code.
  const [introDrawn, setIntroDrawn] = useState(withIntro);
  // The badge is not needed before that, and drawing it would keep the cube waiting.
  const [badgeDrawn, setBadgeDrawn] = useState(!withIntro);
  const outro = useSharedValue(0);
  const [hello, setHello] = useState<{ name: string; y: number } | null>(null);
  // After a log in: who it is, for the other side of the badge.
  const [person, setPerson] = useState<Names | null>(null);
  const [asking, setAsking] = useState(false);
  const loggedIn = useSharedValue(0);
  // Everything stays where it is while the keyboard goes.
  const greeting = useRef(false);
  // "Look around": the first screen leaves, its logo stays for Home.
  const away = useSharedValue(0);

  useEffect(() => {
    if (greeting.current) return;
    // Out of view it goes straight to its place.
    const hidden = enter.get() < 0.3;
    const to = (value: SharedValue<number>, target: number) =>
      value.set(hidden ? target : withTiming(target, { duration: 320, easing: curves.move }));
    to(cardY, place.cardY);
    to(cardHeight, card);
    to(buttonY, place.buttonY);
    to(cubeY, layout.code.cubeY);
    to(wordsY, layout.code.y);
  }, [
    place.cardY,
    place.buttonY,
    card,
    layout.code.cubeY,
    layout.code.y,
    enter,
    cardY,
    cardHeight,
    buttonY,
    cubeY,
    wordsY,
  ]);

  // ---- Going from step to step ----

  function later(wait: number, what: () => void) {
    timers.current.push(setTimeout(what, wait));
  }

  function focusStep(next: Step, wait: number) {
    const field = {
      first: null,
      accounts: null,
      name: nameRef,
      username: usernameRef,
      private: emailRef,
      login: nameKnown.current ? loginPasswordRef : loginRef,
      recover: recoverRef,
      newPassword: newCodeRef,
      code: codeRef,
    }[next];
    if (!field || (keyboard === 0 && !keyboardOpensItself())) {
      Keyboard.dismiss();
      setWaiting(false);
      return;
    }
    setWaiting(true);
    later(wait, () => field.current?.focus());
    // No keyboard came (one is plugged in): the badge takes the whole screen.
    later(wait + 900, () => setWaiting(false));
  }

  function arrived() {
    moving.current = false;
  }

  // Draws what the next step needs. The front of the badge stays while it turns or leaves.
  function draw(next: Step) {
    const nextFront = FRONT[next];
    if (nextFront) setFront(nextFront);
    if (next === "private" || next === "username") setBack("private");
    if (next === "newPassword") setBack("newPassword");
    setCodeDrawn(next === "code");
  }

  function go(next: Step, way: Step[]) {
    if (moving.current) return;
    moving.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];

    const before = done.current;
    const after = doneAt(next, before);
    done.current = after;
    const changed = MOVES.filter((move) => before[move] !== after[move]);

    if (still || changed.length > 1) {
      // One short fade instead of the moves.
      const swap = () => {
        for (const move of MOVES) times[move].set(after[move] ? LENGTH[move] : 0);
        setTrail(way);
        draw(next);
        focusStep(next, 100);
        // A moment later, so everything stands in its place before it is seen.
        later(60, () =>
          all.set(
            withTiming(1, { duration: 380, easing: curves.fade, reduceMotion: ReduceMotion.Never }),
          ),
        );
        later(440, arrived);
      };
      all.set(
        withTiming(
          0,
          { duration: 260, easing: curves.fade, reduceMotion: ReduceMotion.Never },
          () => {
            scheduleOnRN(swap);
          },
        ),
      );
      return;
    }

    setTrail(way);
    if (changed.length === 0) {
      // Another question on the same side of the badge.
      const swap = () => {
        draw(next);
        words.set(withTiming(1, { duration: 300, easing: curves.fade }));
        focusStep(next, 60);
        later(300, arrived);
      };
      words.set(
        withTiming(0, { duration: 200, easing: curves.fade }, () => {
          scheduleOnRN(swap);
        }),
      );
      return;
    }

    const move = changed[0];
    const forward = after[move];
    const length = (LENGTH[move] * 1000) / (forward ? 1 : BACK_SPEED);
    if (forward) draw(next);
    else if (move !== "enter" && move !== "code") draw(next);
    focusStep(next, forward ? (KEYBOARD_AFTER[move] ?? 0) : 300);
    const finish = () => {
      if (!forward) draw(next);
      arrived();
    };
    times[move].set(
      withTiming(forward ? LENGTH[move] : 0, { duration: length, easing: Easing.linear }, () => {
        scheduleOnRN(finish);
      }),
    );
  }

  const forward = (next: Step) => go(next, [...trail, next]);

  function goBack() {
    if (moving.current) return;
    // The code was used, so the person is logged in: there is nothing to go back to.
    if (step === "newPassword" && recovery.codeUsed) leave();
    else if (trail.length > 1) go(trail[trail.length - 2], trail.slice(0, -1));
    else if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  // The pages of the app. Expo Router keeps them inside one outer route.
  function pages() {
    const outer = navigation.getRootState();
    return outer?.routes[0]?.name === "__root" ? outer.routes[0].state : outer;
  }

  // In: back to where the person came from, or Home. A link can open this screen on top of another one
  // of getting in, so all of them close, not only the top one.
  function leave() {
    Keyboard.dismiss();
    const { index = 0, key } = pages() ?? {};
    if (index > 0) navigation.dispatch({ ...CommonActions.goBack(), target: key });
    else router.replace("/");
  }

  // Home is the page that comes next, not another one that is under this one.
  function homeIsNext() {
    const { index = 0, routes = [] } = pages() ?? {};
    const under = routes[index - 1];
    const tab = under?.state?.routes[under.state.index ?? 0]?.name ?? "index";
    return !under || (under.name === "(tabs)" && tab === "index");
  }

  // Into Home, which comes up out of the logo: its middle and the size of its box.
  function leaveInto(place: LogoPlace) {
    if (!homeIsNext()) return leave();
    comeUp(place);
    // Once the logo stands over this screen.
    later(60, leave);
  }

  function greet(name: string) {
    moving.current = true;
    greeting.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setHello({ name, y: cubeY.get() });
    Keyboard.dismiss();
    AccessibilityInfo.announceForAccessibility(`Nice to meet you, ${name}`);
    const { size, down } = boxOf(steady.hello.logo);
    const next = () => leaveInto({ x: width / 2, y: steady.hello.logoY + down, size });
    // After the cube that moves is drawn over the one that stood there.
    later(90, () =>
      outro.set(
        withTiming(
          OUTRO.end,
          {
            duration: OUTRO.end * 1000,
            easing: Easing.linear,
            reduceMotion: ReduceMotion.Never,
          },
          () => {
            scheduleOnRN(next);
          },
        ),
      ),
    );
  }

  // Logged in, and Home is next: the badge turns to the name (from either side), and Home comes up out of its logo.
  async function turnAway() {
    if (still || !homeIsNext()) return leave();
    moving.current = true;
    setAsking(true);
    const names = await fetchNames(NAMES_WAIT);
    setAsking(false);
    if (names === null) return leave();
    greeting.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPerson(names);
    Keyboard.dismiss();
    setWaiting(false);
    const cardTo = Math.max(cardY.get(), 0.46 * height - layout.card / 2);
    const { size, down } = boxOf(layout.logoSize);
    const next = () =>
      leaveInto({
        x: width / 2,
        y: cardTo + layout.logoY + down,
        size,
        light: cardTo + 0.45 * layout.card,
      });
    // After the name is drawn on the other side.
    later(60, () => {
      buttonY.set(withTiming(height + 20, { duration: 560, easing: curves.move }));
      cardY.set(withDelay(100, withTiming(cardTo, { duration: 1100, easing: curves.move })));
      cardHeight.set(withTiming(layout.card, { duration: 560, easing: curves.move }));
      // Nothing on this side leaves first, so the turn starts a little on its way.
      const fromFront = turn.get() < LENGTH.turn / 2;
      if (fromFront) turn.set(TURN_FROM);
      turn.set(
        withTiming(fromFront ? LENGTH.turn : TURN_FROM, {
          duration: (LENGTH.turn - TURN_FROM) * 1000,
          easing: Easing.linear,
        }),
      );
      loggedIn.set(
        withTiming(
          LOGGED_IN.end,
          { duration: LOGGED_IN.end * 1000, easing: Easing.linear },
          (finished) => {
            if (finished) scheduleOnRN(next);
          },
        ),
      );
    });
  }

  function goLookAround() {
    if (moving.current) return;
    moving.current = true;
    const { size, down } = boxOf(first.logo);
    const next = () => {
      lookAround();
      leaveInto({ x: width / 2, y: first.logoY + down, size });
    };
    away.set(
      withTiming(
        1,
        { duration: 340, easing: Easing.linear, reduceMotion: ReduceMotion.Never },
        () => {
          scheduleOnRN(next);
        },
      ),
    );
  }

  // The first step: the first screen fades in, a badge comes down on its strap.
  useEffect(() => {
    const pending = timers.current;
    all.set(
      withTiming(1, { duration: 380, easing: curves.fade, reduceMotion: ReduceMotion.Never }),
    );
    if (withIntro) {
      introPlays();
      moving.current = true;
      // It ends when the move itself is done: a slow phone starts it later.
      const end = () => {
        setIntroDrawn(false);
        intro.set(INTRO);
        // Not in one go: then Reanimated still moves the cube after its views are gone.
        later(60, () => {
          setBadgeDrawn(true);
          arrived();
        });
      };
      // A moment later, so the first drawing of the cube does not take a part of the move.
      pending.push(
        setTimeout(() => {
          intro.set(
            withTiming(
              introLength(still),
              {
                duration: introLength(still) * 1000,
                easing: Easing.linear,
                reduceMotion: ReduceMotion.Never,
              },
              (finished) => {
                if (finished) scheduleOnRN(end);
              },
            ),
          );
        }, 120),
      );
    }
    if (firstStep !== "first") {
      done.current = doneAt(firstStep, NOTHING);
      moving.current = true;
      enter.set(
        still
          ? LENGTH.enter
          : withTiming(LENGTH.enter, { duration: LENGTH.enter * 1000, easing: Easing.linear }),
      );
      // In a callback, because the keyboard has to be asked for after the first drawing.
      pending.push(
        setTimeout(() => focusStep(firstStep, still ? 300 : 860), 0),
        setTimeout(arrived, still ? 380 : LENGTH.enter * 1000),
      );
    }
    return () => pending.forEach(clearTimeout);
    // Only once, when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back of Android. Asked for again after every change, so it always knows the step.
  useEffect(() => {
    if (!focused) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (moving.current) return true;
      if (step === "first") return false;
      goBack();
      return true;
    });
    return () => back.remove();
  });

  async function pressMain() {
    if (moving.current) return;
    if (step === "name") {
      if (signUp.nameDone()) forward("username");
    } else if (step === "username") {
      if (await signUp.usernameDone()) forward("private");
    } else if (step === "private") {
      const outcome = await signUp.create();
      if (outcome === "in") await turnAway();
      if (outcome === "code") {
        code.start(signUp.email.trim(), false);
        forward("code");
      }
    } else if (step === "login") {
      const outcome = await logIn.submit();
      if (outcome.in) await turnAway();
      else if (outcome.confirm) {
        code.start(outcome.confirm, true);
        forward("code");
      }
    } else if (step === "recover") {
      if (recovery.usernameSent) goBack();
      else if (await recovery.send()) forward("newPassword");
    } else if (step === "newPassword") {
      if (await recovery.save()) await turnAway();
    } else if (step === "accounts") {
      forward("name");
    }
  }

  function openLogIn(name: string) {
    if (moving.current) return;
    logIn.start(name);
    nameKnown.current = name !== "";
    forward("login");
  }

  function chooseAccount(account: SavedAccount) {
    if (moving.current) return;
    if (account.needsLogin) {
      openLogIn(account.username ?? account.email ?? "");
      return;
    }
    moving.current = true;
    setSwitchProblem(null);
    void switchAccount(account.userId).then((result) => {
      moving.current = false;
      if (result === "ok") void turnAway();
      else if (result === "needs_login") openLogIn(account.username ?? account.email ?? "");
      else setSwitchProblem("No connection. Try again.");
    });
  }

  function logInInstead() {
    if (moving.current) return;
    logIn.start(code.email);
    nameKnown.current = true;
    go("login", trail[0] === "first" ? ["first", "login"] : ["login"]);
  }

  // ---- What moves ----

  const fliesIn = firstStep === "first";
  const { first, logoY, logoSize } = layout;
  const strapReach = steady.badge.cardY;
  const radius = Math.min(width, 640) * 1.3;

  // The badge comes down, swings a little and stands still; for the code it leaves upwards.
  const rig = useAnimatedStyle(() => {
    const time = enter.get();
    const above = cardY.get() + cardHeight.get() + 70;
    const swing =
      time > 0.45 && time < 1.8
        ? 1.2 *
          Math.sin(2 * Math.PI * 0.62 * (time - 0.45)) *
          Math.exp(-2.5 * (time - 0.45)) *
          (1 - ease.fade(part(time, 1.25, 1.8)))
        : 0;
    return {
      opacity: 1 - ease.fade(part(loggedIn.get(), LOGGED_IN.turned, LOGGED_IN.end)),
      transform: [
        {
          translateY:
            cardY.get() -
            above * (1 - ease.drop(part(time, 0.14, 1.38))) -
            (above + 10) * ease.leave(part(codeTime.get(), 0.1, 0.82)),
        },
        { rotate: swing + "deg" },
      ],
    };
  });

  // The logo on its way from the first screen to the badge. It follows the badge, which still swings.
  const flying = useAnimatedStyle(() => {
    const time = enter.get();
    const share = ease.move(part(time, 0.1, 1.26));
    const drop = ease.drop(part(time, 0.14, 1.38));
    const badge = cardY.get() - (cardY.get() + cardHeight.get() + 70) * (1 - drop) + logoY;
    return {
      opacity: time < LENGTH.enter ? logoShown(intro.get(), still && introDrawn) : 0,
      transform: [
        { translateY: between(first.logoY, badge, share) - first.logo / 2 },
        { scale: Math.pow(logoSize / first.logo, share) },
      ],
    };
  });

  // The logo of the badge, which stays when the badge fades.
  const staying = useAnimatedStyle(() => ({
    opacity: loggedIn.get() >= LOGGED_IN.turned ? 1 : 0,
    transform: [{ translateY: cardY.get() + logoY - logoSize / 2 }],
  }));

  const firstWords = useAnimatedStyle(() => ({
    opacity: 1 - ease.fade(Math.max(part(enter.get(), 0, 0.34), away.get())),
  }));
  const bar = useAnimatedStyle(() => ({
    opacity:
      ease.fade(part(enter.get(), 1.05, 1.55)) *
      (1 - ease.fade(part(Math.max(outro.get(), loggedIn.get()), 0, 0.3))),
  }));
  const button = useAnimatedStyle(() => ({
    opacity: 1 - ease.fade(part(codeTime.get(), 0, 0.3)),
    transform: [
      {
        translateY: between(height + 20, buttonY.get(), ease.enter(part(enter.get(), 0.94, 1.6))),
      },
    ],
  }));
  const glow = useAnimatedStyle(() => {
    const onBadge = cardY.get() + 0.45 * cardHeight.get();
    const y = between(
      between(first.logoY, onBadge, ease.move(part(enter.get(), 0.1, 1.38))),
      cubeY.get(),
      ease.move(part(codeTime.get(), 0.1, 1.2)),
    );
    const last = between(y, steady.hello.logoY, ease.move(part(outro.get(), 0.12, 1.1)));
    return {
      opacity: ease.fade(part(intro.get(), 0.1, 1.4)),
      transform: [{ translateY: last - radius }],
    };
  });
  const everything = useAnimatedStyle(() => ({ opacity: all.get() }));

  // ---- Drawing ----

  const loading = signUp.loading || logIn.loading || recovery.loading || asking;
  const frontLabel = {
    signUp: "Next",
    login: "Log in",
    accounts: "Create account",
    recover: recovery.usernameSent
      ? "Log in"
      : recovery.forgotten === "username"
        ? "Email me my username"
        : "Email me a code",
  }[front];
  const backLabel = back === "newPassword" ? "Save and log in" : "Create account";
  const turned = step === "private" || step === "newPassword";
  const onBadge = step !== "first" && step !== "code";
  const number = code.known && step === "code" ? undefined : NUMBER[step];
  const showBack = step !== "first" && (step !== "accounts" || trail.length > 1 || canLeave);

  const needed = onAccounts
    ? layout.neededAccounts
    : step === "first" || step === "code"
      ? 0
      : layout.needed;
  const content = Math.max(height, needed + shownKeyboard);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, everything]}>
      {/* A swipe would throw away what was typed, so past the first step only Back goes back. */}
      <Stack.Screen options={{ gestureEnabled: trail.length === 1 }} />
      <Animated.View
        pointerEvents="none"
        style={[{ position: "absolute", top: 0, left: width / 2 - radius }, glow]}
      >
        <Glow radius={radius} />
      </Animated.View>

      <ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ height: content }}
        scrollEnabled={content > height + 1}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        bounces={false}
        overScrollMode="never"
      >
        {fliesIn ? (
          <Animated.View
            pointerEvents={step === "first" ? "box-none" : "none"}
            aria-hidden={step !== "first"}
            importantForAccessibility={step === "first" ? "auto" : "no-hide-descendants"}
            accessibilityElementsHidden={step !== "first"}
            style={[StyleSheet.absoluteFill, { height }, firstWords]}
          >
            <FirstScreen
              layout={layout}
              intro={intro}
              still={still && introDrawn}
              onCreate={() => forward("name")}
              onLogIn={() => forward(logInStep)}
              onLookAround={goLookAround}
            />
          </Animated.View>
        ) : null}

        {badgeDrawn ? (
          <Animated.View
            pointerEvents={onBadge ? "box-none" : "none"}
            style={[
              {
                position: "absolute",
                top: 0,
                left: 0,
                width,
                height: card,
                transformOrigin: [width / 2, -120 - strapReach, 0],
              },
              rig,
            ]}
          >
            <Strap width={width} reach={strapReach} />
            <View
              pointerEvents="box-none"
              style={{ position: "absolute", left: layout.left, width: layout.inner, top: 0 }}
            >
              <BadgeFace
                side="front"
                active={onBadge && !turned && person === null}
                turn={turn}
                height={cardHeight}
              >
                {person && turned ? (
                  <NameSide layout={layout} person={person} />
                ) : (
                  <FrontSide
                    layout={layout}
                    enter={enter}
                    flies={fliesIn}
                    height={cardHeight}
                    shown={words}
                  >
                    {front === "signUp" ? (
                      <SignUpFront
                        layout={layout}
                        form={signUp}
                        step={step === "name" || step === "username" ? step : null}
                        username={username}
                        turn={turn}
                        nameRef={nameRef}
                        usernameRef={usernameRef}
                        onNext={pressMain}
                      />
                    ) : front === "login" ? (
                      <LogInFront
                        layout={layout}
                        form={logIn}
                        nameRef={loginRef}
                        passwordRef={loginPasswordRef}
                        onDone={pressMain}
                        onHelp={() => forward("recover")}
                      />
                    ) : front === "recover" ? (
                      <RecoverFront
                        layout={layout}
                        form={recovery}
                        emailRef={recoverRef}
                        onDone={pressMain}
                      />
                    ) : (
                      <AccountsFront
                        layout={layout}
                        accounts={accounts}
                        problem={switchProblem}
                        onChoose={chooseAccount}
                        onOther={() => openLogIn("")}
                      />
                    )}
                  </FrontSide>
                )}
              </BadgeFace>
              <BadgeFace
                side="back"
                active={turned && person === null}
                turn={turn}
                height={cardHeight}
                blue={person !== null && !turned}
              >
                {person && !turned ? (
                  <NameSide layout={layout} person={person} />
                ) : back === "newPassword" ? (
                  <NewPasswordSide
                    layout={layout}
                    form={recovery}
                    active={step === "newPassword"}
                    codeRef={newCodeRef}
                    passwordRef={newPasswordRef}
                    onDone={pressMain}
                  />
                ) : (
                  <PrivateSide
                    layout={layout}
                    form={signUp}
                    active={step === "private"}
                    emailRef={emailRef}
                    passwordRef={passwordRef}
                    onDone={pressMain}
                  />
                )}
              </BadgeFace>
            </View>
          </Animated.View>
        ) : null}

        {person ? (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center" },
              staying,
            ]}
          >
            <LogoMark size={logoSize} on="blue" full />
          </Animated.View>
        ) : null}

        {fliesIn ? (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center" },
              flying,
            ]}
          >
            <LogoMark size={first.logo} on="blue" full />
          </Animated.View>
        ) : null}

        {introDrawn ? <IntroCube layout={layout} time={intro} still={still} /> : null}

        {codeDrawn ? (
          <CodeStep
            layout={layout}
            form={code}
            active={step === "code" && hello === null}
            time={codeTime}
            outro={outro}
            cubeSize={steady.code.cube}
            cubeY={cubeY}
            wordsY={wordsY}
            inputRef={codeRef}
            onLogIn={logInInstead}
          />
        ) : null}

        {hello ? (
          <Greeting
            layout={steady}
            name={hello.name}
            time={outro}
            from={{ y: hello.y, size: steady.code.cube }}
            still={still}
          />
        ) : null}

        <Animated.View
          pointerEvents={showBack ? "box-none" : "none"}
          style={[
            { position: "absolute", top: layout.top, left: layout.left, width: layout.inner },
            bar,
          ]}
        >
          <View className="h-[46px] flex-row items-center justify-between">
            {showBack ? (
              <RoundButton kind="glass" icon="back" label="Back" onPress={goBack} />
            ) : (
              <View />
            )}
            {number ? <StepPill step={number} delay={STICKER_AFTER[step] ?? 0} /> : null}
          </View>
        </Animated.View>

        {badgeDrawn ? (
          <Animated.View
            pointerEvents={onBadge ? "box-none" : "none"}
            aria-hidden={!onBadge}
            importantForAccessibility={onBadge ? "auto" : "no-hide-descendants"}
            accessibilityElementsHidden={!onBadge}
            style={[
              { position: "absolute", top: 0, left: layout.left, width: layout.inner },
              button,
            ]}
          >
            <MainButton
              label={frontLabel}
              turnedLabel={backLabel}
              turned={turned}
              turn={turn}
              height={layout.button}
              loading={loading}
              onPress={pressMain}
            />
          </Animated.View>
        ) : null}
      </ScrollView>
    </Animated.View>
  );
}
