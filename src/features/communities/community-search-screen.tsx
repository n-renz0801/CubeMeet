import { useState, type ReactNode } from "react";

import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";

import type { CommunityListItem } from "./communities-api";
import { CommunityRow, type CommunityStanding } from "./community-row";
import { useCommunities } from "./use-communities";
import { openCommunity, useCommunityAnswers } from "./use-community-answers";

// Search by name. All communities are read once, so what is typed is found at once.
export function CommunitySearchScreen({ userId }: { userId: string }) {
  const { data, failed, outOfDate, refresh, retry } = useCommunities(userId);
  const { busy, join, answer, overlays } = useCommunityAnswers(refresh);
  const [text, setText] = useState("");
  const search = text.trim();
  const word = search.toLowerCase();

  let rows: CommunityListItem[] = [];
  if (data !== null && word !== "") {
    rows = [...data.yours, ...data.invitations.map((item) => item.community), ...data.others]
      .filter((item) => item.name.toLowerCase().includes(word))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function standingOf(id: string): CommunityStanding {
    if (data?.ownedIds.has(id)) return "owner";
    if (data?.askedIds.has(id)) return "asked";
    if (data?.invitations.some((item) => item.community.id === id)) return "invited";
    return data?.yours.some((item) => item.id === id) ? "member" : "none";
  }

  let body: ReactNode = null;
  if (search === "") body = null;
  else if (data === null) {
    body = failed ? <ErrorBlock onRetry={retry} /> : <LoadingRows label="Searching" />;
  } else if (rows.length === 0) {
    body = (
      <StateBlock
        art="search"
        title={"Nothing called \u201c" + search + "\u201d"}
        line="Check the spelling, or try a shorter name."
      />
    );
  }

  return (
    <Page
      toolbar={
        <Toolbar
          onBack={() => goBackOr("/communities")}
          middle={
            <SearchField
              value={text}
              onChangeText={setText}
              placeholder="Community name"
              autoFocus
            />
          }
        />
      }
      outOfDate={search !== "" && outOfDate}
      list={{
        items: rows,
        keyOf: (item) => item.id,
        row: (item, index) => (
          <CommunityRow
            item={item}
            standing={standingOf(item.id)}
            joining={busy?.id === item.id}
            last={index === rows.length - 1}
            onOpen={() => openCommunity(item.id)}
            onJoin={() =>
              void (standingOf(item.id) === "invited" ? answer(item, true) : join(item))
            }
          />
        ),
      }}
    >
      {body}
      {overlays}
    </Page>
  );
}
