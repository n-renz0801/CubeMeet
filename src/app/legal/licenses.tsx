import { LegalScreen } from "@/features/legal/legal-screen";
import { LICENSES } from "@/features/legal/licenses-content";

export default function LicensesScreen() {
  return <LegalScreen content={LICENSES} />;
}
