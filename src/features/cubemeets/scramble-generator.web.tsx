import { useEffect } from "react";

type Props = {
  eventCode: string;
  count: number;
  onDone: (scrambles: string[]) => void;
  onError: (reason: string) => void;
};

// The web build has no web view yet.
export function ScrambleGenerator({ onError }: Props) {
  useEffect(() => {
    onError("it works in the phone app only for now.");
  }, [onError]);
  return null;
}
