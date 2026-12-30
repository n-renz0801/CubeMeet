import { useState, type RefObject } from "react";
import { StyleSheet, Text, View, type TextInput } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { BadgeField } from "@/features/auth/getting-in/fields";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import { LENGTH, between, ease, part } from "@/features/auth/getting-in/motion";
import type { Hint, SignUpForm } from "@/features/auth/getting-in/use-sign-up";
import { colors } from "@/theme/colors";

// Steps 1 and 2 of a new account: the display name, which then becomes the name on the badge, and the
// username under it.
export function SignUpFront({
  layout,
  form,
  step,
  username,
  turn,
  nameRef,
  usernameRef,
  onNext,
}: {
  layout: Layout;
  form: SignUpForm;
  step: "name" | "username" | null;
  // The time of the move from the first question to the second.
  username: SharedValue<number>;
  turn: SharedValue<number>;
  nameRef: RefObject<TextInput | null>;
  usernameRef: RefObject<TextInput | null>;
  onNext: () => void;
}) {
  const question = useAnimatedStyle(() => {
    const gone = ease.fade(part(username.get(), 0, 0.41));
    return { opacity: 1 - gone, transform: [{ translateY: -6 * gone }] };
  });
  const firstField = useAnimatedStyle(() => ({
    opacity: 1 - ease.fade(part(username.get(), 0, 0.25)),
  }));
  // The username leaves again just before the badge turns.
  const secondField = useAnimatedStyle(() => ({
    opacity:
      ease.fade(part(username.get(), 0.69, LENGTH.username)) *
      (1 - ease.fade(part(turn.get(), 0.02, 0.4))),
  }));

  const field = { position: "absolute", left: 20, right: 20, top: layout.fieldY } as const;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[{ position: "absolute", left: 16, right: 16, top: layout.questionY }, question]}
      >
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={MAX_FONT}
          textBreakStrategy="simple"
          className="type-heading-section text-center text-ink"
        >
          What should we call you?
        </Text>
      </Animated.View>

      <BigName layout={layout} name={form.displayName.trim()} username={username} turn={turn} />
      <SmallUsername layout={layout} name={form.username} turn={turn} />

      <Animated.View
        pointerEvents={step === "name" ? "auto" : "none"}
        aria-hidden={step !== "name"}
        importantForAccessibility={step === "name" ? "auto" : "no-hide-descendants"}
        accessibilityElementsHidden={step !== "name"}
        style={[field, firstField]}
      >
        <BadgeField
          ref={nameRef}
          label="Display name"
          layout={layout}
          bad={form.nameHint.bad}
          value={form.displayName}
          onChangeText={(text) => step === "name" && form.typeName(text)}
          tabIndex={step === "name" ? 0 : -1}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={onNext}
        />
        <HintLine layout={layout} hint={form.nameHint} />
      </Animated.View>

      <Animated.View
        pointerEvents={step === "username" ? "auto" : "none"}
        aria-hidden={step !== "username"}
        importantForAccessibility={step === "username" ? "auto" : "no-hide-descendants"}
        accessibilityElementsHidden={step !== "username"}
        style={[field, secondField]}
      >
        <BadgeField
          ref={usernameRef}
          label="Pick a username"
          lead="@"
          layout={layout}
          bad={form.usernameHint.bad}
          mark={<UsernameMark state={form.usernameHint.bad ? "bad" : form.usernameState} />}
          value={form.username}
          onChangeText={(text) => step === "username" && form.typeUsername(text)}
          tabIndex={step === "username" ? 0 : -1}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={onNext}
        />
        <HintLine layout={layout} hint={form.usernameHint} />
      </Animated.View>
    </View>
  );
}

function UsernameMark({ state }: { state: "bad" | "free" | "taken" | "looking" | null }) {
  if (state === "looking") return <Spinner size={20} color={colors.accent} />;
  if (state === "free")
    return (
      <View className="h-5 w-5 items-center justify-center rounded-full bg-success">
        <Icon name="check" size={14} color={colors.onPrimary} />
      </View>
    );
  if (state === null) return null;
  return <Icon name="alert" size={20} color={colors.error} />;
}

export function HintLine({ layout, hint }: { layout: Layout; hint: Hint }) {
  return (
    <Text
      accessibilityLiveRegion="polite"
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
      maxFontSizeMultiplier={MAX_FONT}
      textBreakStrategy="simple"
      className={"type-label-caption text-center " + (hint.bad ? "text-error" : "text-muted")}
      style={{ marginTop: layout.compact ? 7 : 10 }}
    >
      {hint.text}
    </Text>
  );
}

// The size of the name in its field, against its size on the badge.
const SMALL = 16 / 24;

// The name on its way from the field to its place on the badge. A long one is made smaller, never cut.
function BigName({
  layout,
  name,
  username,
  turn,
}: {
  layout: Layout;
  name: string;
  username: SharedValue<number>;
  turn: SharedValue<number>;
}) {
  const [width, setWidth] = useState(0);
  const room = layout.inner - 44;
  const fit = width > room ? room / width : 1;
  // From the middle of the badge to the words in the field, which start at its left.
  const awayX = -(layout.inner / 2 - 36) + (width * SMALL) / 2;
  const line = Math.round(30 * layout.font);
  const labelLine = Math.round(18 * layout.font);
  const awayY =
    layout.fieldY + (layout.field + labelLine) / 2 - (layout.nameY + layout.nameHeight / 2);
  const style = useAnimatedStyle(() => {
    const time = username.get();
    const share = ease.move(part(time, 0.12, 0.97));
    return {
      opacity: ease.fade(part(time, 0.02, 0.2)),
      transform: [
        { translateX: awayX * (1 - share) },
        {
          translateY:
            awayY * (1 - share) +
            (layout.compact ? 18 : 28) * ease.move(part(turn.get(), 0.07, 0.68)),
        },
        { scale: between(SMALL, fit, share) },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: -600,
          right: -600,
          top: layout.nameY,
          height: layout.nameHeight,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_FONT}
        textBreakStrategy="simple"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        className="type-heading-dialog px-0.5 text-ink"
        style={{ height: line }}
      >
        {name}
      </Text>
    </Animated.View>
  );
}

// "@name" under the big name, for the moment before the badge turns.
function SmallUsername({
  layout,
  name,
  turn,
}: {
  layout: Layout;
  name: string;
  turn: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: ease.fade(part(turn.get(), 0.2, 0.56)),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          position: "absolute",
          left: 20,
          right: 20,
          top: layout.nameY + layout.nameHeight + (layout.compact ? 18 : 28),
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_FONT}
        className="type-body-input text-center text-muted"
      >
        {"@" + name}
      </Text>
    </Animated.View>
  );
}
