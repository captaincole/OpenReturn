/*
 * The drawing: one card for each form, in the lane of its part of the return. A card shows its
 * arrows when a person points at it, and opens the page of the form.
 */
import { useMemo, useState } from "react";
import type {
  JurisdictionGraph,
  Link,
  OutsideForms,
  ScreenForm,
  StateCounts,
} from "../../core/formGraph";
import { FIELD_STATES } from "../../viewModels/formGraphScreen";
import {
  CARD,
  drawLanes,
  lanesOf,
  linkPath,
  SECTION_LABELS,
  type LaneBox,
  type Slot,
} from "./layout";
import { STATE_COLOR, StateCountsLine } from "./states";

const BAR = { inset: 8, top: 26, height: 6, gap: 2 };
const NAME_LENGTH = 16;

type Card = Slot &
  ({ form: ScreenForm; outside?: never } | { form?: never; outside: OutsideForms });

const shortName = (name: string): string =>
  name.length > NAME_LENGTH ? `${name.slice(0, NAME_LENGTH - 1)}…` : name;

function place(part: JurisdictionGraph, width: number) {
  const { forms, links, outside } = part;
  const { main, lanes } = lanesOf(forms);
  const feedsMain = links.some((link) => link.source === outside?.formId);
  const drawing = drawLanes(
    main,
    lanes,
    outside && { formId: outside.formId, side: feedsMain ? "left" : "right" },
    width,
  );
  const formOf = new Map(forms.map((form) => [form.formId, form]));
  const cards = drawing.slots.map((slot): Card => {
    const form = formOf.get(slot.formId);
    return form ? { ...slot, form } : { ...slot, outside: outside! };
  });
  return { ...drawing, main, cards, cardOf: new Map(cards.map((card) => [card.formId, card])) };
}

function StateSegments({ states, total }: { states: StateCounts; total: number }) {
  const shown = FIELD_STATES.filter((state) => states[state] > 0);
  const room = CARD.width - BAR.inset * 2 - BAR.gap * (shown.length - 1);
  const widths = shown.map((state) => Math.max((states[state] / total) * room, 2));
  const leftOf = (index: number): number =>
    widths.slice(0, index).reduce((left, width) => left + width + BAR.gap, BAR.inset);
  return shown.map((state, index) => (
    <rect
      key={state}
      x={leftOf(index)}
      y={BAR.top}
      width={widths[index]}
      height={BAR.height}
      rx={2}
      fill={STATE_COLOR[state]}
    />
  ));
}

function cardLabel(card: Card): string {
  if (card.outside)
    return `${card.outside.displayName}: the ${card.outside.formCount} forms of ${card.outside.jurisdiction}`;
  const { displayName, states, fieldCount } = card.form;
  return `${displayName}: ${states.verified} of ${fieldCount} lines verified`;
}

function FormCard(props: {
  card: Card;
  active: boolean;
  dimmed: boolean;
  onOpen: () => void;
  onActive: (formId: string | null) => void;
}) {
  const { card, active } = props;
  /* The box of another return has round ends, so its text starts further in. */
  const textLeft = card.outside ? 16 : BAR.inset;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={cardLabel(card)}
      transform={`translate(${card.x} ${card.y})`}
      className="cursor-pointer outline-none"
      opacity={props.dimmed ? 0.3 : 1}
      onClick={props.onOpen}
      onKeyDown={(event) => event.key === "Enter" && props.onOpen()}
      onMouseEnter={() => props.onActive(card.formId)}
      onMouseLeave={() => props.onActive(null)}
      onFocus={() => props.onActive(card.formId)}
      onBlur={() => props.onActive(null)}
    >
      <rect
        width={CARD.width}
        height={CARD.height}
        rx={card.outside ? CARD.height / 2 : 8}
        fill="var(--bg-panel)"
        stroke={active ? "var(--accent)" : "var(--border-strong)"}
        strokeWidth={active ? 2 : 1}
      />
      <text x={textLeft} y={17} fontSize={11} fontWeight={500} fill="var(--text-primary)">
        {shortName((card.form ?? card.outside).displayName)}
      </text>
      {card.form ? (
        <StateSegments states={card.form.states} total={card.form.fieldCount} />
      ) : (
        <text x={textLeft} y={32} fontSize={10} fill="var(--text-tertiary)">
          {card.outside.formCount} forms
        </text>
      )}
    </g>
  );
}

function LaneFrame({ lane }: { lane: LaneBox }) {
  return (
    <g>
      <rect
        x={lane.x}
        y={lane.y}
        width={lane.width}
        height={lane.height}
        rx={10}
        fill="var(--bg-canvas)"
        stroke="var(--border-hairline)"
      />
      <text x={lane.x + 12} y={lane.y + 19} fontSize={11.5} fill="var(--text-tertiary)">
        {SECTION_LABELS[lane.section] ?? lane.section}
      </text>
    </g>
  );
}

function Arrow({ source, reader, on }: { source: Slot; reader: Slot; on: boolean }) {
  return (
    <path
      d={linkPath(source, reader)}
      fill="none"
      pointerEvents="none"
      stroke={on ? "var(--text-primary)" : "var(--border-strong)"}
      strokeWidth={on ? 1.5 : 1}
      markerEnd={`url(#form-graph-arrow-${on ? "active" : "rest"})`}
    />
  );
}

function ArrowHeads() {
  const colors = { rest: "var(--border-strong)", active: "var(--text-primary)" };
  return (
    <defs>
      {Object.entries(colors).map(([kind, color]) => (
        <marker
          key={kind}
          id={`form-graph-arrow-${kind}`}
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth={6}
          markerHeight={6}
          orient="auto"
        >
          <path d="M 0 0 L 8 4 L 0 8 z" fill={color} />
        </marker>
      ))}
    </defs>
  );
}

/* The numbers of the form that a person points at. */
function Readout({ card, links }: { card: Card | undefined; links: Link[] }) {
  if (!card)
    return (
      <span style={{ color: "var(--text-tertiary)" }}>
        Point at a form to see its arrows and its numbers. Click it to see its lines. An arrow goes
        from a form to a form that reads it.
      </span>
    );
  if (card.outside)
    return (
      <span>
        <span className="font-semibold">{card.outside.displayName}</span> stands for the{" "}
        {card.outside.formCount} forms of {card.outside.jurisdiction}. Click it to go to their
        graph.
      </span>
    );
  const reads = links.filter((link) => link.reader === card.formId).length;
  const feeds = links.filter((link) => link.source === card.formId).length;
  return (
    <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <span className="font-semibold">{card.form.displayName}</span>
      <StateCountsLine states={card.form.states} />
      <span style={{ color: "var(--text-tertiary)" }}>
        reads {reads} · feeds {feeds}
      </span>
    </span>
  );
}

export function Drawing(props: {
  part: JurisdictionGraph;
  width: number;
  onOpenForm: (formId: string) => void;
  onOpenJurisdiction: (jurisdiction: string) => void;
}) {
  const { part, width } = props;
  const [active, setActive] = useState<string | null>(null);
  const placed = useMemo(() => place(part, width), [part, width]);
  const { main, cards, cardOf } = placed;
  const touches = (link: Link) => link.source === active || link.reader === active;
  const near = new Set(part.links.filter(touches).flatMap((link) => [link.source, link.reader]));
  /* At rest the one arrow is between the main form and the other return. */
  const joinsReturns = (link: Link) =>
    [link.source, link.reader].includes(main ?? "") &&
    [link.source, link.reader].includes(part.outside?.formId ?? "");
  const arrows = part.links.filter(active === null ? joinsReturns : touches);
  return (
    <div>
      <div
        className="sticky top-0 z-10 flex min-h-11 items-center py-2 text-[13.5px]"
        style={{ background: "var(--bg-canvas)" }}
      >
        <Readout card={active === null ? undefined : cardOf.get(active)} links={part.links} />
      </div>
      <svg
        width={placed.width}
        height={placed.height}
        viewBox={`0 0 ${placed.width} ${placed.height}`}
        className="mx-auto block select-none"
        role="group"
        aria-label="Which form reads which form"
      >
        <ArrowHeads />
        {placed.trunk.map((path) => (
          <path key={path} d={path} fill="none" stroke="var(--border-strong)" />
        ))}
        {placed.lanes.map((lane) => (
          <LaneFrame key={lane.section} lane={lane} />
        ))}
        {cards.map((card) => (
          <FormCard
            key={card.formId}
            card={card}
            active={card.formId === active}
            dimmed={active !== null && card.formId !== active && !near.has(card.formId)}
            onActive={setActive}
            onOpen={() =>
              card.outside
                ? props.onOpenJurisdiction(card.outside.jurisdiction)
                : props.onOpenForm(card.formId)
            }
          />
        ))}
        {arrows.map((link) => (
          <Arrow
            key={`${link.source} ${link.reader}`}
            source={cardOf.get(link.source)!}
            reader={cardOf.get(link.reader)!}
            on={active !== null}
          />
        ))}
      </svg>
    </div>
  );
}
