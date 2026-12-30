import { router } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { goBackOr } from "@/components/ui/go-back";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { Sheet } from "@/components/ui/sheet";
import { Toolbar } from "@/components/ui/toolbar";
import { useLeaveGuard } from "@/components/ui/use-leave-guard";
import { feel } from "@/lib/feel";

import { CREATE_STEPS, CreateStepIndicator } from "./create-step-indicator";
import { saveCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { DetailsStep } from "./details-step";
import type { EventPlan } from "./event-plan";
import { EventsRoundsStep } from "./events-rounds-step";
import { GenerateScramblesModal } from "./generate-scrambles-modal";
import { ReviewStage, ReviewStep } from "./review-step";
import { useCubemeetForm } from "./use-cubemeet-form";

const LAST_STEP = CREATE_STEPS.length - 1;

// Makes a Cubemeet, or finishes a saved draft: Details, Events, Review. Back goes one step back; the
// first step closes, and asks first when something is not saved. A draft is saved from Review or from
// that question, and keeps its id.
export function CreateCubemeetForm({
  draft,
  draftEvents = [],
}: {
  draft: CubemeetRecord | null;
  draftEvents?: EventPlan[];
}) {
  const insets = useSafeAreaInsets();
  const form = useCubemeetForm(draft, draftEvents);
  const { values } = form;
  const [step, setStep] = useState(() =>
    draft ? Math.min(Math.max(Math.trunc(draft.draftStep), 0), LAST_STEP) : 0,
  );
  // Another step comes in; the first one is there with the page.
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState<"creating" | "saving" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  // Set after Create Cubemeet while the scrambles are being made.
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  function goTo(next: number) {
    setStep(next);
    setMoved(true);
    setError(null);
  }

  const leave = useLeaveGuard(step > 0 || form.hasUnsaved || busy !== null, () => {
    if (busy !== null) return;
    if (step > 0) {
      goTo(step - 1);
      return;
    }
    setError(null);
    setAsking(true);
  });
  const back = () => goBackOr("/cubemeets");

  // On to the next step, or back to the name when it is missing.
  function next() {
    goTo(form.checkName() ? step + 1 : 0);
  }

  // The id of the saved Cubemeet, or null when it failed (`error` then says why).
  async function save(publish: boolean): Promise<string | null> {
    setBusy(publish ? "creating" : "saving");
    setError(null);
    const result = await saveCubemeet({
      id: draft?.id ?? null,
      publish,
      step,
      name: values.name,
      kind: values.kind,
      description: values.description,
      location: values.location,
      dates: values.dates,
      communityId: values.community?.id ?? null,
      isPrivate: values.ownPrivate,
      events: values.events,
    });
    if (result.ok) {
      feel.done();
      return result.id;
    }
    setBusy(null);
    setError(result.message);
    return null;
  }

  async function saveDraft() {
    if (busy !== null) return;
    if ((await save(false)) === null) return;
    setAsking(false);
    leave(() => router.dismissTo("/cubemeets"));
  }

  async function create() {
    if (busy !== null) return;
    if (!form.checkName()) {
      goTo(0);
      return;
    }
    const id = await save(true);
    if (id === null) return;
    // Scrambles are made on the phone. On the web they are added later.
    if (Platform.OS !== "web" && values.events.length > 0) setGeneratingFor(id);
    else openCreated(id);
  }

  function openCreated(id: string) {
    leave(() => router.replace({ pathname: "/cubemeet", params: { id, created: "1" } }));
  }

  return (
    <>
      {step === LAST_STEP ? (
        <Page
          key="review"
          arrives={moved ? "always" : "afterLoading"}
          stage={
            <ReviewStage
              values={values}
              top={insets.top}
              disabled={busy !== null}
              onBack={back}
              onEdit={() => goTo(0)}
            />
          }
          footer={
            <View className="gap-2.5">
              {error && !asking ? <Note kind="problem" text={error} /> : null}
              <Button
                label="Create Cubemeet"
                loading={busy === "creating"}
                disabled={busy === "saving"}
                onPress={() => void create()}
              />
              <Button
                label="Save draft"
                variant="tonal"
                large
                loading={busy === "saving"}
                disabled={busy === "creating"}
                onPress={() => void saveDraft()}
              />
            </View>
          }
        >
          <ReviewStep
            values={values}
            disabled={busy !== null}
            onEditDetails={() => goTo(0)}
            onEditEvents={() => goTo(1)}
          />
        </Page>
      ) : (
        <Page
          key="form"
          arrives={moved ? "always" : "afterLoading"}
          scrollKey={String(step)}
          toolbar={
            step === 0 ? (
              <Toolbar title="New Cubemeet" onClose={back} />
            ) : (
              <Toolbar title="Events" onBack={back} />
            )
          }
          footer={<Button label="Next" onPress={next} />}
        >
          <View className="-mt-3.5 gap-6">
            <CreateStepIndicator current={step} />
            {step === 0 ? (
              <DetailsStep form={form} />
            ) : (
              <EventsRoundsStep
                events={values.events}
                onChange={(events) => form.set({ events })}
              />
            )}
          </View>
        </Page>
      )}

      <Presence>
        {generatingFor ? (
          <GenerateScramblesModal
            cubemeetId={generatingFor}
            events={values.events}
            onFinished={() => openCreated(generatingFor)}
          />
        ) : null}
      </Presence>

      <Sheet
        visible={asking}
        title="Leave this Cubemeet?"
        onClose={() => {
          if (busy !== null) return;
          setAsking(false);
          setError(null);
        }}
      >
        <View className="gap-2.5">
          {error ? <Note kind="problem" text={error} /> : null}
          <Button label="Save draft" loading={busy === "saving"} onPress={() => void saveDraft()} />
          <Button
            label="Leave without saving"
            variant="danger"
            large
            disabled={busy !== null}
            onPress={() => {
              setAsking(false);
              leave();
            }}
          />
        </View>
      </Sheet>
    </>
  );
}
