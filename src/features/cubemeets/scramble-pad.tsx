import { Pressable, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { colors } from "@/theme/colors";

type Keys = { rows: string[][]; mods: string[] };

const split = (keys: string) => keys.split(" ");

// The keys of each event. Clock and Square-1 are paste only (null).
export function padKeys(event: string): Keys | null {
  if (event === "clock" || event === "sq1") return null;
  if (event === "pyram") return { rows: [split("U L R B"), split("u l r b")], mods: ["'"] };
  if (event === "skewb") return { rows: [split("R U L B")], mods: ["'"] };
  if (event === "fto") return { rows: [split("U F R L"), split("D B BR BL")], mods: ["'"] };
  if (event === "minx") return { rows: [split("R++ R-- D++"), split("D-- U U'")], mods: [] };
  const rows = [split("R L U D F B")];
  if (event.endsWith("bf")) rows.push(split("x y z"));
  const mods = ["'", "2"];
  if (event !== "222") mods.push("w");
  if (event === "666" || event === "777") mods.push("3");
  return { rows, mods };
}

// A modifier changes the last move; the same key again takes it off.
function modify(move: string, mod: string): string {
  if (mod === "'" || mod === "2") {
    const base = move.replace(/['2]$/, "");
    return move.endsWith(mod) ? base : base + mod;
  }
  const match = /^(3?)([RLUDFB])(w?)(['2]?)$/.exec(move);
  if (!match) return move;
  const [, three, face, wide, turn] = match;
  if (mod === "w") return wide ? face + turn : face + "w" + turn;
  return three ? face + wide + turn : "3" + face + "w" + turn;
}

function Key({
  label,
  icon,
  name = label,
  disabled,
  onPress,
}: {
  label: string;
  icon?: IconName;
  // Spoken instead of the label.
  name?: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-[46px] flex-1 items-center justify-center rounded-tile bg-tint active:bg-line"
    >
      {icon ? (
        <Icon name={icon} size={22} color={disabled ? colors.off : colors.ink} />
      ) : (
        <Text
          maxFontSizeMultiplier={1.2}
          className={"type-label-control " + (disabled ? "text-off" : "text-ink")}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const MOD_NAMES: Record<string, string> = { "'": "Prime", w: "Wide", "2": "Twice", "3": "Three" };

// Keys for the moves of an event. They write at the end of the last line of `text`.
export function ScramblePad({
  keys,
  text,
  disabled,
  onChange,
}: {
  keys: Keys;
  text: string;
  disabled: boolean;
  onChange: (text: string) => void;
}) {
  const lines = text.split("\n");
  const moves = (lines[lines.length - 1] ?? "").split(/\s+/).filter(Boolean);
  const last = moves[moves.length - 1];
  const write = (next: string[]) => onChange([...lines.slice(0, -1), next.join(" ")].join("\n"));

  return (
    <View className="gap-1.5">
      {keys.rows.map((row) => (
        <View key={row.join()} className="flex-row gap-1.5">
          {row.map((move) => (
            <Key
              key={move}
              label={move}
              disabled={disabled}
              onPress={() => write([...moves, move])}
            />
          ))}
        </View>
      ))}
      <View className="flex-row gap-1.5">
        {keys.mods.map((mod) => (
          <Key
            key={mod}
            label={mod}
            name={MOD_NAMES[mod]}
            disabled={disabled || !last}
            onPress={() => write([...moves.slice(0, -1), modify(last, mod)])}
          />
        ))}
        <Key
          label=""
          icon="backspace"
          name="Delete last move"
          disabled={disabled || text === ""}
          // On an empty line it goes back to the one before.
          onPress={() =>
            last ? write(moves.slice(0, -1)) : onChange(lines.slice(0, -1).join("\n"))
          }
        />
        <Key
          label="Next"
          name="Next scramble"
          disabled={disabled || !last}
          onPress={() => onChange(text + "\n")}
        />
      </View>
    </View>
  );
}
