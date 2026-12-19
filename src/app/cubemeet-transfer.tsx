import { useLocalSearchParams } from "expo-router";

import { TransferPickerScreen } from "@/features/cubemeets/transfer-picker-screen";

// The Transfer ownership picker of a Cubemeet. The Cubemeet id is in `?id=` (query parameter, no
// bracket file). The key makes a different Cubemeet a fresh screen.
export default function CubemeetTransferRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const cubemeetId = typeof id === "string" ? id : "";

  return <TransferPickerScreen key={cubemeetId} cubemeetId={cubemeetId} />;
}
