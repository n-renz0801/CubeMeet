import { useEffect, useRef } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

import { PAGE_ADDRESS, scramblePage } from "./cubing/cubing-pages";

type Props = {
  eventCode: string;
  count: number;
  onDone: (scrambles: string[]) => void;
  onError: (reason: string) => void;
};

const TIME_LIMIT_MS = 60000;

// Makes random-state scrambles with the app's own copy of cubing.js, in a hidden web view, and
// reports back once. It works without a connection; saving the scrambles does not.
export function ScrambleGenerator({ eventCode, count, onDone, onError }: Props) {
  const finished = useRef(false);
  const fail = useRef(onError);
  useEffect(() => {
    fail.current = onError;
  });
  useEffect(() => {
    const timer = setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      fail.current("it took too long. Try again.");
    }, TIME_LIMIT_MS);
    return () => clearTimeout(timer);
  }, []);

  const finish = (list: string[] | undefined) => {
    if (finished.current) return;
    finished.current = true;
    if (list) onDone(list);
    else onError("something went wrong. Try again.");
  };

  return (
    <View style={{ width: 1, height: 1, opacity: 0 }} pointerEvents="none">
      <WebView
        originWhitelist={["*"]}
        source={{
          html: scramblePage(eventCode === "333mbf" ? "333bf" : eventCode, count),
          baseUrl: PAGE_ADDRESS,
        }}
        onError={() => finish(undefined)}
        onMessage={(message) =>
          finish((JSON.parse(message.nativeEvent.data) as { list?: string[] }).list)
        }
      />
    </View>
  );
}
