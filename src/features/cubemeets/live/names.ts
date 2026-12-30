// "Ella Tan", "Ella Tan and Rafa Mendoza", "Ella Tan, Rafa Mendoza and 3 others".
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return names[0] + " and " + names[1];
  if (names.length === 3) return names[0] + ", " + names[1] + " and " + names[2];
  return names[0] + ", " + names[1] + " and " + (names.length - 2) + " others";
}

// First names, for a short line about two people. The whole name when two of them share it.
export function firstNames(names: string[], everyone: string[]): string[] {
  const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;
  return names.map((name) =>
    everyone.filter((other) => first(other) === first(name)).length > 1 ? name : first(name),
  );
}

// "Aya", "Aya and Migo", "Aya and 2 more".
export function whoAsks(names: string[]): string {
  const [one, two] = firstNames(names, names);
  if (names.length === 1) return names[0];
  return names.length === 2 ? one + " and " + two : one + " and " + (names.length - 1) + " more";
}

// 1st, 2nd, 3rd, 4th, 11th, 22nd.
export function ordinal(value: number): string {
  const tens = value % 100;
  const ones = value % 10;
  if (tens >= 11 && tens <= 13) return value + "th";
  return value + (ones === 1 ? "st" : ones === 2 ? "nd" : ones === 3 ? "rd" : "th");
}
