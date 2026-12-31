const TABS = ["/", "/cubemeets", "/communities", "/profile"];

// One of the four tabs is on the screen: nothing is being filled in there.
export function isTab(path: string): boolean {
  return TABS.includes(path);
}
