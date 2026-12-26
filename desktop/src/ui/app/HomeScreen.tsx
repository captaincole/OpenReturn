/* Home, with the numbers of every return and what the shelf of documents adds. */
import { HomeView } from "../HomeView";
import type { ReturnActions } from "./returnActions";
import type { NavSection } from "./sections";
import type { ReturnCards } from "./useReturnCards";
import type { Returns } from "./useReturns";
import type { ShelfSummary } from "./useShelfSummary";

export function HomeScreen(props: {
  returns: Returns;
  actions: ReturnActions;
  returnCards: ReturnCards;
  shelfSummary: ShelfSummary;
  /** The first name on the open return. */
  firstName: string | null;
  modelReady: boolean;
  onNavigate: (section: NavSection) => void;
}) {
  const { returns, actions, returnCards, shelfSummary, onNavigate } = props;
  const pictureOfReturns = returns.filings
    .map((filing) => returnCards.pictures[filing.id])
    .find((picture) => picture != null);

  return (
    <HomeView
      firstName={returns.demoMode ? "Alex" : props.firstName}
      demoMode={returns.demoMode}
      filings={returns.profileFilings}
      cards={returnCards.cards}
      lastYearPicture={shelfSummary.picture ?? pictureOfReturns ?? null}
      documentCount={shelfSummary.documentCount}
      modelReady={props.modelReady}
      onOpenFiling={(id, next) => {
        returns.setActiveFilingId(id);
        onNavigate(next);
      }}
      onNavigate={onNavigate}
      onCreateBlank={() => void actions.createBlank()}
      onSwitchUser={(toDemo) => void actions.switchUser(toDemo)}
    />
  );
}
