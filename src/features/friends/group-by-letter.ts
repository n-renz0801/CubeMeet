import type { Person } from "./friends-list-api";

// "A", "B", ... by the first letter of the display name; names that start with a digit, a symbol
// or an emoji go under "#", which comes last.
function letterOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? "";
  return /\p{L}/u.test(first) ? first.toLocaleUpperCase() : "#";
}

export function groupByLetter(people: Person[]): { letter: string; people: Person[] }[] {
  const groups = new Map<string, Person[]>();
  for (const person of people) {
    const letter = letterOf(person.displayName);
    const list = groups.get(letter);
    if (list) list.push(person);
    else groups.set(letter, [person]);
  }
  return Array.from(groups.entries())
    .map(([letter, list]) => ({ letter, people: list }))
    .sort((a, b) => {
      if (a.letter === "#") return 1;
      if (b.letter === "#") return -1;
      return a.letter.localeCompare(b.letter);
    });
}
