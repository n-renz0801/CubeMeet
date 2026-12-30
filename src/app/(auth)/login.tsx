import { useLocalSearchParams } from "expo-router";

import { GettingIn } from "@/features/auth/getting-in/getting-in";

export default function LoginRoute() {
  // Filled in when a saved account that has to log in again is chosen.
  const { identifier } = useLocalSearchParams<{ identifier?: string }>();
  return <GettingIn start="login" identifier={identifier} />;
}
