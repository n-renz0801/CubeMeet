import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { plainQuotes } from "@/components/ui/confirm-dialog";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { feel } from "@/lib/feel";

import { deleteCubemeet } from "./cubemeets-api";

// Deletes a Cubemeet for everyone. The name has to be typed first, whatever its status.
export function DeleteCubemeetSheet({
  cubemeetId,
  name,
  onClose,
  onDeleted,
}: {
  cubemeetId: string;
  name: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run() {
    setFailed(false);
    setBusy(true);
    const result = await deleteCubemeet(cubemeetId);
    setBusy(false);
    if (result.ok) {
      feel.done();
      onDeleted();
    } else setFailed(true);
  }

  return (
    <Sheet
      visible
      title="Delete Cubemeet"
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <View className="gap-2.5">
          {failed ? (
            <Note kind="problem" text={"Couldn\u2019t delete this Cubemeet. Try again."} />
          ) : null}
          <Button
            label="Delete"
            variant="danger-main"
            large
            disabled={plainQuotes(typed) !== plainQuotes(name)}
            loading={busy}
            onPress={() => void run()}
          />
        </View>
      }
    >
      <View className="gap-6">
        <Text className="type-body-regular text-muted">
          {"This deletes every round and time, for everyone. It can\u2019t be undone."}
        </Text>
        <TextField
          label={"Type " + name}
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
        />
      </View>
    </Sheet>
  );
}
