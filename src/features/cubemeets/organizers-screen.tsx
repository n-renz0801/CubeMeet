import { router } from "expo-router";
import { useCallback, useState } from "react";

import { Arrive } from "@/components/ui/arrive";
import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";

import { AddOrganizerSheet } from "./add-organizer-sheet";
import { firstNames } from "./live/names";
import { removeOrganizer, type OrganizerPerson } from "./organizers-api";
import { fetchCrew, usePageLoad } from "./page-load";

// Everyone who runs a Cubemeet, the creator first. Only the creator adds and removes, until it is
// finished (PRD 5.3); everyone else reads the list.
export function OrganizersScreen({ cubemeetId }: { cubemeetId: string }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchCrew(cubemeetId), [cubemeetId]),
  );
  const pull = usePullRefresh(refresh);
  const [adding, setAdding] = useState(false);
  const remove = useConfirmAction<OrganizerPerson>(
    (person) =>
      removeOrganizer(cubemeetId, person.id).then((result) => ({
        ok: result.ok,
        message: "Couldn\u2019t remove this organizer. Try again.",
      })),
    () => void refresh(),
  );

  const back = () => goBackOr({ pathname: "/cubemeet", params: { id: cubemeetId } });
  const canEdit =
    state.kind === "ready" && state.role === "creator" && state.cubemeet.status !== "concluded";
  const people = state.kind === "ready" ? [state.creator, ...state.organizers] : [];
  const leaving = remove.target?.name ?? "";

  return (
    <Page
      toolbar={
        <Toolbar
          title="Organizers"
          onBack={back}
          right={
            canEdit ? (
              <RoundButton icon="plus" label="Add organizers" onPress={() => setAdding(true)} />
            ) : undefined
          }
        />
      }
      outOfDate={outOfDate}
      {...pull}
    >
      {state.kind === "loading" ? <LoadingRows label="Loading the organizers" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load the organizers"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? <NotAvailable onBack={back} /> : null}
      {people.length > 0 ? (
        <Arrive>
          {people.map((person, index) => (
            <ListRow
              key={person.id}
              title={person.name}
              detail={person.username ? "@" + person.username : undefined}
              picture={<Avatar name={person.name} path={person.avatarPath} size={44} />}
              value={index === 0 ? "Creator" : undefined}
              last={index === people.length - 1}
              arrow={false}
              onPress={
                person.username
                  ? () => router.push({ pathname: "/users/[id]", params: { id: person.id } })
                  : undefined
              }
              right={
                canEdit && index > 0 ? (
                  <RoundButton
                    icon="minus"
                    size={44}
                    label={"Remove " + person.name}
                    onPress={() => remove.ask(person)}
                  />
                ) : undefined
              }
            />
          ))}
        </Arrive>
      ) : null}

      <Presence>
        {adding && canEdit ? (
          <AddOrganizerSheet
            cubemeetId={cubemeetId}
            myId={state.creator.id}
            organizerIds={state.organizers.map((person) => person.id)}
            onClose={() => setAdding(false)}
            onAdd={() => void refresh()}
          />
        ) : null}
      </Presence>
      <ConfirmDialog
        {...remove.dialog}
        title={"Remove " + leaving + "?"}
        message={firstNames([leaving], [leaving])[0] + " can no longer run this Cubemeet."}
        confirmLabel="Remove"
      />
    </Page>
  );
}
