import { useEffect, type ReactNode, type RefObject } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { CodeCube } from "@/features/auth/getting-in/code-cube";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import { LENGTH, ease, part } from "@/features/auth/getting-in/motion";
import type { EmailCodeForm } from "@/features/auth/getting-in/use-email-code";
import { OTP_LENGTH } from "@/features/auth/verify-email-api";
import { TABULAR } from "@/theme/tabular";

const DIGITS = Array.from({ length: OTP_LENGTH }, (_, index) => index);
const FILLED_SHADOW = { boxShadow: "0px 4px 12px rgba(6, 14, 62, 0.16)" };

// Step 4 of a new account: the code from the email, on the stage. No button: the last digit sends it.
export function CodeStep({
  layout,
  form,
  active,
  time,
  outro,
  cubeSize,
  cubeY,
  wordsY,
  inputRef,
  onLogIn,
}: {
  layout: Layout;
  form: EmailCodeForm;
  active: boolean;
  time: SharedValue<number>;
  // Above 0 the code was right: the words leave, and the cube is drawn by the greeting.
  outro: SharedValue<number>;
  // Fixed while the keypad moves.
  cubeSize: number;
  // The middle of the cube, and the top of the words.
  cubeY: SharedValue<number>;
  wordsY: SharedValue<number>;
  inputRef: RefObject<TextInput | null>;
  onLogIn: () => void;
}) {
  const wrong = form.problem !== null && form.code.length === OTP_LENGTH;
  const shake = useSharedValue(0);
  useEffect(() => {
    if (!wrong) return;
    const step = (x: number) => withTiming(x, { duration: 105 });
    shake.set(withSequence(step(-5), step(4), step(-2), step(0)));
  }, [wrong, shake]);

  const cube = useAnimatedStyle(() => {
    const share = ease.enter(part(time.get(), 0.62, 1.47));
    return {
      opacity: outro.get() > 0 ? 0 : ease.fade(part(time.get(), 0.62, 1.12)),
      transform: [
        { translateY: cubeY.get() - cubeSize / 2 + 12 * (1 - share) },
        { scale: 0.95 + 0.05 * share },
      ],
    };
  });
  const words = useAnimatedStyle(() => ({ transform: [{ translateY: wordsY.get() }] }));
  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  return (
    <View
      pointerEvents={active ? "box-none" : "none"}
      aria-hidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      accessibilityElementsHidden={!active}
      className="absolute inset-0"
    >
      <Animated.View
        style={[{ position: "absolute", top: 0, left: (layout.width - cubeSize) / 2 }, cube]}
      >
        <CodeCube size={cubeSize} filled={form.problem ? 0 : form.code.length} />
      </Animated.View>

      <Animated.View
        style={[{ position: "absolute", top: 0, left: layout.left, width: layout.inner }, words]}
      >
        <Entering time={time} outro={outro} index={0}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={MAX_FONT}
            textBreakStrategy="simple"
            className="type-heading-dialog text-center text-on-primary"
          >
            Check your email
          </Text>
        </Entering>
        <Entering time={time} outro={outro} index={1}>
          <View
            className="items-center justify-start"
            style={{ height: layout.code.sentence, marginTop: layout.tall ? 6 : 2 }}
          >
            {form.problem ? (
              <View className="rounded-full bg-error-fill px-4 py-2.5">
                <Text
                  accessibilityLiveRegion="assertive"
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                  className="type-label-caption text-error"
                >
                  {form.problem}
                </Text>
              </View>
            ) : (
              <Sentence email={form.email} known={form.known} />
            )}
          </View>
        </Entering>

        <Entering time={time} outro={outro} index={2}>
          <Animated.View style={[{ marginTop: layout.tall ? 22 : 12 }, shaking]}>
            <View className="flex-row gap-2" style={{ height: layout.code.boxes }}>
              {DIGITS.map((index) => (
                <DigitBox
                  key={index}
                  digit={form.code[index]}
                  current={index === form.code.length}
                  wrong={wrong}
                />
              ))}
            </View>
            {/* One field over all six boxes, so a pasted or suggested code fills them at once. */}
            <TextInput
              ref={inputRef}
              accessibilityLabel={`Code, ${OTP_LENGTH} digits`}
              value={form.code}
              onChangeText={form.type}
              tabIndex={active ? 0 : -1}
              caretHidden
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              autoCorrect={false}
              className="absolute inset-0"
              style={{
                color: "transparent",
                backgroundColor: "transparent",
                fontSize: 16,
                opacity: Platform.OS === "web" ? 0 : 0.02,
              }}
            />
          </Animated.View>
        </Entering>

        <Entering time={time} outro={outro} index={3}>
          <View
            className="h-11 flex-row items-center justify-between"
            style={{ marginTop: layout.tall ? 10 : 2 }}
          >
            {form.seconds > 0 ? (
              <Text
                maxFontSizeMultiplier={MAX_FONT}
                style={TABULAR}
                className="type-label-control text-on-stage"
              >
                {`Send again in ${form.seconds} s`}
              </Text>
            ) : (
              <WordLink
                label="Send again"
                disabled={form.sending || form.checking}
                onPress={form.sendAgain}
              />
            )}
            {form.known ? null : <WordLink label="Log in instead" onPress={onLogIn} />}
          </View>
        </Entering>
      </Animated.View>
    </View>
  );
}

function Sentence({ email, known }: { email: string; known: boolean }) {
  const address = <Text className="type-body-strong text-on-primary">{email}</Text>;
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT}
      numberOfLines={2}
      className="type-body-regular max-w-[280px] text-center text-on-stage"
    >
      {known ? "Your code is on its way to " : "If "}
      {address}
      {known ? "." : " is new here, your code is on its way."}
    </Text>
  );
}

function DigitBox({ digit, current, wrong }: { digit?: string; current: boolean; wrong: boolean }) {
  return (
    <View
      style={digit ? FILLED_SHADOW : undefined}
      className={
        "h-full flex-1 items-center justify-center rounded-[14px] " +
        (digit
          ? "bg-card"
          : current
            ? "border-2 border-on-primary bg-on-primary/15"
            : "border border-on-primary/20 bg-on-primary/15")
      }
    >
      {digit ? (
        <Text
          maxFontSizeMultiplier={1.2}
          className={"type-heading-dialog " + (wrong ? "text-error" : "text-primary")}
        >
          {digit}
        </Text>
      ) : null}
    </View>
  );
}

function WordLink({
  label,
  disabled = false,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={"h-11 justify-center active:opacity-70" + (disabled ? " opacity-60" : "")}
    >
      <Text
        maxFontSizeMultiplier={MAX_FONT}
        textBreakStrategy="simple"
        className="type-label-control pr-0.5 text-on-primary"
      >
        {label}
      </Text>
    </Pressable>
  );
}

// The parts come in from top to bottom, one just after the other.
function Entering({
  time,
  outro,
  index,
  children,
}: {
  time: SharedValue<number>;
  outro: SharedValue<number>;
  index: number;
  children: ReactNode;
}) {
  const from = 0.94 + 0.07 * index;
  const away = 0.03 * Math.max(0, 2 - index);
  const style = useAnimatedStyle(() => {
    const done = part(time.get(), from, Math.min(from + 0.6, LENGTH.code));
    return {
      opacity: ease.fade(done) * (1 - ease.fade(part(outro.get(), away, away + 0.3))),
      transform: [{ translateY: 12 * (1 - ease.enter(done)) }],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}
