import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchField } from "@/components/ui/search-field";
import { Sheet } from "@/components/ui/sheet";
import { colors } from "@/theme/colors";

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

const FIELD_FILL = "#EEF2FF";
// A subtle border (owner choice, 9 Dec 2026). Focus and error are 2 px.
const FIELD_BORDER = "#C3CDEE";
const CALLOUT_FILL = "#E3EAFB";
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
        borderColor: hasError ? colors.error : active ? colors.primary : FIELD_BORDER,
      }}
    >
      <Ionicons name={icon} size={20} color={hasError ? colors.error : colors.navy} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.9}
        className="flex-1 font-body-medium text-base"
        style={{ color: text !== null ? colors.ink : colors.muted }}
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

// Dates and time zone. One white card holds three groups separated by hairlines:
// Start, End and Time zone. Under it a tinted card shows how other people see the time. The sheet
// keeps what was set when it is closed; only "Confirm dates" hands the value to the Dates and time
// zone row.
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

  function leaveZones() {
    setView("main");
    setQuery("");
  }

  if (view === "zone") {
    return (
      <Sheet
        visible={visible}
        title="Time zone"
        onClose={leaveZones}
        header={
          <SearchField value={query} onChangeText={setQuery} placeholder="Search city or country" />
        }
      >
        <Card>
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
                      <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                    ) : null}
                  </View>
                  <View className="flex-1 py-2">
                    <Text numberOfLines={1} className="font-body-medium text-base text-ink">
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
        </Card>
      </Sheet>
    );
  }

  return (
    <Sheet
      visible={visible}
      title="Dates and time zone"
      onClose={close}
      footer={<Button label="Confirm dates" large disabled={hasError} onPress={confirm} />}
    >
      <Text className="mb-2 px-1 font-body text-sm text-gray-600">All fields are optional.</Text>
      <Card padded>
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
            text={value.startTime ? formatFieldTime(value.startTime.h, value.startTime.min) : null}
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
            text={value.endTime ? formatFieldTime(value.endTime.h, value.endTime.min) : null}
            placeholder="Time"
            active={open === "endTime"}
            hasError={hasError}
            onPress={() => toggle("endTime")}
          />
        </View>
        {hasError ? (
          <View accessibilityLiveRegion="polite" className="mt-2 flex-row items-start gap-1.5">
            <Ionicons
              name="alert-circle-outline"
              size={16}
              color={colors.error}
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
          <Ionicons name="globe-outline" size={20} color={colors.navy} />
          <Text numberOfLines={1} className="flex-1 font-body-medium text-base text-ink">
            {zoneLabel}
          </Text>
          <Text className="font-body-medium text-sm text-primary">Change</Text>
        </Pressable>
      </Card>

      {hasError ? null : preview.kind === "ready" ? (
        <View style={{ backgroundColor: CALLOUT_FILL }} className="mt-4 rounded-2xl p-4">
          <View className="flex-row items-center gap-2">
            <Ionicons name="eye-outline" size={18} color={colors.navy} />
            <Text className="font-body-medium text-sm" style={{ color: colors.navy }}>
              How others will see it
            </Text>
          </View>
          <Text className="mt-2 font-heading-extrabold text-xl" style={{ color: colors.ink }}>
            {preview.dateLine}
          </Text>
          <Text className="mt-0.5 font-body-semibold text-base" style={{ color: colors.ink }}>
            {preview.timeLine}
          </Text>
          <Text className="mt-2 font-body text-sm text-gray-600">
            {preview.original ?? "People in other time zones see this in their own local time."}
          </Text>
        </View>
      ) : (
        <View
          style={{ backgroundColor: CALLOUT_FILL }}
          className="mt-4 flex-row items-start gap-3 rounded-2xl p-4"
        >
          <Ionicons name="information-circle-outline" size={22} color={colors.navy} />
          <View className="flex-1">
            <Text className="font-body-semibold text-base" style={{ color: colors.ink }}>
              {preview.kind === "needsTime" ? "Add a start time" : "Dates aren\u2019t set"}
            </Text>
            <Text className="mt-0.5 font-body text-sm text-gray-600">
              {preview.kind === "needsTime"
                ? "Then you can see how it looks in other time zones."
                : "People will see that they\u2019re not set."}
            </Text>
          </View>
        </View>
      )}
    </Sheet>
  );
}
