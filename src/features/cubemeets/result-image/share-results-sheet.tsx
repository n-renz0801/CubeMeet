import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Platform, Pressable, useWindowDimensions, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type Svg from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { times } from "@/theme/motion";

import type { SharedResults } from "./content";
import {
  designsFor,
  drawPicture,
  PICTURE_HEIGHT,
  PICTURE_WIDTH,
  type PictureContent,
  type PictureDesign,
  type PictureSize,
} from "./designs";
import { ResultPicture } from "./result-picture";
import { canSharePicture, savePicture, sharePicture } from "./save-picture";
import { usePhotos } from "./use-photos";

const SIZES = [
  { key: "story", label: "Story" },
  { key: "portrait", label: "Portrait" },
  { key: "square", label: "Square" },
] as const;
const NAMES: Record<PictureDesign, string> = {
  podium: "Podium",
  leaderboard: "Leaderboard",
  champion: "Champion",
};

const GAP = 14;
const SMALL = 0.92;
// The browser stops a swipe on this box, which stays in its place while the picture in it moves.
const SNAP = { scrollSnapAlign: "center" } as object;
// A browser keeps the drawing as one layer while it moves, instead of drawing it again each time.
const LAYER = Platform.OS === "web" ? ({ willChange: "transform, opacity" } as object) : null;
// Everything in the sheet that is not the picture.
const AROUND = 356;
const PROBLEM = {
  refused: "CubeMeet may not add photos. Allow it in the settings of your phone.",
  failed: "Couldn\u2019t make the image. Try again.",
};

// "Katipunan Cube Day", "3x3" -> "katipunan-cube-day-3x3-story.png"
function fileName(results: SharedResults, design: string, size: string): string {
  const words = [results.cubemeet, results.event, design, size].join(" ");
  const plain = words
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return plain + ".png";
}

// One picture in the row. The ones beside the chosen one are smaller and paler.
function Card({
  content,
  design,
  size,
  width,
  place,
  count,
  chosen,
  ready,
  scrolled,
  onPress,
  svgRef,
}: {
  content: PictureContent;
  design: PictureDesign;
  size: PictureSize;
  width: number;
  place: number;
  count: number;
  chosen: boolean;
  ready: boolean;
  scrolled: SharedValue<number>;
  onPress: () => void;
  svgRef: (svg: Svg | null) => void;
}) {
  const style = useAnimatedStyle(() => {
    const beside = Math.max(-1, Math.min(1, place - scrolled.get() / (width + GAP)));
    const away = Math.abs(beside);
    return {
      opacity: interpolate(away, [0, 1], [1, 0.5]),
      // Smaller, but the gap between them stays the same.
      transform: [
        { translateX: -beside * width * ((1 - SMALL) / 2) },
        { scale: interpolate(away, [0, 1], [1, SMALL]) },
      ],
    };
  });
  return (
    <View style={SNAP}>
      <Animated.View needsOffscreenAlphaCompositing style={[LAYER, style]}>
        <View
          accessible={chosen}
          accessibilityRole="image"
          accessibilityLabel={NAMES[design] + ", design " + (place + 1) + " of " + count}
          aria-hidden={!chosen}
          importantForAccessibility={chosen ? "yes" : "no-hide-descendants"}
          className="overflow-hidden rounded-[16px]"
          style={{
            width,
            height: (width * PICTURE_HEIGHT[size]) / PICTURE_WIDTH,
            backgroundColor: colors.stageDeep,
          }}
        >
          {ready ? (
            <View
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              style={{ pointerEvents: "none" }}
            >
              <ResultPicture
                ref={svgRef}
                drawing={drawPicture(design, size, content)}
                width={width}
              />
            </View>
          ) : null}
        </View>
        {/* Beside the drawing, not around it: a browser would draw it again when it is chosen. */}
        {chosen ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Show " + NAMES[design]}
            onPress={onPress}
            className="absolute inset-0 rounded-[16px]"
          />
        )}
      </Animated.View>
    </View>
  );
}

// Makes a picture of a finished event: swipe to a design, choose a size, then save or share it.
export function ShareResultsSheet({
  results,
  onClose,
}: {
  results: SharedResults;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width: window, height, fontScale } = useWindowDimensions();
  const still = useReducedMotion();
  const [size, setSize] = useState<PictureSize>("story");
  const [index, setIndex] = useState(0);
  // The first picture comes with the sheet, the others when it stands still.
  const [settled, setSettled] = useState(false);
  const [working, setWorking] = useState<"save" | "share" | null>(null);
  // Which picture was saved, and what went wrong with which.
  const [saved, setSaved] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ of: string; kind: "refused" | "failed" } | null>(null);
  const drawn = useRef<(Svg | null)[]>([]);
  const scroller = useRef<Animated.ScrollView>(null);
  const scrolled = useSharedValue(0);
  const shown = useSharedValue(0);

  const photos = usePhotos(results.people.flatMap(({ avatarPath }) => avatarPath ?? []));
  const content: PictureContent = {
    ...results,
    people: results.people.map(({ avatarPath, ...person }) => ({
      ...person,
      photo: (avatarPath !== null && photos?.get(avatarPath)) || null,
    })),
  };

  const designs = designsFor(content);
  const design = designs[index];
  const current = design + size;

  const room = Math.min(424, Math.max(230, height - insets.top - insets.bottom - AROUND));
  const panel = Math.min(window, 480);
  const width = Math.min(280, Math.round((room * PICTURE_WIDTH) / PICTURE_HEIGHT[size]));
  const step = width + GAP;

  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), times.sheet.in + 60);
    return () => clearTimeout(timer);
  }, []);

  const last = designs.length - 1;
  const onScroll = useAnimatedScrollHandler((event) => {
    const x = event.contentOffset.x;
    scrolled.set(x);
    const now = Math.max(0, Math.min(last, Math.round(x / step)));
    if (now !== shown.get()) {
      shown.set(now);
      scheduleOnRN(setIndex, now);
    }
  });

  // Another size makes the steps wider or narrower: the same design stays in the middle.
  const place = useRef(0);
  useEffect(() => {
    place.current = index;
  }, [index]);
  // A phone cannot scroll further than the old row until the new one is laid out, which is a frame
  // or two after it is known.
  const stay = () =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        scroller.current?.scrollTo({ x: place.current * step, animated: false }),
      ),
    );
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ x: place.current * step, animated: false });
  }, [step]);
  // A browser that is still gliding when the size changes ends where the old step was.
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const row = scroller.current?.getScrollableNode() as HTMLElement | undefined;
    const center = () => {
      if (!row) return;
      const x = Math.round(row.scrollLeft / step) * step;
      if (Math.abs(row.scrollLeft - x) > 1) row.scrollTo({ left: x });
    };
    row?.addEventListener("scrollend", center);
    return () => row?.removeEventListener("scrollend", center);
  }, [step]);

  async function run(what: "save" | "share") {
    const svg = drawn.current[index];
    if (!svg || working !== null) return;
    setProblem(null);
    setWorking(what);
    const answer = await (what === "save" ? savePicture : sharePicture)(svg, {
      width: PICTURE_WIDTH,
      height: PICTURE_HEIGHT[size],
      name: fileName(results, design, size),
    });
    setWorking(null);
    if (answer !== "done") setProblem({ of: current, kind: answer });
    else if (what === "save") {
      setSaved(current);
      feel.done();
    }
  }

  const waits = photos === null || (index > 0 && !settled);
  const isSaved = saved === current;
  const shares = canSharePicture();
  // Two words beside "Share" break into two lines on a small phone or in large text.
  const roomy = !shares || window / fontScale >= 340;
  return (
    <Sheet
      visible
      tall
      title="Share results"
      onClose={onClose}
      footer={
        <View className="flex-row gap-3">
          <Button
            label={isSaved ? "Saved" : roomy ? "Save image" : "Save"}
            icon={isSaved ? "check" : "image"}
            variant={shares ? "secondary" : "primary"}
            large
            grow
            loading={working === "save"}
            disabled={waits || working !== null}
            onPress={() => void run("save")}
          />
          {shares ? (
            <Button
              label="Share"
              icon="share"
              large
              grow
              loading={working === "share"}
              disabled={waits || working !== null}
              onPress={() => void run("share")}
            />
          ) : null}
        </View>
      }
    >
      <View className="-mx-5">
        <Animated.ScrollView
          ref={scroller}
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={step}
          disableIntervalMomentum
          scrollEventThrottle={16}
          onScroll={onScroll}
          onContentSizeChange={Platform.OS === "web" ? undefined : stay}
          scrollEnabled={working === null}
          style={[
            { height: room },
            Platform.OS === "web" && ({ scrollSnapType: "x mandatory" } as object),
          ]}
          contentContainerStyle={{
            alignItems: "center",
            gap: GAP,
            paddingHorizontal: (panel - width) / 2,
          }}
        >
          {designs.map((item, place) => (
            <Card
              key={item}
              content={content}
              design={item}
              size={size}
              width={width}
              place={place}
              count={designs.length}
              chosen={place === index}
              ready={place === 0 || settled}
              scrolled={scrolled}
              onPress={() => scroller.current?.scrollTo({ x: place * step, animated: !still })}
              svgRef={(svg) => {
                drawn.current[place] = svg;
              }}
            />
          ))}
        </Animated.ScrollView>
      </View>
      <View aria-hidden className="flex-row justify-center gap-2.5 pb-5 pt-4">
        {designs.map((item, place) => (
          <View
            key={item}
            className={"h-2 w-2 rounded-full " + (place === index ? "bg-primary" : "bg-line")}
          />
        ))}
      </View>
      <SegmentedControl
        options={SIZES}
        value={size}
        onChange={setSize}
        disabled={working !== null}
      />
      {problem?.of === current ? (
        <View className="pt-4">
          <Note kind="problem" text={PROBLEM[problem.kind]} />
        </View>
      ) : null}
    </Sheet>
  );
}
