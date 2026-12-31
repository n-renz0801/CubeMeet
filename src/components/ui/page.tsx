import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused, useScrollToTop } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type ViewToken,
} from "react-native";
import Animated, {
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import {
  arriving,
  ArrivingRow,
  ComingContext,
  isLoading,
  useGliding,
} from "@/components/ui/arrive";
import { OutOfDateNote } from "@/components/ui/out-of-date-note";
import { SHEET_OVERLAP, StageCorners, StageLight } from "@/components/ui/stage";
import { TAB_ROOM } from "@/components/ui/tab-pill";
import { useWindowColor } from "@/lib/window-color";
import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

// The same colors as card and stageEdge, see-through: where a fade ends.
const CLEAR_WHITE = "rgba(255, 255, 255, 0)";
const CLEAR_EDGE = "rgba(15, 39, 136, 0)";
// The strip behind the clock.
const CLOCK = { position: "absolute", left: 0, right: 0, top: 0 } as const;
// How high the fade above a fixed button is.
const FADE = 36;
// The white behind a docked row: see-through at its top.
const DOCK_FADE = ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.92)", colors.card] as const;
// A row counts as in view when all of it is.
const WHOLE_ROW = { itemVisiblePercentThreshold: 100 };
const IN_FRONT = { zIndex: 1 };
const ROW = { width: "100%", maxWidth: 640, alignSelf: "center" } as const;
const stageComes = FadeIn.duration(times.arrive).easing(curves.fade);
// Longer than anything here takes to come in. What is drawn after it is simply there.
const MOMENT_MS = 500;
// The web has no transition between pages, so there the content of a page comes in by itself. Not of the
// first one: that is there with the site.
let opened = false;

// How a shrinking stage stands: `shift` is how far it has moved up, `share` the same from 0 to 1.
export type Shrink = { shift: SharedValue<number>; share: SharedValue<number> };

// The rows of a long list. They bring their own padding and line.
export type PageList<T> = {
  items: readonly T[];
  keyOf: (item: T) => string;
  row: (item: T, index: number) => ReactElement;
  // Under the last row (Load more).
  end?: ReactNode;
  // Rows move to their new places when the order changes.
  glides?: boolean;
  // The key of the row that passes in front of the others on its way.
  front?: string;
  // Which rows these are (the part of a profile, the round). Another set comes in anew.
  set?: string;
};

type PageProps<T> = {
  // A main page: the cobalt Stage. It scrolls away with the sheet.
  stage?: ReactElement;
  // In place of `stage`: a stage that stays in view and shrinks to `low` while the page scrolls. The
  // Page draws its light and moves it up; what must stay in place moves back down by `shift`. Another
  // `part` of the same page starts at its top, with the stage as small as it was.
  shrinking?: { stage: (shrink: Shrink) => ReactElement; low: number; part: string };
  // The stage fills the screen and there is no white sheet; `children` are only overlays. Give the Stage
  // `fill` too.
  bare?: boolean;
  // The page comes up from below: `behind` is what it covers, `share` how far the sheet is, 0 to 1.
  coming?: { behind: ReactNode; share: SharedValue<number> };
  // A plain white page: a Toolbar, which stays in view.
  toolbar?: ReactElement;
  // Stays in view at the bottom: the main action.
  footer?: ReactNode;
  // One of the four tabs: leaves room for the floating pill.
  tab?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  // The last refresh failed: one line says so, the old content stays.
  outOfDate?: boolean;
  // The stage and the content fade in when the page is made: this one takes the place of another in the
  // same screen. afterLoading: only when that was its loading page.
  arrives?: "always" | "afterLoading";
  // The content starts at the top again when this changes, and comes in (the step of a form).
  scrollKey?: string;
  // A long list under the content: only the rows near the screen are drawn. Rows run from edge to edge
  // of the column and bring their own padding. Give it without rows while they load: a page that gets
  // its list later is drawn anew.
  list?: PageList<T>;
  // A row of the list that stays at the bottom while its own place is out of view (your own result).
  dock?: { key: string; row: ReactElement };
  children?: ReactNode;
};

// The frame of every screen: a cobalt stage with a white sheet over it, or
// a plain white page with a toolbar. One centered column, at most 640 wide.
export function Page<T>({
  stage,
  shrinking,
  bare = false,
  coming,
  toolbar,
  footer,
  tab = false,
  refreshing = false,
  onRefresh,
  outOfDate = false,
  arrives,
  scrollKey,
  list,
  dock,
  children,
}: PageProps<T>) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const onStage = stage !== undefined || shrinking !== undefined;
  useWindowColor(colors.primary, focused && bare);
  // The white sheet has reached the clock, so the clock turns dark.
  const [past, setPast] = useState(false);
  const gliding = useGliding();
  const scrollY = useSharedValue(0);
  const stageHeight = useSharedValue(0);
  const top = insets.top;
  // A shrinking stage: its whole height, a good guess until it is measured.
  const low = shrinking?.low ?? 0;
  const [high, setHigh] = useState(low + 147);

  // A tap on the chosen tab goes back to the top.
  const scroller = useRef<Animated.ScrollView>(null);
  const listScroller = useRef<FlatList>(null);
  useScrollToTop(scroller);
  useScrollToTop(listScroller);

  // The keys of the rows in view. FlatList wants one function that never changes.
  const [inView, setInView] = useState<string[]>([]);
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      setInView(viewableItems.map((item) => item.key));
    },
    [],
  );

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  useAnimatedReaction(
    () =>
      low === 0 &&
      stageHeight.get() > 0 &&
      scrollY.get() > stageHeight.get() - SHEET_OVERLAP - top * 0.6,
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setPast, now);
    },
  );

  // Pulled down (iOS): the dark top of the stage goes on above it.
  const above = useAnimatedStyle(() => ({ height: Math.max(0, -scrollY.get()) }));
  // Behind the clock: cobalt while the stage slides under it, white once the sheet is there.
  const cobalt = useAnimatedStyle(() => ({
    opacity: past
      ? withTiming(0, { duration: 160, easing: curves.fade })
      : interpolate(scrollY.get(), [0, 40], [0, 1], Extrapolation.CLAMP),
  }));
  const white = useAnimatedStyle(() => ({
    opacity: withTiming(past ? 1 : 0, { duration: 160, easing: curves.fade }),
  }));

  const most = Math.max(0, high - low);
  // The stage rests high or low, never halfway: a page that scrolls at all scrolls far enough.
  const [viewHigh, setViewHigh] = useState(0);
  const [contentHigh, setContentHigh] = useState(0);
  const over = viewHigh > 0 ? contentHigh - viewHigh : 0;
  const restRoom = over > 1 && over < most ? Math.ceil(most - over) : 0;
  const resting =
    most > 0
      ? {
          onLayout: (event: LayoutChangeEvent) => setViewHigh(event.nativeEvent.layout.height),
          onContentSizeChange: (_: number, height: number) => setContentHigh(height - restRoom),
          snapToOffsets: [0, most],
          snapToEnd: false,
        }
      : undefined;
  const shift = useDerivedValue(() => Math.min(scrollY.get(), most));
  const shrunk = useDerivedValue(() => (most > 0 ? Math.max(0, shift.get()) / most : 0));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.get() }] }));
  // The light keeps its dark top at the clock and gets as low as the stage.
  const light = useAnimatedStyle(() => {
    const up = Math.max(0, shift.get());
    const whole = high + SHEET_OVERLAP;
    return { transform: [{ translateY: up }, { scaleY: (whole - up) / whole }] };
  });

  const part = shrinking?.part;
  const partBefore = useRef(part);
  useEffect(() => {
    if (part === partBefore.current) return;
    partBefore.current = part;
    const offset = Math.min(scrollY.get(), most);
    listScroller.current?.scrollToOffset({ offset, animated: false });
    scroller.current?.scrollTo({ y: offset, animated: false });
  }, [part, most, scrollY]);

  const [content, setContent] = useState(() => {
    const replaces = arrives === "always" || (arrives === "afterLoading" && isLoading());
    return {
      key: scrollKey,
      stage: replaces,
      comes: replaces || (Platform.OS === "web" && opened && !tab),
    };
  });
  if (content.key !== scrollKey) setContent({ key: scrollKey, stage: false, comes: true });
  useEffect(() => {
    opened = true;
    if (!content.comes) return;
    const timer = setTimeout(
      () => setContent((old) => ({ ...old, stage: false, comes: false })),
      MOMENT_MS,
    );
    return () => clearTimeout(timer);
  }, [content]);

  // The first rows come in where they take the place of a loading state or of another set. Rows that
  // come up while the page scrolls are simply there.
  const filled = list !== undefined && list.items.length > 0;
  const set = list?.set ?? "";
  const [rows, setRows] = useState({ filled, set, come: filled && content.comes });
  if (rows.filled !== filled || rows.set !== set) {
    setRows((old) => ({ filled, set, come: filled && (old.set !== set || isLoading()) }));
  }
  useEffect(() => {
    if (!rows.come) return;
    const timer = setTimeout(() => setRows((old) => ({ ...old, come: false })), MOMENT_MS);
    return () => clearTimeout(timer);
  }, [rows]);

  const { height: windowHeight } = useWindowDimensions();
  const share = coming?.share;
  const sheet = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: share
          ? (1 - share.get()) * Math.max(0, windowHeight - stageHeight.get() + SHEET_OVERLAP)
          : 0,
      },
    ],
  }));

  // iOS can scroll to the focused field by itself, but only without a footer to lift.
  const scrollsToField = Platform.OS === "ios" && !footer;
  const scrolling = {
    onScroll,
    scrollEventThrottle: 16,
    keyboardShouldPersistTaps: "handled" as const,
    keyboardDismissMode: "on-drag" as const,
    automaticallyAdjustKeyboardInsets: scrollsToField,
    style: { flex: 1 },
    refreshControl: onRefresh ? (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={onStage ? colors.onPrimary : colors.primary}
        colors={[colors.primary]}
        progressViewOffset={shrinking ? high : onStage ? top : 0}
      />
    ) : undefined,
  };
  // At the end of a long list the docked row would cover the last rows.
  const dockPlace =
    dock && list ? list.items.findIndex((item) => list.keyOf(item) === dock.key) : -1;
  // Until the list has said which rows are in view, it would show for a moment beside its own place.
  const knows = !rows.come || inView.some((key) => key.startsWith(set));
  const docked = dockPlace >= 0 && list && knows && !inView.includes(set + dock!.key);
  const dockRoom = dockPlace >= 0 && list && dockPlace < list.items.length - 5 ? 142 : 0;
  const bottomRoom =
    dockRoom + (tab ? insets.bottom + TAB_ROOM : footer ? FADE + 12 : insets.bottom + 32);

  const column = (
    <Animated.View entering={content.comes ? arriving : undefined}>
      <View className="w-full max-w-[640px] self-center px-5">
        <ComingContext value={content.comes}>{children}</ComingContext>
      </View>
    </Animated.View>
  );
  const head = shrinking ? (
    <View className="bg-card" style={{ paddingTop: high + SHEET_OVERLAP }}>
      {outOfDate ? <OutOfDateNote /> : null}
      {column}
    </View>
  ) : bare ? (
    <>
      {stage}
      {children}
    </>
  ) : onStage ? (
    <>
      <View
        onLayout={(event: LayoutChangeEvent) => stageHeight.set(event.nativeEvent.layout.height)}
      >
        <Animated.View
          entering={content.stage ? stageComes : undefined}
          // Else Android would fade the light and the words one by one.
          needsOffscreenAlphaCompositing={content.stage}
        >
          {stage}
        </Animated.View>
      </View>
      <Animated.View style={[{ marginTop: -SHEET_OVERLAP }, sheet]}>
        <View
          className="rounded-t-page bg-card"
          // On its way it reaches to the bottom of the screen: the page behind it is still blue.
          style={{ paddingTop: SHEET_OVERLAP, minHeight: coming ? windowHeight : undefined }}
        >
          {outOfDate ? <OutOfDateNote /> : null}
          {column}
        </View>
      </Animated.View>
    </>
  ) : (
    <View className="pt-6">{column}</View>
  );

  return (
    <View className={"flex-1 " + (bare || coming ? "bg-primary" : "bg-card")}>
      {coming?.behind}
      {focused ? <StatusBar style={onStage && !past ? "light" : "dark"} /> : null}
      {onStage ? (
        <Animated.View
          style={[
            { position: "absolute", left: 0, right: 0, top: 0, backgroundColor: colors.stageDeep },
            above,
          ]}
        />
      ) : (
        <View className="bg-card pb-2">{toolbar}</View>
      )}
      {outOfDate && !onStage ? <OutOfDateNote /> : null}
      {shrinking ? (
        // Over the page. Only its buttons take a touch, so a finger on the rest of it still scrolls.
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              zIndex: 1,
              pointerEvents: "box-none",
            },
            moved,
          ]}
        >
          <View
            style={{ pointerEvents: "box-none" }}
            onLayout={({ nativeEvent }) => setHigh(nativeEvent.layout.height)}
          >
            <View
              className="overflow-hidden"
              style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
            >
              <Animated.View
                style={[{ height: high + SHEET_OVERLAP, transformOrigin: "top" }, light]}
              >
                <StageLight />
              </Animated.View>
            </View>
            {shrinking.stage({ shift, share: shrunk })}
          </View>
          <StageCorners height={high} />
        </Animated.View>
      ) : null}
      <KeyboardAvoidingView behavior="padding" enabled={!scrollsToField} style={{ flex: 1 }}>
        {list ? (
          <Animated.FlatList
            ref={listScroller}
            {...scrolling}
            {...resting}
            data={list.items}
            keyExtractor={(item) => set + list.keyOf(item)}
            renderItem={({ item, index }) => (
              <ArrivingRow comes={rows.come} style={ROW}>
                {list.row(item, index)}
              </ArrivingRow>
            )}
            itemLayoutAnimation={list.glides ? gliding : undefined}
            CellRendererComponentStyle={({ item }) =>
              list.keyOf(item) === list.front ? IN_FRONT : undefined
            }
            initialNumToRender={12}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={WHOLE_ROW}
            ListHeaderComponent={head}
            ListFooterComponent={
              list.end ? (
                <View className="w-full max-w-[640px] self-center px-5">{list.end}</View>
              ) : null
            }
            contentContainerStyle={{ paddingBottom: bottomRoom + restRoom }}
          />
        ) : (
          <Animated.ScrollView
            ref={scroller}
            {...scrolling}
            {...resting}
            key={scrollKey}
            contentContainerStyle={
              bare ? { flexGrow: 1 } : { paddingBottom: bottomRoom + restRoom }
            }
          >
            {head}
          </Animated.ScrollView>
        )}
        {docked ? (
          // Takes no height itself, so it stands right above the footer or the edge of the screen.
          <View pointerEvents="box-none">
            <Animated.View
              entering={FadeIn.duration(180)}
              exiting={FadeOut.duration(120)}
              pointerEvents="box-none"
              style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
            >
              <LinearGradient
                pointerEvents="none"
                colors={DOCK_FADE}
                locations={[0, 0.2, 0.29]}
                style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
              />
              <View
                pointerEvents="box-none"
                className="w-full max-w-[640px] self-center pt-[52px]"
                style={{ paddingBottom: footer ? 14 : Math.max(insets.bottom, 22) + 12 }}
              >
                {dock?.row}
              </View>
            </Animated.View>
          </View>
        ) : null}
        {footer ? (
          <View className="bg-card" style={{ paddingBottom: Math.max(insets.bottom, 22) + 8 }}>
            <LinearGradient
              pointerEvents="none"
              colors={[CLEAR_WHITE, colors.card]}
              style={{ position: "absolute", left: 0, right: 0, top: -FADE, height: FADE }}
            />
            <View className="w-full max-w-[640px] self-center px-5">{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
      {stage && top > 0 ? (
        <>
          <Animated.View pointerEvents="none" style={[CLOCK, { height: top * 1.5 }, cobalt]}>
            <LinearGradient
              colors={[colors.stageEdge, colors.stageEdge, CLEAR_EDGE]}
              locations={[0, 0.42, 1]}
              style={{ flex: 1 }}
            />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[CLOCK, { height: top * 1.4 }, white]}>
            <LinearGradient
              colors={[colors.card, colors.card, CLEAR_WHITE]}
              locations={[0, 0.58, 1]}
              style={{ flex: 1 }}
            />
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}
