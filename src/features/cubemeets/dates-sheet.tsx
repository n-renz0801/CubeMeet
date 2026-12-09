import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ComponentProps } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import {
  buildPreview,
  endBeforeStart,
  followStart,
  formatDateShort,
  fromLocalDate,
  toLocalDate,
  type DatesValue,
  type Ymd,
} from "./dates-model";
import { PickerPanel } from "./picker-panel";
import {
  ZONES,
  deviceZoneId,
  formatFieldTime,
  offsetLabel,
  offsetMinutes,
  zoneInfo,
} from "./time-zones";

// Plain color strings (icons and styles need them). Same family as the Location sheet.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const INK = "#151A24";
const INK_BLUE = "#0B1F66";
const GRAY = "#5B6478";
const ERROR = "#C62828";
const FIELD_FILL = "#EEF2FF";
// Same subtle border as the Location sheet (owner choice, 9 Dec 2026). Focus and error are 2 px.
const FIELD_BORDER = "#C3CDEE";
const CALLOUT_FILL = "#E3EAFB";
const CARD_SHADOW = {
  boxShadow: "0px 6px 16px rgba(11, 31, 102, 0.08)",
  borderCurve: "continuous",
} as const;
const SHEET_RADIUS = 28;
// The time field only needs room for "10:25"; everything else goes to the date.
const TIME_FIELD_WIDTH = 116;

type IoniconName = ComponentProps<typeof Ionicons>["name"];
type PickerKey = "startDate" | "startTime" | "endDate" | "endTime";

// A tappable field that opens the picker: icon and the value (or a gray prompt). No chevron: the
// icon and the box already say "tap me", and the saved width goes to the text. `wide` fields (the
// date) take the free width, the others (the time) a fixed width.
function PickerField({
  icon,
  label,
  text,
  placeholder,
  active,
  hasError = false,
  wide = false,
  onPress,
}: {
  icon: IoniconName;
  label: string;
  text: string | null;
  placeholder: string;
  active: boolean;
  hasError?: boolean;
  wide?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ", " + (text ?? "not set")}
      accessibilityState={{ expanded: active }}
      onPress={onPress}
      style={{
        ...(wide ? { flex: 1 } : { width: TIME_FIELD_WIDTH }),
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        backgroundColor: FIELD_FILL,
        borderRadius: 10,
        borderCurve: "continuous",
        borderWidth: active || hasError ? 2 : 1,
        borderColor: hasError ? ERROR : active ? PRIMARY : FIELD_BORDER,
      }}
    >
      <Ionicons name={icon} size={20} color={hasError ? ERROR : NAVY} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.9}
        className="flex-1 font-body-medium text-base"
        style={{ color: text !== null ? INK : GRAY }}
      >
        {text ?? placeholder}
      </Text>
    </Pressable>
  );
}

// A group heading ("Start", "End", "Time zone") with an optional Clear action at the right.
function GroupHeading({
  title,
  canClear = false,
  onClear,
}: {
  title: string;
  canClear?: boolean;
  onClear?: () => void;
}) {
  return (
    <View className="mb-2 min-h-[28px] flex-row items-center justify-between">
      <Text accessibilityRole="header" className="font-body-semibold text-base text-ink">
        {title}
      </Text>
      {canClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Clear " + title.toLowerCase()}
          onPress={onClear}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="min-h-[44px] justify-center px-1"
        >
          <Text className="font-body-medium text-sm text-primary">Clear</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// A hairline between the groups inside the one white card.
function GroupDivider() {
  return <View className="my-4 h-px bg-ink/10" />;
}

// Screen 04 of Phase 5: Dates and time zone, as a modal bottom sheet over Create Cubemeet (owner
// decisions, 9 Dec 2026, session 46). One white card holds three groups separated by hairlines:
// Start, End and Time zone. Under it a tinted card shows how other people see the time. The sheet
// keeps what was set when it is closed; only "Confirm dates" hands the value to the Dates and time
// zone row. Shell: local state only, NO database.
export function DatesSheet({
  visible,
  initial,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  initial: DatesValue;
  onClose: () => void;
  onConfirm: (value: DatesValue) => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [value, setValue] = useState<DatesValue>(initial);
  const [open, setOpen] = useState<PickerKey | null>(null);
  const [view, setView] = useState<"main" | "zone">("main");
  const [query, setQuery] = useState("");
  // Fixed once, so rendering stays pure.
  const [nowMs] = useState(() => Date.now());

  const hasError = endBeforeStart(value);
  const preview = buildPreview(value);
  const zone = zoneInfo(value.tzId);
  const refMs = value.startDate
    ? Date.UTC(value.startDate.y, value.startDate.m - 1, value.startDate.d, 12)
    : nowMs;
  const zoneLabel = zone.city + ", " + offsetLabel(offsetMinutes(refMs, value.tzId));

  function update(patch: Partial<DatesValue>, startChanged = false) {
    setValue((previous) => {
      const next = { ...previous, ...patch };
      return startChanged ? followStart(next) : next;
    });
  }

  function pickerValue(key: PickerKey): Date {
    const today = new Date(nowMs);
    const todayYmd: Ymd = { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() };
    if (key === "startDate" || key === "startTime") {
      return toLocalDate(value.startDate ?? todayYmd, value.startTime ?? { h: 9, min: 0 });
    }
    return toLocalDate(
      value.endDate ?? value.startDate ?? todayYmd,
      value.endTime ?? { h: 11, min: 0 },
    );
  }

  function pick(key: PickerKey, picked: Date) {
    const { date, time } = fromLocalDate(picked);
    if (key === "startDate") update({ startDate: date }, true);
    else if (key === "startTime") update({ startTime: time }, true);
    else if (key === "endDate") update({ endDate: date, endEdited: true });
    else update({ endTime: time, endEdited: true });
  }

  function toggle(key: PickerKey) {
    setOpen((current) => (current === key ? null : key));
  }

  // The picker for a group sits right under that group's fields. On Android it is a native dialog,
  // so nothing is drawn in the layout.
  function renderPanel(first: PickerKey, second: PickerKey) {
    if (open === null || (open !== first && open !== second)) return null;
    return (
      <PickerPanel
        key={open}
        mode={open === "startDate" || open === "endDate" ? "date" : "time"}
        value={pickerValue(open)}
        onPick={(picked) => pick(open, picked)}
        onClose={() => setOpen(null)}
      />
    );
  }

  function close() {
    setOpen(null);
    setView("main");
    setQuery("");
    onClose();
  }

  function confirm() {
    if (hasError) return;
    setOpen(null);
    onConfirm(value);
  }

  function chooseZone(id: string) {
    update({ tzId: id });
    setView("main");
    setQuery("");
  }

  const device = deviceZoneId();
  const needle = query.trim().toLowerCase();
  const everyZone = [zoneInfo(device), ...ZONES.filter((item) => item.id !== device)];
  const matches =
    needle === ""
      ? everyZone
      : everyZone
          .filter((item) => (item.city + " " + item.country).toLowerCase().includes(needle))
          .sort(
            (a, b) =>
              Number(b.city.toLowerCase().startsWith(needle)) -
              Number(a.city.toLowerCase().startsWith(needle)),
          );

  const dateText = (date: Ymd | null) => (date ? formatDateShort(date) : null);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => {
        if (view === "zone") setView("main");
        else close();
      }}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(11, 31, 102, 0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close dates and time zone"
          style={StyleSheet.absoluteFill}
          onPress={close}
        />
        <KeyboardAvoidingView
          behavior="padding"
          pointerEvents="box-none"
          style={{ flex: 1, justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: CREATE_PAGE_BG,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />

            {view === "zone" ? (
              <View>
                <View className="flex-row items-center gap-3 px-4 pb-3">
                  <View
                    style={{
                      flex: 1,
                      minHeight: 48,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      paddingLeft: 12,
                      backgroundColor: FIELD_FILL,
                      borderRadius: 10,
                      borderCurve: "continuous",
                      borderWidth: 1,
                      borderColor: FIELD_BORDER,
                    }}
                  >
                    <Ionicons name="search" size={20} color={NAVY} />
                    <TextInput
                      accessibilityLabel="Search city or country"
                      value={query}
                      onChangeText={setQuery}
                      autoFocus
                      autoCorrect={false}
                      placeholder="Search city or country"
                      placeholderTextColor={GRAY}
                      className="h-12 flex-1 py-0 font-body text-base text-ink"
                    />
                    {query !== "" ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Clear search"
                        onPress={() => setQuery("")}
                        className="h-11 w-11 items-center justify-center"
                      >
                        <Ionicons name="close-circle" size={20} color={GRAY} />
                      </Pressable>
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancel"
                    onPress={() => {
                      setView("main");
                      setQuery("");
                    }}
                    className="min-h-[44px] justify-center"
                  >
                    <Text className="font-body-medium text-base text-primary">Cancel</Text>
                  </Pressable>
                </View>
                <ScrollView
                  style={{ maxHeight: height * 0.5 }}
                  contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                >
                  <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
                    {matches.length === 0 ? (
                      <Text className="px-4 py-6 text-center font-body text-sm text-gray-600">
                        No time zone matches that.
                      </Text>
                    ) : (
                      matches.map((item, index) => {
                        const selected = item.id === value.tzId;
                        const detail =
                          item.id === device
                            ? item.country !== ""
                              ? "Your device, " + item.country
                              : "Your device"
                            : item.country;
                        return (
                          <Pressable
                            key={item.id}
                            accessibilityRole="button"
                            accessibilityLabel={
                              item.city +
                              ", " +
                              offsetLabel(offsetMinutes(refMs, item.id)) +
                              (selected ? ", selected" : "")
                            }
                            accessibilityState={{ selected }}
                            onPress={() => chooseZone(item.id)}
                            style={{
                              minHeight: 56,
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 12,
                              paddingHorizontal: 16,
                              backgroundColor: selected ? CALLOUT_FILL : undefined,
                              borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
                              borderTopColor: "rgba(21, 26, 36, 0.12)",
                            }}
                          >
                            <View className="h-6 w-6 items-center justify-center">
                              {selected ? (
                                <Ionicons name="checkmark-circle" size={24} color={PRIMARY} />
                              ) : null}
                            </View>
                            <View className="flex-1 py-2">
                              <Text
                                numberOfLines={1}
                                className="font-body-medium text-base text-ink"
                              >
                                {item.city}
                              </Text>
                              {detail !== "" ? (
                                <Text numberOfLines={1} className="font-body text-sm text-gray-600">
                                  {detail}
                                </Text>
                              ) : null}
                            </View>
                            <Text className="font-body text-sm text-gray-600">
                              {offsetLabel(offsetMinutes(refMs, item.id))}
                            </Text>
                          </Pressable>
                        );
                      })
                    )}
                  </View>
                </ScrollView>
              </View>
            ) : (
              <View>
                <View className="flex-row items-center justify-between px-4 pb-1">
                  <Text
                    accessibilityRole="header"
                    className="flex-1 font-heading-extrabold text-[22px] text-ink"
                  >
                    Dates and time zone
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={close}
                    className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
                  >
                    <Ionicons name="close" size={22} color={NAVY} />
                  </Pressable>
                </View>
                <Text className="mx-5 mb-2 font-body text-sm text-gray-600">
                  All fields are optional.
                </Text>

                <ScrollView
                  style={{ maxHeight: height * 0.66 }}
                  contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4 }}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={CARD_SHADOW} className="rounded-2xl bg-card p-4">
                    <GroupHeading
                      title="Start"
                      canClear={value.startDate !== null || value.startTime !== null}
                      onClear={() => {
                        setOpen(null);
                        update({ startDate: null, startTime: null });
                      }}
                    />
                    <View className="flex-row gap-2">
                      <PickerField
                        icon="calendar-outline"
                        label="Start date"
                        text={dateText(value.startDate)}
                        placeholder="Select date"
                        active={open === "startDate"}
                        wide
                        onPress={() => toggle("startDate")}
                      />
                      <PickerField
                        icon="time-outline"
                        label="Start time"
                        text={
                          value.startTime
                            ? formatFieldTime(value.startTime.h, value.startTime.min)
                            : null
                        }
                        placeholder="Time"
                        active={open === "startTime"}
                        onPress={() => toggle("startTime")}
                      />
                    </View>
                    {renderPanel("startDate", "startTime")}

                    <GroupDivider />

                    <GroupHeading
                      title="End"
                      canClear={value.endDate !== null || value.endTime !== null}
                      onClear={() => {
                        setOpen(null);
                        update({ endDate: null, endTime: null, endEdited: false });
                      }}
                    />
                    <View className="flex-row gap-2">
                      <PickerField
                        icon="calendar-outline"
                        label="End date"
                        text={dateText(value.endDate)}
                        placeholder="Select date"
                        active={open === "endDate"}
                        hasError={hasError}
                        wide
                        onPress={() => toggle("endDate")}
                      />
                      <PickerField
                        icon="time-outline"
                        label="End time"
                        text={
                          value.endTime ? formatFieldTime(value.endTime.h, value.endTime.min) : null
                        }
                        placeholder="Time"
                        active={open === "endTime"}
                        hasError={hasError}
                        onPress={() => toggle("endTime")}
                      />
                    </View>
                    {hasError ? (
                      <View
                        accessibilityLiveRegion="polite"
                        className="mt-2 flex-row items-start gap-1.5"
                      >
                        <Ionicons
                          name="alert-circle-outline"
                          size={16}
                          color={ERROR}
                          style={{ marginTop: 2 }}
                        />
                        <Text className="flex-1 font-body text-sm text-error">
                          End must be after the start.
                        </Text>
                      </View>
                    ) : null}
                    {renderPanel("endDate", "endTime")}

                    <GroupDivider />

                    <GroupHeading title="Time zone" />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={"Time zone, " + zoneLabel + ". Change"}
                      onPress={() => {
                        setOpen(null);
                        setView("zone");
                      }}
                      style={{
                        minHeight: 52,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        paddingHorizontal: 12,
                        backgroundColor: FIELD_FILL,
                        borderRadius: 10,
                        borderCurve: "continuous",
                        borderWidth: 1,
                        borderColor: FIELD_BORDER,
                      }}
                    >
                      <Ionicons name="globe-outline" size={20} color={NAVY} />
                      <Text
                        numberOfLines={1}
                        className="flex-1 font-body-medium text-base text-ink"
                      >
                        {zoneLabel}
                      </Text>
                      <Text className="font-body-medium text-sm text-primary">Change</Text>
                    </Pressable>
                  </View>

                  {hasError ? null : preview.kind === "ready" ? (
                    <View
                      style={{ backgroundColor: CALLOUT_FILL }}
                      className="mt-4 rounded-2xl p-4"
                    >
                      <View className="flex-row items-center gap-2">
                        <Ionicons name="eye-outline" size={18} color={NAVY} />
                        <Text className="font-body-medium text-sm" style={{ color: NAVY }}>
                          How others will see it
                        </Text>
                      </View>
                      <Text
                        className="mt-2 font-heading-extrabold text-xl"
                        style={{ color: INK_BLUE }}
                      >
                        {preview.dateLine}
                      </Text>
                      <Text
                        className="mt-0.5 font-body-semibold text-base"
                        style={{ color: INK_BLUE }}
                      >
                        {preview.timeLine}
                      </Text>
                      <Text className="mt-2 font-body text-sm text-gray-600">
                        {preview.original ??
                          "People in other time zones see this in their own local time."}
                      </Text>
                    </View>
                  ) : (
                    <View
                      style={{ backgroundColor: CALLOUT_FILL }}
                      className="mt-4 flex-row items-start gap-3 rounded-2xl p-4"
                    >
                      <Ionicons name="information-circle-outline" size={22} color={NAVY} />
                      <View className="flex-1">
                        <Text className="font-body-semibold text-base" style={{ color: INK_BLUE }}>
                          {preview.kind === "needsTime"
                            ? "Add a start time"
                            : "Dates aren\u2019t set"}
                        </Text>
                        <Text className="mt-0.5 font-body text-sm text-gray-600">
                          {preview.kind === "needsTime"
                            ? "Then you can see how it looks in other time zones."
                            : "People will see that they\u2019re not set."}
                        </Text>
                      </View>
                    </View>
                  )}
                </ScrollView>

                <View className="px-4 pt-4">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Confirm dates"
                    accessibilityState={{ disabled: hasError }}
                    onPress={confirm}
                    style={{ borderRadius: 999, overflow: "hidden" }}
                    className="active:opacity-90"
                  >
                    {hasError ? (
                      <View
                        style={{
                          minHeight: 52,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: "#C9D3F0",
                        }}
                      >
                        <Text className="font-body-medium text-base" style={{ color: "#3B4A78" }}>
                          Confirm dates
                        </Text>
                      </View>
                    ) : (
                      <LinearGradient
                        colors={[NAVY, "#2F5FE0"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{ minHeight: 52, alignItems: "center", justifyContent: "center" }}
                      >
                        <Text className="font-body-medium text-base" style={{ color: "#FFFFFF" }}>
                          Confirm dates
                        </Text>
                      </LinearGradient>
                    )}
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
