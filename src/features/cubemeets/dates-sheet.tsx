import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { ListRow } from "@/components/ui/list-row";
import { RoundMark } from "@/components/ui/round-button";
import { SearchField } from "@/components/ui/search-field";
import { Sheet } from "@/components/ui/sheet";
import { NoMatches } from "@/components/ui/state-block";
import { colors } from "@/theme/colors";

import {
  endBeforeStart,
  followStart,
  fromLocalDate,
  toLocalDate,
  type DatesValue,
  type Ymd,
} from "./dates-model";
import { PickerPanel } from "./picker-panel";
import { deviceZoneId, offsetLabel, offsetMinutes, zoneInfo, ZONES } from "./time-zones";
import { clock, dayText } from "./when-text";

type PickerKey = "startDate" | "startTime" | "endDate" | "endTime";

// A label over a box that opens the picker.
function PickerField({
  label,
  spoken,
  text,
  active,
  wrong = false,
  onPress,
  onClear,
}: {
  label: string;
  // The label alone ("At") does not say what it belongs to.
  spoken: string;
  text: string | null;
  active: boolean;
  wrong?: boolean;
  onPress: () => void;
  // Empties the date and time of the line. Stands at its right end.
  onClear?: () => void;
}) {
  const edge = active
    ? { borderWidth: 2, borderColor: colors.primary, paddingHorizontal: 14 }
    : {
        borderWidth: 1.5,
        borderColor: wrong ? colors.error : colors.off,
        paddingHorizontal: 14.5,
      };
  return (
    <View className="flex-1 gap-2">
      <View className="flex-row justify-between">
        <Text className="type-label-control text-ink">{label}</Text>
        {onClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Clear " + spoken.split(" ")[0].toLowerCase()}
            onPress={onClear}
            hitSlop={{ top: 16, bottom: 8, left: 16, right: 16 }}
            className="active:opacity-70"
          >
            <Text textBreakStrategy="simple" className="type-label-control px-px text-primary">
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken + ", " + (text ?? "none")}
        accessibilityState={{ expanded: active }}
        onPress={onPress}
        style={edge}
        className="min-h-[56px] flex-row items-center gap-2 rounded-tile bg-card active:bg-tint"
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          maxFontSizeMultiplier={1.3}
          className={"type-body-name flex-1 " + (text === null ? "text-faint" : "text-ink")}
        >
          {text ?? "None"}
        </Text>
        <Icon name="down" size={20} color={colors.primary} />
      </Pressable>
    </View>
  );
}

// The time zone, in the same sheet.
function ZoneList({
  visible,
  chosen,
  atMs,
  onChoose,
  onClose,
}: {
  visible: boolean;
  chosen: string;
  // The moment the offsets are read for: they change with the season.
  atMs: number;
  onChoose: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const device = deviceZoneId();
  const needle = query.trim().toLowerCase();
  const starts = (city: string) => Number(city.toLowerCase().startsWith(needle));
  const matches = [zoneInfo(device), ...ZONES.filter((item) => item.id !== device)]
    .filter((item) => (item.city + " " + item.country).toLowerCase().includes(needle))
    .sort((a, b) => (needle === "" ? 0 : starts(b.city) - starts(a.city)));

  return (
    <Sheet
      visible={visible}
      title="Time zone"
      onClose={onClose}
      header={<SearchField value={query} onChangeText={setQuery} placeholder="City or country" />}
    >
      {matches.length === 0 ? <NoMatches /> : null}
      {matches.map((item, index) => (
        <ListRow
          key={item.id}
          title={item.city}
          detail={
            [item.id === device ? "This phone" : "", item.country].filter(Boolean).join(", ") ||
            undefined
          }
          value={offsetLabel(offsetMinutes(atMs, item.id))}
          arrow={false}
          right={item.id === chosen ? <RoundMark label="Chosen" /> : undefined}
          onPress={() => onChoose(item.id)}
          last={index === matches.length - 1}
        />
      ))}
    </Sheet>
  );
}

// When a Cubemeet starts and ends, every part optional. The end follows the start until it is changed
// by hand. The sheet keeps what was set when it is closed; only the check hands the value back.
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
  const [choosingZone, setChoosingZone] = useState(false);
  // Fixed once, so rendering stays pure.
  const [nowMs] = useState(() => Date.now());

  const { startDate, startTime, endDate, endTime, tzId } = value;
  const wrong = endBeforeStart(value);

  function update(patch: Partial<DatesValue>, startChanged = false) {
    setValue((previous) => {
      const next = { ...previous, ...patch };
      return startChanged ? followStart(next) : next;
    });
  }

  function pickerValue(key: PickerKey): Date {
    const today = fromLocalDate(new Date(nowMs)).date;
    if (key === "startDate" || key === "startTime") {
      return toLocalDate(startDate ?? today, startTime ?? { h: 9, min: 0 });
    }
    return toLocalDate(endDate ?? startDate ?? today, endTime ?? { h: 11, min: 0 });
  }

  function pick(key: PickerKey, picked: Date) {
    const { date, time } = fromLocalDate(picked);
    if (key === "startDate") update({ startDate: date }, true);
    else if (key === "startTime") update({ startTime: time }, true);
    else if (key === "endDate") update({ endDate: date, endEdited: true });
    else update({ endTime: time, endEdited: true });
  }

  // The picker stands right under its own line. On Android it is a dialog and draws nothing here.
  function panel(first: PickerKey, second: PickerKey) {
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

  function field(key: PickerKey, date: Ymd | null, text: string | null) {
    const start = key === "startDate" || key === "startTime";
    const isDate = key === "startDate" || key === "endDate";
    const set = start ? startDate || startTime : endDate || endTime;
    return (
      <PickerField
        label={isDate ? (start ? "Starts" : "Ends") : "At"}
        spoken={(start ? "Start " : "End ") + (isDate ? "date" : "time")}
        text={date ? dayText(date) : text}
        active={open === key}
        wrong={!start && wrong}
        onPress={() => setOpen((current) => (current === key ? null : key))}
        onClear={
          !isDate && set
            ? () => {
                setOpen(null);
                update(
                  start
                    ? { startDate: null, startTime: null }
                    : { endDate: null, endTime: null, endEdited: true },
                );
              }
            : undefined
        }
      />
    );
  }

  if (choosingZone) {
    return (
      <ZoneList
        visible={visible}
        chosen={tzId}
        atMs={startDate ? Date.UTC(startDate.y, startDate.m - 1, startDate.d, 12) : nowMs}
        onClose={() => setChoosingZone(false)}
        onChoose={(id) => {
          update({ tzId: id });
          setChoosingZone(false);
        }}
      />
    );
  }

  return (
    <Sheet
      visible={visible}
      title="Date"
      onClose={() => {
        setOpen(null);
        onClose();
      }}
      save={{
        label: "Done",
        disabled: wrong,
        onPress: () => {
          setOpen(null);
          onConfirm(value);
        },
      }}
    >
      <View className="gap-[18px]">
        <View>
          <View className="flex-row gap-2.5">
            {field("startDate", startDate, null)}
            {field("startTime", null, startTime && clock(startTime))}
          </View>
          {panel("startDate", "startTime")}
        </View>
        <View>
          <View className="flex-row gap-2.5">
            {field("endDate", endDate, null)}
            {field("endTime", null, endTime && clock(endTime))}
          </View>
          {wrong ? (
            <Text accessibilityLiveRegion="polite" className="type-body-small pt-2 text-error">
              End must be after the start.
            </Text>
          ) : null}
          {panel("endDate", "endTime")}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Time zone, " + zoneInfo(tzId).city}
          onPress={() => {
            setOpen(null);
            setChoosingZone(true);
          }}
          hitSlop={{ top: 4, bottom: 4, right: 16 }}
          className="-my-2.5 min-h-[40px] flex-row items-center gap-1 self-start active:opacity-70"
        >
          <Text className="type-body-small text-muted">{zoneInfo(tzId).city + " time"}</Text>
          <Icon name="down" size={16} color={colors.muted} />
        </Pressable>
      </View>
    </Sheet>
  );
}
