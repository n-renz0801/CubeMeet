import { useState } from "react";

import { feel } from "@/lib/feel";

import type { ConfirmPhase } from "./confirm-dialog";

type ActionResult = { ok: boolean; message?: string };

// The state behind a ConfirmDialog: what it asks about, how the action is going, and why it
// failed. `run` does the work; `onDone` runs after it worked and the dialog has closed. What needs no
// waiting (throwing away a draft) gives its result at once, without a promise. The target is kept while
// the dialog fades out, so its text does not change on the way.
//
//   const remove = useConfirmAction(run, onDone);
//   <Button onPress={() => remove.ask(person)} />
//   <ConfirmDialog {...remove.dialog} title={"Remove " + remove.target?.name + "?"} ... />
export function useConfirmAction<T>(
  run: (target: T) => ActionResult | Promise<ActionResult>,
  onDone?: (target: T) => void,
) {
  const [target, setTarget] = useState<T | null>(null);
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<ConfirmPhase>("ready");
  const [errorText, setErrorText] = useState<string | undefined>(undefined);

  function ask(next: T) {
    setTarget(next);
    setPhase("ready");
    setErrorText(undefined);
    setVisible(true);
  }

  function onCancel() {
    if (phase !== "working") setVisible(false);
  }

  function settle(done: T, result: ActionResult) {
    if (result.ok) {
      setVisible(false);
      setPhase("ready");
      onDone?.(done);
    } else {
      setErrorText(result.message);
      setPhase("error");
    }
  }

  function onConfirm() {
    if (target === null || phase === "working") return;
    const answer = run(target);
    if (!(answer instanceof Promise)) {
      settle(target, answer);
      return;
    }
    setPhase("working");
    void answer.then((result) => {
      if (result.ok) feel.done();
      settle(target, result);
    });
  }

  return { target, ask, dialog: { visible, phase, errorText, onCancel, onConfirm } };
}
