import { View } from "react-native";

import { Avatar } from "@/components/ui/avatar";

const MOST = 5;

export type Face = { id: string; name: string; avatarPath: string | null };

// A few people as small pictures over each other. `on` is what they stand on: the edge around each has
// that color.
export function Faces({ people, on = "page" }: { people: Face[]; on?: "page" | "tile" }) {
  const tile = on === "tile";
  const edge = tile ? 2 : 2.5;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row"
      style={{ marginHorizontal: -edge }}
    >
      {people.slice(0, MOST).map((person, index) => (
        <View
          key={person.id}
          className={"rounded-full " + (tile ? "bg-tint" : "bg-card")}
          style={{ padding: edge, marginLeft: index === 0 ? 0 : -(tile ? 3 : 4) - edge * 2 }}
        >
          <Avatar name={person.name} path={person.avatarPath} size={32} />
        </View>
      ))}
    </View>
  );
}
