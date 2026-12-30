import { router, type Href } from "expo-router";

// Back to where the person came from, or to `fallback` when the screen was opened directly.
export function goBackOr(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
