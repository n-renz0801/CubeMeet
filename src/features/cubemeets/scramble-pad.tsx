import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

// Same value as the `ink` token (icons need a plain color string).
const INK = "#151A24";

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
  name,
  disabled,
  onPress,
}: {
  label: string;
  name?: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name ?? label}
      disabled={disabled}
      onPress={onPress}
      className={
        "min-h-[44px] flex-1 items-center justify-center rounded-[10px] bg-card active:bg-primary/10" +
        (disabled ? " opacity-60" : "")
      }
    >
      {label === "" ? (
        <Ionicons name="backspace" size={22} color={INK} />
      ) : (
        <Text className="font-heading-extrabold text-base text-ink">{label}</Text>
      )}
    </Pressable>
  );
}

export function ScramblePad({
  keys,
  moves,
  disabled,
  onChange,
}: {
  keys: Keys;
  moves: string[];
  disabled: boolean;
  onChange: (moves: string[]) => void;
}) {
  const last = moves[moves.length - 1];
  return (
    <View className="gap-1.5">
      <View className="min-h-[44px] justify-center rounded-[10px] bg-card px-3 py-2">
        <Text
          accessibilityLiveRegion="polite"
          className={"font-body-medium text-base " + (last ? "text-ink" : "text-gray-600")}
        >
          {last ? moves.join(" ") : "Tap the moves"}
        </Text>
      </View>
      {keys.rows.map((row) => (
        <View key={row.join()} className="flex-row gap-1.5">
          {row.map((move) => (
            <Key
              key={move}
              label={move}
              disabled={disabled}
              onPress={() => onChange([...moves, move])}
            />
          ))}
        </View>
      ))}
      <View className="flex-row gap-1.5">
        {keys.mods.map((mod) => (
          <Key
            key={mod}
            label={mod}
            name={mod === "'" ? "Prime" : mod === "w" ? "Wide" : mod === "2" ? "Twice" : "Three"}
            disabled={disabled || !last}
            onPress={() => onChange([...moves.slice(0, -1), modify(last, mod)])}
          />
        ))}
        <Key
          label=""
          name="Delete last move"
          disabled={disabled || !last}
          onPress={() => onChange(moves.slice(0, -1))}
        />
        <Key label="Clear" disabled={disabled || !last} onPress={() => onChange([])} />
      </View>
    </View>
  );
}
