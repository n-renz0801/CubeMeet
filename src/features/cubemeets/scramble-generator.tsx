import { useEffect, useRef } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

type Props = {
  eventCode: string;
  count: number;
  onDone: (scrambles: string[]) => void;
  onError: (reason: string) => void;
};

// Runs cubing.js (random-state scrambles) in a hidden web view, then reports back once.
export function ScrambleGenerator({ eventCode, count, onDone, onError }: Props) {
  const finished = useRef(false);
  const fail = useRef(onError);
  useEffect(() => {
    fail.current = onError;
  });
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!finished.current) fail.current("it took too long. Check your connection.");
    }, 60000);
    return () => clearTimeout(timer);
  }, []);

  const event = eventCode === "333mbf" ? "333bf" : eventCode;
  const html = `<script type="module">
    const send = (data) => window.ReactNativeWebView.postMessage(JSON.stringify(data));
    try {
      const { randomScrambleForEvent } = await import("https://cdn.cubing.net/v0/js/cubing/scramble");
      const list = [];
      for (let i = 0; i < ${count}; i++) {
        const alg = await randomScrambleForEvent(${JSON.stringify(event)});
        list.push(alg.toString().replace(/\\s+/g, " ").trim());
      }
      send({ list });
    } catch (error) {
      send({ error: String(error).slice(0, 200) });
    }
  </script>`;

  return (
    <View style={{ width: 1, height: 1, opacity: 0 }} pointerEvents="none">
      <WebView
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://cdn.cubing.net" }}
        onError={() => onError("the generator didn\u2019t load.")}
        onMessage={(message) => {
          if (finished.current) return;
          finished.current = true;
          const data = JSON.parse(message.nativeEvent.data) as { list?: string[]; error?: string };
          if (data.list) onDone(data.list);
          else onError(data.error ?? "unknown error");
        }}
      />
    </View>
  );
}
