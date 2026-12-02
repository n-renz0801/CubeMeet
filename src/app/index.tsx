import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

export default function Index() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
    fetch(`${url}/auth/v1/health`, { headers: { apikey: key ?? "" } })
      .then(async (res) => {
        const session = await supabase.auth.getSession();
        setStatus(
          res.ok
            ? `Connected to Supabase (HTTP ${res.status}). Session: ${session.data.session ? "yes" : "none"}`
            : `Supabase answered HTTP ${res.status}. Check your key.`,
        );
      })
      .catch((e) => setStatus(`Could not reach Supabase: ${String(e)}`));
  }, []);

  return (
    <View className="flex-1 items-center justify-center bg-white px-6">
      <Text className="text-3xl font-bold text-blue-600">CubeMeet</Text>
      <Text className="mt-2 text-center text-base text-gray-600">{status}</Text>
    </View>
  );
}
