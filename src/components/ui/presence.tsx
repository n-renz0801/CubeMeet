import {
  createContext,
  Fragment,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

// What a window inside a Presence needs to know: whether it is asked to leave, and how to say that it is
// on the screen (`track` gives back the way to say it has gone).
export const PresenceContext = createContext<{
  leaving: boolean;
  track: () => () => void;
} | null>(null);

// Around a sheet that is only there while it is open:
//
//   <Presence>{open ? <LimitSheet onClose={close} /> : null}</Presence>
//
// When it is taken away it stays, as it was, until it has moved out of view.
export function Presence({ children }: { children: ReactNode }) {
  const open = Boolean(children);
  // `turn` is a new key for each time it opens, so a sheet never comes back with old input in it.
  const [kept, setKept] = useState({ child: children, leaving: false, turn: 0 });
  if (open && (kept.child !== children || kept.leaving)) {
    setKept({ child: children, leaving: false, turn: kept.turn + (kept.leaving ? 1 : 0) });
  } else if (!open && kept.child && !kept.leaving) {
    setKept({ ...kept, leaving: true });
  }

  const windows = useRef(0);
  const drop = useCallback(() => {
    if (windows.current > 0) return;
    setKept((old) => (old.leaving ? { child: null, leaving: false, turn: old.turn + 1 } : old));
  }, []);
  const track = useCallback(() => {
    windows.current += 1;
    return () => {
      windows.current -= 1;
      drop();
    };
  }, [drop]);

  // Nothing of it was on the screen yet: there is nothing to wait for.
  const { leaving } = kept;
  useEffect(() => {
    if (leaving) drop();
  }, [leaving, drop]);

  // The window it is in leaves too.
  const around = use(PresenceContext)?.leaving ?? false;
  return (
    <PresenceContext value={{ leaving: leaving || around, track }}>
      <Fragment key={kept.turn}>{kept.child}</Fragment>
    </PresenceContext>
  );
}
