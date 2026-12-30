import { Platform } from "react-native";

// Phones shrink a time that does not fit (`adjustsFontSizeToFit`), the web cannot. There this sets it
// smaller: `size` is the size of its text class, `room` the width it has. A digit is about 0.6 of the
// size wide, a point or colon half of that. Spread it into a style object, never into a style array:
// on the web NativeWind writes the class names into the array, and a kept array keeps the old ones.
export function webFit(text: string, size: number, room: number) {
  if (Platform.OS !== "web") return undefined;
  const wide = [...text].reduce((sum, sign) => sum + (/[.:]/.test(sign) ? 0.3 : 0.6), 0);
  const fits = Math.floor((room / wide) * 2) / 2;
  return fits < size ? { fontSize: Math.max(10, fits) } : undefined;
}
