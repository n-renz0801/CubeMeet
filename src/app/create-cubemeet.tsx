import { useLocalSearchParams } from "expo-router";

import { CreateCubemeetScreen } from "@/features/cubemeets/create-cubemeet-screen";

// `/create-cubemeet` starts a new Cubemeet. `/create-cubemeet?id=<draft id>` resumes that draft
// (a query parameter, because routes with brackets are avoided in this project).
export default function CreateCubemeetRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof params.id === "string" && params.id !== "" ? params.id : null;
  return <CreateCubemeetScreen key={id ?? "new"} draftId={id} />;
}
