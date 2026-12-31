import { usePathname } from "expo-router";
import Head from "expo-router/head";

const APP = "CubeMeet";
const TAGLINE = "From cube to community.";

// The three addresses people share. A page is a fixed file, so a chat app can't be told the name of the
// Cubemeet: the shared text says it.
const SHARED: Record<string, string> = {
  "/cubemeet": "A Cubemeet on CubeMeet",
  "/community": "A community on CubeMeet",
  "/join": "A private link on CubeMeet",
};

// Everything else: the name in the toolbar.
const TITLES: Record<string, string> = {
  "/login": "Log in",
  "/sign-up": "Sign up",
  "/cubemeets": "Cubemeets",
  "/cubemeet-search": "Search Cubemeets",
  "/create-cubemeet": "New Cubemeet",
  "/your-drafts": "Drafts",
  "/cubemeet-manage": "Manage Cubemeet",
  "/cubemeet-organizers": "Organizers",
  "/cubemeet-participants": "People",
  "/cubemeet-registration-settings": "Registration",
  "/cubemeet-scrambles": "Scrambles",
  "/cubemeet-round-scrambles": "Scrambles",
  "/cubemeet-transfer": "Hand over",
  "/communities": "Communities",
  "/community-search": "Search communities",
  "/communities/new": "New community",
  "/community-manage": "Manage community",
  "/community-members": "Members",
  "/community-records": "Records",
  "/transfer-ownership": "Hand over",
  "/profile": "Profile",
  "/friends": "Friends",
  "/their-friends": "Friends",
  "/notifications": "Notifications",
  "/settings": "Settings",
  "/delete-account": "Delete account",
  "/feedback": "Send feedback",
  "/legal/terms": "Terms",
  "/legal/privacy": "Privacy Policy",
  "/legal/licenses": "Licenses",
};

function titleOf(path: string): string {
  // The page an unknown address gets, made at export: see +not-found.tsx.
  const start = path === "/" || path === "/welcome" || path === "/+not-found";
  if (start) return APP + ": " + TAGLINE;
  if (SHARED[path]) return SHARED[path];
  const name =
    TITLES[path] ??
    (path.startsWith("/users/")
      ? "Profile"
      : path.startsWith("/communities/edit/")
        ? "Edit community"
        : path.startsWith("/communities/")
          ? "Community"
          : "Page not found");
  return name + " | " + APP;
}

// The title of the browser tab and of a shared link. What is the same on every page is in +html.tsx.
export function PageHead() {
  const path = usePathname();
  const title = titleOf(path);
  return (
    <Head>
      <title>{title}</title>
      <meta property="og:title" content={title} />
      {/* A private link stays out of search engines. */}
      {path === "/join" ? <meta name="robots" content="noindex" /> : null}
    </Head>
  );
}
