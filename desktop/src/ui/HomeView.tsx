/*
 * The first screen: every return on this computer with its numbers so far, and
 * the things a person can do. No return is opened until the person picks one.
 */
import type { AppModel } from "../core/state/appModel";
import {
  homeScreen,
  type HomeReturn,
  type HomeScreenActions,
  type HomeScreenState,
} from "../viewModels/homeScreen";
import type { Navigation } from "../viewModels/navigation";
import type { NavSection } from "../viewModels/sections";
import { formatMoney, returnStatus, UNFINISHED_NOTE } from "./format";
import { IconAsk, IconLibrary } from "./Icons";
import { TaxPictureView } from "./TaxPictureView";
import { useViewModel } from "./useViewModel";

const HEADING = "text-[12.5px] font-semibold uppercase tracking-wider";

function Amount(props: { label: string; value: number | null | undefined; tone?: string }) {
  return (
    <div>
      <div className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
        {props.label}
      </div>
      <div
        className="mt-0.5 text-[20px] font-semibold tracking-tight tabular-nums"
        style={{ color: props.value != null ? props.tone : undefined }}
      >
        {formatMoney(props.value)}
      </div>
    </div>
  );
}

/** Refund in green, an amount owed in amber, a dash while the engine cannot say. */
function balance(place: string, refund: number | null, owed: number | null) {
  return owed && owed > 0
    ? { label: `${place} owed`, value: owed, tone: "var(--warning-fg)" }
    : { label: `${place} refund`, value: refund, tone: "var(--positive-fg)" };
}

function ReturnCard(props: { shown: HomeReturn; onOpen: (section: NavSection) => void }) {
  const { filing, summary: card } = props.shown;
  const money = card?.money;
  const stillNeeded = card ? card.pendingFactCount + card.pendingDecisionCount : null;
  const federal = balance("Federal", money?.federalRefund ?? null, money?.federalOwed ?? null);
  const california = balance("California", money?.caRefund ?? null, money?.caOwed ?? null);

  return (
    <div className="rounded-2xl border p-5" style={{ background: "var(--bg-panel)" }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[17px] font-semibold">{filing.title}</div>
          <div className="mt-0.5 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            Tax year {filing.taxYear} · Federal and California
          </div>
        </div>
        <span
          className="rounded-md px-2 py-0.5 text-[12px] font-medium"
          style={
            card?.readyToFile
              ? { background: "var(--positive-bg)", color: "var(--positive-fg)" }
              : { background: "var(--warning-bg)", color: "var(--warning-fg)" }
          }
        >
          {card ? returnStatus(card) : "Calculating…"}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4">
        <Amount label="Income so far" value={money?.agi ?? money?.wages} />
        <Amount {...federal} />
        <Amount {...california} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3.5">
        <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
          {stillNeeded === null
            ? " "
            : returnStatus(card) === "Unfinished"
              ? UNFINISHED_NOTE
              : stillNeeded === 0
                ? "Cade has every answer this return needs."
                : `${stillNeeded} answers still needed.`}
        </span>
        <div className="flex shrink-0 gap-2">
          <button onClick={() => props.onOpen("overview")} className="desktop-btn">
            Open
          </button>
          <button onClick={() => props.onOpen("chat")} className="desktop-btn desktop-btn-primary">
            Continue with Cade
          </button>
        </div>
      </div>
    </div>
  );
}

function ActionCard(props: {
  title: string;
  text: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={props.onClick}
      className="flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors hover:bg-[var(--bg-hover)]"
      style={{ background: "var(--bg-panel)" }}
    >
      <span className="mt-0.5" style={{ color: "var(--accent-fg)" }}>
        {props.icon}
      </span>
      <span>
        <span className="block text-[14.5px] font-semibold">{props.title}</span>
        <span
          className="mt-0.5 block text-[13px] leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          {props.text}
        </span>
      </span>
    </button>
  );
}

function DemoNotice(props: { onLeave: () => void }) {
  return (
    <div
      className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--bg-active)", borderColor: "transparent" }}
    >
      <span>
        <span className="font-semibold">You are the demo user.</span> Alex Morales is a made-up
        taxpayer. Look around and try things; nothing here touches your own returns.
      </span>
      <button onClick={props.onLeave} className="desktop-btn shrink-0">
        Back to my returns
      </button>
    </div>
  );
}

function NoModelBanner(props: { onConnect: () => void }) {
  return (
    <div
      className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--warning-bg)", borderColor: "transparent" }}
    >
      <span>
        No model is connected. You can read everything you have recorded. Cade needs a model to
        continue a return or answer a question.
      </span>
      <button onClick={props.onConnect} className="desktop-btn shrink-0">
        Connect a model
      </button>
    </div>
  );
}

function ReturnsSection({
  state,
  actions,
}: {
  state: HomeScreenState;
  actions: HomeScreenActions;
}) {
  const { demoMode, returns } = state;
  return (
    <section>
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className={HEADING} style={{ color: "var(--text-tertiary)" }}>
          Your returns
        </h2>
        {!demoMode && (
          <button onClick={actions.createReturn} className="desktop-btn desktop-btn-primary">
            Start a 2025 return
          </button>
        )}
      </div>
      {returns.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center text-[14.5px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <div>No return yet. Start your 2025 return when you are ready.</div>
          <button
            onClick={() => actions.switchUser(true)}
            className="mt-2 font-medium hover:underline"
            style={{ color: "var(--accent-fg)" }}
          >
            Or look around first as the demo user
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {returns.map((shown) => (
            <ReturnCard
              key={shown.filing.id}
              shown={shown}
              onOpen={(section) => actions.openReturn(shown.filing.id, section)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function LastYearSection({ state }: { state: HomeScreenState }) {
  const { lastYearPicture: picture, lastYear } = state;
  return (
    <section>
      <h2 className={`${HEADING} mb-3.5`} style={{ color: "var(--text-tertiary)" }}>
        {picture ? `Your ${picture.year} tax and money picture` : "Last year"}
      </h2>
      {picture ? (
        <TaxPictureView data={picture} />
      ) : lastYear ? (
        <div
          className="grid grid-cols-2 gap-4 rounded-2xl border p-5"
          style={{ background: "var(--bg-panel)" }}
        >
          <Amount label="Federal AGI" value={lastYear.federalAgi} />
          <Amount label="Federal tax" value={lastYear.federalTotalTax} />
        </div>
      ) : (
        <div
          className="rounded-2xl border border-dashed p-5 text-[14px] leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          Nothing from last year yet. Add last year&apos;s filed return in Documents: OpenReturn
          then shows last year&apos;s income, tax rate and payments here. A return for this year can
          take its losses and payments.
        </div>
      )}
    </section>
  );
}

function DocumentsSection(props: { documentCount: number; onOpen: () => void }) {
  return (
    <section>
      <h2 className={`${HEADING} mb-3.5`} style={{ color: "var(--text-tertiary)" }}>
        Your documents
      </h2>
      <div
        className="flex items-center justify-between gap-4 rounded-xl border p-5"
        style={{ background: "var(--bg-panel)" }}
      >
        <div>
          <div className="text-[15px] font-semibold">
            {props.documentCount === 0
              ? "Start with the documents you already have"
              : `${props.documentCount} ${props.documentCount === 1 ? "document" : "documents"} on this computer`}
          </div>
          <div
            className="mt-0.5 text-[13.5px] leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Add your W-2s, 1099s and statements, or the whole folder. The app reads each file once,
            and each return takes what belongs to its year.
          </div>
        </div>
        <button onClick={props.onOpen} className="desktop-btn desktop-btn-primary shrink-0">
          {props.documentCount === 0 ? "Add documents" : "Open documents"}
        </button>
      </div>
    </section>
  );
}

function LookUpSection(props: { onNavigate: (section: NavSection) => void }) {
  return (
    <section>
      <h2 className={`${HEADING} mb-3.5`} style={{ color: "var(--text-tertiary)" }}>
        Look something up
      </h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <ActionCard
          title="Ask the Tax Code"
          text="A question in your own words, answered from the IRS and FTB instructions with citations."
          icon={<IconAsk className="h-5 w-5" />}
          onClick={() => props.onNavigate("ask")}
        />
        <ActionCard
          title="Reference Library"
          text="Read the forms, instructions, publications and the law that the answers come from."
          icon={<IconLibrary className="h-5 w-5" />}
          onClick={() => props.onNavigate("library")}
        />
      </div>
    </section>
  );
}

export function HomeView(props: { model: AppModel; nav: Navigation }) {
  const [state, actions] = useViewModel(() => homeScreen(props.model, props.nav));
  const { firstName, demoMode } = state;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[980px] space-y-10 px-8 py-10">
        <header>
          <h1 className="text-[30px] font-semibold tracking-tight">
            {firstName ? `Hi, ${firstName}.` : "Welcome."}
          </h1>
          <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
            Your tax life, in one place, on this computer.
          </p>
        </header>

        {demoMode && <DemoNotice onLeave={() => actions.switchUser(false)} />}
        {!state.modelReady && <NoModelBanner onConnect={() => actions.show("settings")} />}

        <ReturnsSection state={state} actions={actions} />
        <LastYearSection state={state} />
        <DocumentsSection
          documentCount={state.documentCount}
          onOpen={() => actions.show("documents")}
        />
        <LookUpSection onNavigate={actions.show} />
      </div>
    </div>
  );
}
