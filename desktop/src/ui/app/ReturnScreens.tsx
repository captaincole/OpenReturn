/* The screens of the open return: its summary, both conversations, its forms and its ledger. */
import type { FilingRecord } from "../../core/filingStore";
import type { AppModel } from "../../core/state/appModel";
import type { Navigation } from "../../viewModels/navigation";
import { RETURN_SECTIONS, type NavSection } from "../../viewModels/sections";
import { ChatWorkspace } from "../ChatWorkspace";
import { FormsView } from "../FormsView";
import { LedgerView } from "../LedgerView";
import { OverviewView } from "../OverviewView";

/** Each screen has the return in its key: for another return it opens again. */
export function ReturnScreens(props: {
  model: AppModel;
  nav: Navigation;
  section: NavSection;
  filing: FilingRecord | null;
}) {
  const { model, nav, section, filing } = props;
  if (!RETURN_SECTIONS.includes(section)) return null;
  if (!filing) {
    return (
      <div
        className="flex h-full items-center justify-center p-12 text-[15px]"
        style={{ color: "var(--text-secondary)" }}
      >
        No return is open. Start one from Home.
      </div>
    );
  }

  const chatProps = {
    model,
    filing,
    onOpenSettings: () => nav.show("settings"),
    onOpenReturn: () => nav.show("chat"),
  };
  return (
    <>
      {section === "overview" && (
        <OverviewView key={filing.id} model={model} nav={nav} filing={filing} />
      )}
      {section === "chat" && (
        <ChatWorkspace key={`${filing.id}::return`} conversation="return" {...chatProps} />
      )}
      {section === "deductions" && (
        <ChatWorkspace key={`${filing.id}::deductions`} conversation="deductions" {...chatProps} />
      )}
      {section === "forms" && (
        <FormsView key={filing.id} model={model} filing={filing} selectedForm={nav.selectedForm} />
      )}
      {section === "ledger" && (
        <LedgerView key={filing.id} model={model} nav={nav} filing={filing} />
      )}
    </>
  );
}
