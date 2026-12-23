import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";

import {
  CommunitySheet,
  DEFAULT_COMMUNITY,
  formatCommunity,
  type CommunitiesState,
  type CommunityChoice,
} from "./community-sheet";

import { CreateStepIndicator } from "./create-step-indicator";
import { dateTileOf, PillButton, type DateTile } from "./cubemeet-parts";
import {
  currentUserId,
  fetchCubemeet,
  fetchOwnedCommunities,
  saveCubemeet,
  updateCubemeet,
  type CubemeetRecord,
  type OwnedCommunitiesResult,
  type OwnedCommunity,
  type SaveInput,
} from "./cubemeets-api";
import { DEFAULT_DATES, formatDatesRow, type DatesValue, type Hm, type Ymd } from "./dates-model";
import { DatesSheet } from "./dates-sheet";
import { fetchEvents } from "./events-api";
import { EventsRoundsStep, type EventPlan } from "./events-rounds-step";
import { DiscardChangesDialog } from "./discard-changes-dialog";
import { GenerateScramblesModal } from "./generate-scrambles-modal";
import { DEFAULT_SPARES, fetchSpareCounts } from "./spares-api";
import { LeaveDraftDialog, type LeavePhase } from "./leave-draft-dialog";
import { locationDetail } from "./location-detail";
import {
  DEFAULT_LOCATION,
  LocationSheet,
  formatLocation,
  type LocationValue,
} from "./location-sheet";
import { fetchOrganizers } from "./organizers-api";
import { ReviewStep, type CreatePhase } from "./review-step";
import { fetchRounds } from "./rounds-api";

// Same values as the `primary` token and the header navy (icons need plain color strings).
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const GRAY = "#5B6478";
const ERROR = "#C62828";
// Pale red behind the error line above Save changes (the error color on it is about 4.9 to 1).
const ERROR_FILL = "#FDECEC";
// The input boxes copy the reference picture: a pale blue fill. The border is darker than the
// picture's (about 3.4 to 1 on white) so the box stays visible, as the owner's text-field rule
// asks (a visible border, non-text contrast of 3 to 1).
const FIELD_FILL = "#F5F7FF";
const FIELD_BORDER = "#C3CDEE";

const SHEET_RADIUS = 28;

// Shell placeholders: the PRD gives no limits for the name or the description, so these are NOT
// confirmed (the picture shows 100 and 500). Decide them at the build.
const NAME_MAX = 100;
const TEXT_MAX = 500;

const NOT_FOUND_TITLE = "Draft not found";
const NOT_FOUND_TEXT = "This draft may have been deleted. Go back to your Cubemeets.";
const LOAD_ERROR_TITLE = "Couldn\u2019t open the draft";
const LOAD_ERROR_TEXT = "Check your connection and try again.";
// A Cubemeet that exists but cannot be edited: a Concluded one, or one made by someone else.
const NOT_EDITABLE_TITLE = "Can\u2019t edit this Cubemeet";
const NOT_EDITABLE_TEXT =
  "Only the creator and the organizers can edit a Cubemeet that is Upcoming or Ongoing.";

// "draft": a new Cubemeet or a saved draft (the four-step create flow). "edit": a live Upcoming or
// Ongoing Cubemeet, opened by its creator (one form, Save changes).
type FormMode = "draft" | "edit";

// ---- The saved copy ----

function ymdPart(date: Ymd | null): string {
  return date ? date.y + "-" + date.m + "-" + date.d : "";
}

function hmPart(time: Hm | null): string {
  return time ? time.h + ":" + time.min : "";
}

// Everything the person can change on the form, as one text, written the way it is saved (trimmed).
// Comparing two of these tells whether the form changed since the last save. The step does not
// count, and neither does `endEdited` (it is not saved).
function snapshotOf(values: {
  name: string;
  description: string;
  location: LocationValue;
  dates: DatesValue;
  community: CommunityChoice;
  events: EventPlan[];
}): string {
  const { location, dates } = values;
  return JSON.stringify([
    values.name.trim(),
    values.description.trim(),
    location.type,
    location.venue.trim(),
    location.address.trim(),
    location.instructions.trim(),
    location.platform.trim(),
    location.link.trim(),
    ymdPart(dates.startDate),
    hmPart(dates.startTime),
    ymdPart(dates.endDate),
    hmPart(dates.endTime),
    dates.tzId,
    values.community?.id ?? null,
    values.events.map((event) => [event.code, event.rounds]),
  ]);
}

// A group: a small primary icon and a heading above a white card.
function Group({
  icon,
  title,
  compact = false,
  children,
}: {
  icon: string;
  title: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <View className="mt-6">
      <View className="mb-2 flex-row items-center gap-2">
        <Ionicons name={icon as "create-outline"} size={20} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading-extrabold text-lg text-ink">
          {title}
        </Text>
      </View>
      <View
        style={CARD_SHADOW}
        className={compact ? "rounded-2xl bg-card px-4 py-1" : "rounded-2xl bg-card p-4"}
      >
        {children}
      </View>
    </View>
  );
}

// A labelled text box in the style of the reference picture: pale fill, visible border, the
// character counter under the box, right-aligned (owner rule, session 47).
function LabelledInput({
  label,
  value,
  onChangeText,
  max,
  multiline = false,
  error,
  required = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  max: number;
  multiline?: boolean;
  error?: string | null;
  required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const counter = value.length + "/" + max;

  return (
    <View>
      <Text className="mb-1 font-body-medium text-sm text-ink">{label}</Text>
      <View
        style={{
          backgroundColor: FIELD_FILL,
          borderRadius: 10,
          borderCurve: "continuous",
          borderWidth: focused || hasError ? 2 : 1,
          borderColor: hasError ? ERROR : focused ? PRIMARY : FIELD_BORDER,
        }}
      >
        <TextInput
          accessibilityLabel={required ? label + ", required" : label}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={max}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          autoCapitalize={multiline ? "sentences" : "words"}
          returnKeyType={multiline ? "default" : "next"}
          className={
            multiline
              ? "min-h-[104px] px-3.5 py-3 font-body text-base text-ink"
              : "h-[48px] px-3.5 py-0 font-body text-base text-ink"
          }
        />
      </View>
      {error ? (
        <View className="mt-1.5 flex-row items-start gap-1.5">
          <Ionicons name="alert-circle-outline" size={16} color={ERROR} style={{ marginTop: 2 }} />
          <Text className="flex-1 font-body text-sm text-error">{error}</Text>
        </View>
      ) : null}
      <Text className="mt-1.5 text-right font-body text-sm text-gray-600">{counter}</Text>
    </View>
  );
}

// A tappable row that opens a picker and then shows the chosen value. Three levels: a small gray
// caption (the field name), the value in medium weight (gray while nothing is set), and an
// optional muted detail line. A row with a `tile` shows a calendar tile instead of the icon.
function FormRow({
  icon,
  label,
  value,
  detail,
  isSet = true,
  tile,
  disabled = false,
  onPress,
}: {
  icon: string;
  label: string;
  value: string;
  detail?: string | null;
  isSet?: boolean;
  tile?: DateTile | null;
  // A row the person may see but not change (shows a lock instead of the chevron).
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ", " + value + (detail ? ", " + detail : "")}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-3 py-2 active:opacity-80"
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-12 w-12 items-center justify-center rounded-[11px] bg-primary/10"
      >
        {tile ? (
          <>
            <Text className="font-body-medium text-xs leading-4 text-primary">{tile.month}</Text>
            <Text className="font-heading-extrabold text-xl leading-6 text-primary">
              {tile.day}
            </Text>
          </>
        ) : (
          <Ionicons name={icon as "location-outline"} size={22} color={PRIMARY} />
        )}
      </View>
      <View className="flex-1">
        <Text className="font-body text-sm text-gray-600">{label}</Text>
        <Text
          numberOfLines={1}
          className={
            isSet ? "font-body-medium text-base text-ink" : "font-body text-base text-gray-600"
          }
        >
          {value}
        </Text>
        {detail ? (
          <Text numberOfLines={1} className="font-body text-sm text-gray-600">
            {detail}
          </Text>
        ) : null}
      </View>
      <Ionicons
        name={disabled ? "lock-closed-outline" : "chevron-forward"}
        size={20}
        color={GRAY}
      />
    </Pressable>
  );
}

function Divider() {
  return <View className="ml-[60px] h-px bg-ink/10" />;
}

// The cover image row. Choosing a picture is slice 5, so for now it only shows the default image.
// The default image itself is still an open design question: this is a plain placeholder.
function CoverImageBlock() {
  return (
    <View
      accessible
      accessibilityLabel="Cover image, default image. Choosing your own comes later."
      className="mt-3 pb-3"
    >
      <Text className="font-body-medium text-base text-ink">Cover image</Text>
      <LinearGradient
        colors={["#DCE8FF", "#9CC0FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          marginTop: 8,
          height: 96,
          borderRadius: 10,
          borderCurve: "continuous",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="cube-outline" size={44} color={NAVY} />
      </LinearGradient>
      <Text className="mt-2 font-body text-sm text-gray-600">
        Default image. Choosing your own comes later.
      </Text>
    </View>
  );
}

// ---- Opening a draft ----

type LoadState =
  | { kind: "loading" }
  | { kind: "notFound" }
  | { kind: "error" }
  | { kind: "notEditable" }
  | {
      kind: "ready";
      cubemeet: CubemeetRecord;
      mode: FormMode;
      isCreator: boolean;
      events: EventPlan[];
    };

// Leaves a screen that has nothing to show: back when there is a screen to go back to, otherwise
// (for example after a link) the Cubemeets tab.
function leaveNotice() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

// What the person sees while a draft loads, or when it cannot be opened: the same header as the
// create flow, with a spinner, "Draft not found" or a load error. A draft that was deleted
// elsewhere, a draft of someone else and a Cubemeet that is no longer a draft all read as not found.
function ResumeNotice({
  kind,
  onRetry,
}: {
  kind: "loading" | "notFound" | "notEditable" | "error";
  onRetry: () => void;
}) {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  const failed = kind === "error";
  const blocked = kind === "notEditable";
  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Create Cubemeet" paleBell onBack={leaveNotice} />
      <View
        className="flex-1 items-center justify-center bg-surface px-6"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
      >
        {kind === "loading" ? (
          <ActivityIndicator size="large" color={PRIMARY} accessibilityLabel="Opening the draft" />
        ) : (
          <View className="w-full max-w-[360px] items-center">
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="h-14 w-14 items-center justify-center rounded-[13px] bg-primary/10"
            >
              <Ionicons
                name={
                  failed
                    ? "cloud-offline-outline"
                    : blocked
                      ? "lock-closed-outline"
                      : "document-text-outline"
                }
                size={28}
                color={PRIMARY}
              />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-4 text-center font-heading-extrabold text-[22px] leading-7 text-ink"
            >
              {failed ? LOAD_ERROR_TITLE : blocked ? NOT_EDITABLE_TITLE : NOT_FOUND_TITLE}
            </Text>
            <Text className="mt-2 text-center font-body text-base text-gray-600">
              {failed ? LOAD_ERROR_TEXT : blocked ? NOT_EDITABLE_TEXT : NOT_FOUND_TEXT}
            </Text>
            <View className="mt-6 w-full gap-2">
              {failed ? (
                <PillButton label="Try again" variant="primary" icon="refresh" onPress={onRetry} />
              ) : null}
              <PillButton
                label="Back"
                variant={failed ? "tonal" : "primary"}
                icon="arrow-back"
                onPress={leaveNotice}
              />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

// The route's screen: a new Cubemeet when there is no id, otherwise the draft with that id.
export function CreateCubemeetScreen({ draftId = null }: { draftId?: string | null }) {
  if (draftId === null) return <CreateCubemeetForm initial={null} mode="draft" />;
  return <ResumeLoader draftId={draftId} />;
}

function ResumeLoader({ draftId }: { draftId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchCubemeet(draftId),
      currentUserId(),
      fetchOrganizers(draftId),
      fetchEvents(draftId),
      fetchRounds(draftId),
      fetchSpareCounts(draftId),
    ]).then(([result, viewerId, people, events, rounds, spares]) => {
      if (!active) return;
      if (!result.ok) {
        setState(result.notFound ? { kind: "notFound" } : { kind: "error" });
        return;
      }
      const cubemeet = result.cubemeet;
      if (cubemeet.status === "draft") {
        // Without the saved events a save would remove them, so this is a load error.
        if (!events.ok || !rounds.ok || !spares.ok) {
          setState({ kind: "error" });
          return;
        }
        const plan = events.items.map((event) => ({
          code: event.code,
          name: event.name,
          sortOrder: event.sortOrder,
          rounds: rounds.items
            .filter((round) => round.eventCode === event.code)
            .map((round) => ({
              format: round.format,
              rule: round.rule,
              spares: spares.byRound.get(round.id) ?? DEFAULT_SPARES,
            })),
        }));
        setState({ kind: "ready", cubemeet, mode: "draft", isCreator: true, events: plan });
        return;
      }
      // A live Cubemeet opens in edit mode for its creator and its organizers while it is
      // Upcoming or Ongoing; everyone else, and a Concluded one, gets the "Can't edit" notice.
      // The creator also has an organizer row, so the organizer list alone would do; the extra
      // creator check keeps the creator working when that list could not be read.
      const isCreator = viewerId !== null && viewerId === cubemeet.creatorId;
      const isOrganizer =
        isCreator ||
        (viewerId !== null && people.ok && people.items.some((person) => person.id === viewerId));
      const editable = cubemeet.status !== "concluded" && isOrganizer;
      setState(
        editable
          ? { kind: "ready", cubemeet, mode: "edit", isCreator, events: [] }
          : { kind: "notEditable" },
      );
    });
    return () => {
      active = false;
    };
  }, [draftId, attempt]);

  function retry() {
    setState({ kind: "loading" });
    setAttempt((value) => value + 1);
  }

  if (state.kind === "ready") {
    return (
      <CreateCubemeetForm
        initial={state.cubemeet}
        mode={state.mode}
        isCreator={state.isCreator}
        initialEvents={state.events}
      />
    );
  }
  return <ResumeNotice kind={state.kind} onRetry={retry} />;
}

// The creation flow of Phase 5: ONE route with a step state, 0 to 2. Step 0 is Basic Details
// (screen 02), step 1 is Events and rounds, step 2 is Review (screen 05). The header back circle and the Android Back button go one step
// back; on step 0 they leave the screen. The step indicator is not tappable. On step 0: three
// groups, Details (name, description), Where and when, Extras (community, cover image), then one
// primary Next. Name is the only required field. The Location, Dates and Community rows open
// bottom sheets (screens 03, 04, 04b). With `initial` the form opens a saved draft at its saved
// step and saves it again under the same id. In edit mode (a live Upcoming or Ongoing Cubemeet,
// its creator only) the form is step 0 alone: no step indicator and no Review; one Save changes
// button calls update_cubemeet and goes back to the Cubemeet page, and leaving with unsaved
// changes asks "Discard changes?".
function CreateCubemeetForm({
  initial,
  mode,
  isCreator = true,
  initialEvents = [],
}: {
  initial: CubemeetRecord | null;
  mode: FormMode;
  // False for an organizer who is not the creator: the community cannot be changed then.
  isCreator?: boolean;
  initialEvents?: EventPlan[];
}) {
  const editing = mode === "edit";
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [step, setStep] = useState(() =>
    initial && !editing ? Math.min(Math.max(Math.trunc(initial.draftStep), 0), 2) : 0,
  );
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationValue>(initial?.location ?? DEFAULT_LOCATION);
  const [locationOpen, setLocationOpen] = useState(false);
  const [dates, setDates] = useState<DatesValue>(initial?.dates ?? DEFAULT_DATES);
  const [datesOpen, setDatesOpen] = useState(false);
  const [community, setCommunity] = useState<CommunityChoice>(
    initial?.community ?? DEFAULT_COMMUNITY,
  );
  const [communityOpen, setCommunityOpen] = useState(false);
  const [owned, setOwned] = useState<OwnedCommunity[]>([]);
  const [ownedState, setOwnedState] = useState<CommunitiesState>("loading");
  const [draftId, setDraftId] = useState<string | null>(initial?.id ?? null);
  const [events, setEvents] = useState<EventPlan[]>(initialEvents);
  const [createPhase, setCreatePhase] = useState<CreatePhase>("ready");
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingChanges, setSavingChanges] = useState(false);
  // Set after Create Cubemeet while the scrambles are being generated.
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);
  // The form as last saved (or as loaded, or the defaults for a new Cubemeet).
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    snapshotOf({
      name: initial?.name ?? "",
      description: initial?.description ?? "",
      location: initial?.location ?? DEFAULT_LOCATION,
      dates: initial?.dates ?? DEFAULT_DATES,
      community: initial?.community ?? DEFAULT_COMMUNITY,
      events: initialEvents,
    }),
  );

  // The communities the person owns, for the Community sheet. State is set inside the promise
  // callback (a lint rule), so the effect and the retry button each carry their own copy.
  function applyOwned(result: OwnedCommunitiesResult) {
    if (result.ok) {
      setOwned(result.items);
      setOwnedState("ready");
    } else {
      setOwnedState("error");
    }
  }

  useEffect(() => {
    let active = true;
    void fetchOwnedCommunities().then((result) => {
      if (!active) return;
      if (result.ok) {
        setOwned(result.items);
        setOwnedState("ready");
      } else {
        setOwnedState("error");
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const datesRow = formatDatesRow(dates);
  const locationText = formatLocation(location);
  const communityRow = formatCommunity(community);

  // Leaving asks first only when the form differs from the saved copy. A new Cubemeet is compared
  // with the defaults, so untouched defaults do not count; a resumed draft that was not changed
  // leaves without asking.
  const currentSnapshot = snapshotOf({ name, description, location, dates, community, events });
  const hasUnsaved = currentSnapshot !== savedSnapshot;
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [draftPhase, setDraftPhase] = useState<LeavePhase>("ready");
  function openLeave() {
    setDraftPhase("ready");
    setLeaveOpen(true);
  }

  // Everything the form holds, in the shape the database function takes. The step is saved with
  // a draft so it can resume where it was left.
  function currentInput(publish: boolean): SaveInput {
    return {
      id: draftId,
      publish,
      step,
      name,
      description,
      location,
      dates,
      communityId: community?.id ?? null,
      events,
    };
  }

  // Saves the draft (the Review button and the leave dialog), then leaves for the Cubemeets tab.
  // The draft keeps its id, so a second save in the same visit updates the same row.
  async function saveDraft() {
    const savedCopy = currentSnapshot;
    setDraftPhase("saving");
    setActionError(null);
    const result = await saveCubemeet(currentInput(false));
    if (!result.ok) {
      setDraftPhase("error");
      setActionError(result.message);
      return;
    }
    setDraftId(result.id);
    setSavedSnapshot(savedCopy);
    setLeaveOpen(false);
    router.replace("/");
  }

  // Publishes the Cubemeet as Upcoming and opens the Created screen for it.
  async function createCubemeet() {
    setCreatePhase("creating");
    setActionError(null);
    const result = await saveCubemeet(currentInput(true));
    if (!result.ok) {
      setCreatePhase("error");
      setActionError(result.message);
      return;
    }
    if (Platform.OS !== "web" && events.length > 0) {
      setGeneratingFor(result.id);
      return;
    }
    openCreated(result.id);
  }

  function openCreated(id: string) {
    router.replace({ pathname: "/cubemeet-created", params: { id } });
  }

  // Edit mode: saves the changes to the live Cubemeet and goes back to its page (which loads
  // again). Nothing changed: it just goes back, without calling the database.
  async function saveChanges() {
    if (!initial || savingChanges) return;
    if (name.trim() === "") {
      setNameError("Enter a name to continue.");
      return;
    }
    if (!hasUnsaved) {
      leaveEdit(initial.id);
      return;
    }
    setSavingChanges(true);
    setActionError(null);
    const result = await updateCubemeet({
      id: initial.id,
      name,
      description,
      location,
      dates,
      communityId: community?.id ?? null,
    });
    if (!result.ok) {
      setSavingChanges(false);
      setActionError(result.message);
      return;
    }
    leaveEdit(initial.id);
  }

  // Back to the Cubemeet page; when there is no screen to go back to, open the page itself.
  function leaveEdit(cubemeetId: string) {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/cubemeet", params: { id: cubemeetId } });
  }

  function goTo(next: number) {
    setStep(next);
    setDraftPhase("ready");
    setCreatePhase("ready");
    setActionError(null);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function goBack() {
    if (savingChanges) return;
    if (step === 0) {
      if (hasUnsaved) {
        openLeave();
        return;
      }
      router.back();
      return;
    }
    goTo(step - 1);
  }

  // The header is blue behind the status bar, so its icons turn white while this screen is
  // focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  // The Android Back button goes one step back instead of leaving the flow.
  useFocusEffect(
    useCallback(() => {
      if (step === 0 && !hasUnsaved) return undefined;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        if (savingChanges) return true;
        if (step === 0) {
          setDraftPhase("ready");
          setLeaveOpen(true);
          return true;
        }
        setStep(step - 1);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
        return true;
      });
      return () => subscription.remove();
    }, [step, hasUnsaved, savingChanges]),
  );

  function onNext() {
    if (step === 0 && name.trim() === "") {
      setNameError("Enter a name to continue.");
      return;
    }
    goTo(step + 1);
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader
        title={editing ? "Edit Cubemeet" : step === 2 ? "Review" : "Create Cubemeet"}
        paleBell
        onBack={goBack}
      />

      <ScrollView
        ref={scrollRef}
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: SHEET_RADIUS,
          borderTopRightRadius: SHEET_RADIUS,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {editing ? null : (
          <View className="w-full max-w-[420px] self-center px-4 pt-5">
            <CreateStepIndicator current={step} />
          </View>
        )}

        {step === 0 ? (
          <View className="w-full max-w-[420px] self-center px-4 pb-2">
            <Group icon="create" title="Details">
              <View className="gap-2">
                <LabelledInput
                  label="Cubemeet name"
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    setNameError(null);
                  }}
                  max={NAME_MAX}
                  error={nameError}
                  required
                />
                <LabelledInput
                  label="Description (optional)"
                  value={description}
                  onChangeText={setDescription}
                  max={TEXT_MAX}
                  multiline
                />
              </View>
            </Group>

            <Group icon="location" title="Where and when" compact>
              <FormRow
                icon="location-outline"
                label="Location"
                value={locationText}
                detail={locationDetail(location)}
                isSet={locationText !== "Not specified"}
                onPress={() => setLocationOpen(true)}
              />
              <Divider />
              <FormRow
                icon="calendar-outline"
                label="Dates and time zone"
                value={datesRow.title}
                detail={datesRow.detail}
                isSet={datesRow.detail !== null}
                tile={dateTileOf(dates)}
                onPress={() => setDatesOpen(true)}
              />
            </Group>

            <Group icon="sparkles" title="Extras" compact>
              <FormRow
                icon="people-outline"
                label="Community"
                value={communityRow.value}
                detail={isCreator ? communityRow.detail : "Only the creator can change this"}
                disabled={!isCreator}
                onPress={() => setCommunityOpen(true)}
              />
              <Divider />
              <CoverImageBlock />
            </Group>
          </View>
        ) : null}

        {step === 1 ? <EventsRoundsStep events={events} onChange={setEvents} /> : null}

        {step === 2 ? (
          <ReviewStep
            name={name}
            description={description}
            location={location}
            dates={dates}
            community={community}
            onEdit={() => goTo(0)}
            events={events}
            onEditEvents={() => goTo(1)}
            onBack={() => goTo(1)}
            onSaveDraft={() => void saveDraft()}
            onCreateCubemeet={() => void createCubemeet()}
            createPhase={createPhase}
            errorMessage={actionError}
            draftPhase={draftPhase}
          />
        ) : null}
      </ScrollView>

      {step < 2 ? (
        <View
          className="bg-surface px-4 pt-3"
          style={{
            paddingBottom: Math.max(insets.bottom, 12) + 4,
          }}
        >
          <View className="w-full max-w-[420px] self-center">
            {editing ? (
              <>
                {actionError ? (
                  <View
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    className="mb-2 flex-row items-center gap-2 px-3 py-2.5"
                    style={{
                      backgroundColor: ERROR_FILL,
                      borderRadius: 10,
                      borderCurve: "continuous",
                    }}
                  >
                    <Ionicons name="alert-circle" size={20} color={ERROR} />
                    <Text className="flex-1 font-body text-sm" style={{ color: ERROR }}>
                      {actionError}
                    </Text>
                  </View>
                ) : null}
                <PillButton
                  label="Save changes"
                  variant="primary"
                  icon="checkmark"
                  onPress={() => void saveChanges()}
                  loading={savingChanges}
                />
              </>
            ) : step === 0 ? (
              <PillButton label="Next" variant="primary" icon="arrow-forward" onPress={onNext} />
            ) : (
              <View className="flex-row gap-2">
                <PillButton label="Back" variant="tonal" icon="arrow-back" onPress={goBack} grow />
                <PillButton
                  label="Continue"
                  variant="primary"
                  icon="arrow-forward"
                  onPress={onNext}
                  grow
                />
              </View>
            )}
          </View>
        </View>
      ) : null}

      {generatingFor ? (
        <GenerateScramblesModal
          cubemeetId={generatingFor}
          events={events}
          onFinished={() => openCreated(generatingFor)}
        />
      ) : null}

      <DiscardChangesDialog
        visible={leaveOpen && editing}
        onKeepEditing={() => setLeaveOpen(false)}
        onDiscard={() => {
          setLeaveOpen(false);
          router.back();
        }}
      />

      <LeaveDraftDialog
        visible={leaveOpen && !editing}
        name={name}
        phase={draftPhase}
        onSave={() => void saveDraft()}
        onKeepEditing={() => setLeaveOpen(false)}
        onLeave={() => {
          setLeaveOpen(false);
          router.back();
        }}
      />

      <LocationSheet
        visible={locationOpen}
        initial={location}
        onClose={() => setLocationOpen(false)}
        onConfirm={(value) => {
          setLocation(value);
          setLocationOpen(false);
        }}
      />

      <DatesSheet
        visible={datesOpen}
        initial={dates}
        onClose={() => setDatesOpen(false)}
        onConfirm={(value) => {
          setDates(value);
          setDatesOpen(false);
        }}
      />

      <CommunitySheet
        visible={communityOpen}
        initial={community}
        communities={owned}
        state={ownedState}
        onRetry={() => {
          setOwnedState("loading");
          void fetchOwnedCommunities().then(applyOwned);
        }}
        onClose={() => setCommunityOpen(false)}
        onConfirm={(choice) => {
          setCommunity(choice);
          setCommunityOpen(false);
        }}
      />
    </View>
  );
}
