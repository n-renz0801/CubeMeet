import { router } from "expo-router";
import { useCallback, useState, type ReactElement, type ReactNode } from "react";

import { Arrive } from "@/components/ui/arrive";
import { LoadingRows } from "@/components/ui/row-skeleton";
import type { PageList } from "@/components/ui/page";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { usePageLoad } from "@/features/cubemeets/page-load";

import { FinishedRow, YearHeading } from "./meets-part";
import type { ProfilePart } from "./profile-stage";
import { RecordsPart } from "./records-part";
import { EventTiles, MeetResults } from "./results-part";
import { fetchProfileTimes, type ProfileTimes } from "./times-api";

// A long part is a list, so only the rows near the screen are drawn.
type Row = { key: string; draw: () => ReactElement };

function rowsOf(rows: Row[]): PageList<Row> {
  return { items: rows, keyOf: (row) => row.key, row: (row) => row.draw() };
}

function resultRows(times: ProfileTimes, code: string): Row[] {
  const meets = times.results.find((event) => event.code === code)?.meets ?? [];
  return meets.map((meet, index) => ({
    key: meet.id,
    draw: () => (
      <MeetResults
        meet={meet}
        finished={times.meets.find((item) => item.id === meet.id)}
        last={index === meets.length - 1}
      />
    ),
  }));
}

function meetRows({ meets }: ProfileTimes): Row[] {
  const rows: Row[] = [];
  meets.forEach((meet, index) => {
    if (meet.year !== meets[index - 1]?.year) {
      const count = meets.filter((item) => item.year === meet.year).length;
      rows.push({
        key: "year" + meet.year,
        draw: () => <YearHeading year={meet.year} count={count} first={index === 0} />,
      });
    }
    rows.push({
      key: meet.id,
      draw: () => <FinishedRow meet={meet} last={meet.year !== meets[index + 1]?.year} />,
    });
  });
  return rows;
}

// Everything under the stage of a profile, your own or someone else's: the records, the results and the
// finished Cubemeets. Spread `content` and `list` into the page.
export function useProfileParts(profileId: string, own: boolean) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchProfileTimes(profileId), [profileId]),
  );
  const [part, setPart] = useState<ProfilePart>("records");
  const [event, setEvent] = useState<string | null>(null);

  let content: ReactNode = null;
  let list: PageList<Row> | undefined;
  const find = own
    ? { label: "Find a Cubemeet", onPress: () => router.navigate("/cubemeets") }
    : undefined;

  if (state.kind === "loading") {
    content = <LoadingRows label="Loading" />;
  } else if (state.kind !== "ready") {
    content = <ErrorBlock title={"Couldn\u2019t load the times"} onRetry={retry} />;
  } else if (part === "meets") {
    if (state.meets.length > 0) list = rowsOf(meetRows(state));
    else {
      content = (
        <StateBlock
          art="first"
          title="No Cubemeets yet"
          line={own ? "Finished ones you joined show up here." : undefined}
          action={find}
        />
      );
    }
  } else if (
    part === "results" ? state.results.length === 0 : state.records.personal.length === 0
  ) {
    content = (
      <StateBlock
        art="first"
        title="No times yet"
        line="They count once a Cubemeet is finished."
        action={find}
      />
    );
  } else if (part === "records") {
    content = <RecordsPart records={state.records} />;
  } else {
    // The chosen event may be gone after a refresh.
    const open = state.results.find(({ code }) => code === event) ?? state.results[0];
    content = <EventTiles events={state.results} selected={open.code} onSelect={setEvent} />;
    list = rowsOf(resultRows(state, open.code));
  }

  // Another part takes the place of the one before it, and so do the results of another event.
  if (state.kind === "ready" && content !== null) {
    content = (
      <Arrive key={part} always>
        {content}
      </Arrive>
    );
  }
  if (list) list = { ...list, set: part + (event ?? "") };

  const failed = outOfDate || state.kind === "error";
  return { part, setPart, content, list, outOfDate, failed, refresh };
}
