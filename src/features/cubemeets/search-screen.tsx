import { useState, type ReactNode } from "react";
import { View } from "react-native";

import { goBackOr } from "@/components/ui/go-back";
import { LoadMore } from "@/components/ui/load-more";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useSession } from "@/features/auth/auth-provider";

import { MeetRow } from "./meet-row";
import { useCubemeetsList } from "./use-cubemeets-list";
import { openMeet, useJoin } from "./use-join";

// Search by name or place, in everything that is live, coming up or finished.
export function SearchScreen() {
  const { session, isLoading } = useSession();
  const visitor = session === null;
  const [text, setText] = useState("");
  const search = text.trim();
  const searching = search !== "";
  const list = useCubemeetsList(
    { status: null, mine: false, communityId: null, search, visitor },
    searching && !isLoading,
  );
  const join = useJoin({ visitor, onChanged: list.refresh });
  const rows = searching && list.view === "ready" ? list.items : [];

  let body: ReactNode = null;
  if (!searching) body = null;
  else if (list.view === "loading") body = <LoadingRows label="Searching" />;
  else if (list.view === "error") body = <ErrorBlock onRetry={list.retry} />;
  else if (rows.length === 0 && !list.stale) {
    body = (
      <StateBlock
        art="search"
        title={"Nothing called \u201c" + search + "\u201d"}
        line="Check the spelling, or try the place."
      />
    );
  }

  return (
    <Page
      toolbar={
        <Toolbar
          onBack={() => goBackOr("/cubemeets")}
          middle={
            <SearchField
              value={text}
              onChangeText={setText}
              placeholder="Name or place"
              autoFocus
            />
          }
        />
      }
      outOfDate={searching && list.outOfDate}
      list={{
        items: rows,
        keyOf: (item) => item.id,
        row: (item, index) => (
          <View style={{ opacity: list.stale ? 0.5 : 1 }}>
            <MeetRow
              item={item}
              joining={join.busyId === item.id}
              onOpen={() => openMeet(item.id)}
              onJoin={() => void join.join(item)}
              last={index === rows.length - 1}
            />
          </View>
        ),
        end:
          rows.length > 0 && !list.stale && list.hasMore ? (
            <LoadMore state={list.moreState} onPress={list.loadMore} />
          ) : undefined,
      }}
    >
      {body}
      {join.overlays}
    </Page>
  );
}
