import { GettingIn } from "@/features/auth/getting-in/getting-in";

// The first screen of someone who is not logged in.
export default function WelcomeRoute() {
  return <GettingIn start="first" />;
}
