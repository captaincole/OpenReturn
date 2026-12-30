/*
 * The returns on this computer, whose returns are in view, and which one is open. Two people
 * use the app: you, and the demo user (a made-up taxpayer). Each sees only their own returns.
 */
import type { ShelfProfile } from "../documentShelf";
import { newReturnTitle, type FilingRecord, type FilingStore } from "../filingStore";
import type { DatabaseWrites } from "./databaseWrites";
import { derived, StateCell, type Readable } from "./readable";
import { savedState, type Saved } from "./rereading";

const TAX_YEAR = 2025;

export interface ReturnListState {
  /** The returns of the user in view. */
  inView: FilingRecord[];
  open: FilingRecord | null;
  demoMode: boolean;
  /** Whose documents are in view. */
  profile: ShelfProfile;
}

interface Choice {
  demoMode: boolean;
  openId: string | null;
}

export class ReturnList {
  /** Every return, the demo user's too. */
  readonly all: Readable<FilingRecord[]>;
  readonly state: Readable<ReturnListState>;

  private readonly saved: Saved<FilingRecord[]>;
  private readonly choice = new StateCell<Choice>({ demoMode: false, openId: null });
  /** The sample return that is being filled. It is in no list before it has all its answers. */
  private sampleInWork: string | null = null;
  /** One new return at a time, so each gets its own name and order. */
  private creating: Promise<void> = Promise.resolve();

  constructor(
    private readonly store: FilingStore,
    writes: DatabaseWrites,
  ) {
    this.saved = savedState<FilingRecord[]>({
      what: "list of returns",
      writes,
      tables: ["filings", "filing_members", "users"],
      nothing: [],
      read: async () => this.sameOr(await store.listFilings()),
    });
    this.all = this.saved.state;
    this.state = derived([this.all, this.choice], (all, { demoMode, openId }) => {
      const inView = all.filter((filing) => filing.demo === demoMode);
      const open = inView.find((filing) => filing.id === openId) ?? null;
      return { inView, open, demoMode, profile: demoMode ? "demo" : "you" };
    });
  }

  /** Reads the returns at the start of the app, and opens the person's newest one. */
  async load(): Promise<void> {
    await this.saved.refresh();
    this.show(false, this.firstOf(false));
  }

  open(filingId: string): void {
    this.choice.update((now) => ({ ...now, openId: filingId }));
  }

  /** Makes a new return and opens it: it is there when the database has it. */
  create(): Promise<void> {
    const next = this.creating.then(() => this.createOne());
    this.creating = next.catch(() => {});
    return next;
  }

  private async createOne(): Promise<void> {
    const id = crypto.randomUUID();
    this.show(false, id);
    const title = newReturnTitle(TAX_YEAR, this.of(false));
    await this.store.createFiling(TAX_YEAR, title, "you", id);
    await this.saved.refresh();
  }

  /** Shows the returns of the other user. The demo user's return is made on first use. */
  async switchUser(toDemo: boolean): Promise<void> {
    this.show(toDemo, this.firstOf(toDemo));
    if (!toDemo || this.of(true).length > 0) return;
    if (this.sampleInWork) return;
    const id = crypto.randomUUID();
    this.sampleInWork = id;
    try {
      await this.store.seedAlexDemoFiling(id);
    } finally {
      this.sampleInWork = null;
    }
    await this.saved.refresh();
    if (this.choice.get().demoMode) this.open(id);
  }

  /** The return is deleted: when it was open, the next one opens. */
  async forget({ id, demo }: FilingRecord): Promise<void> {
    await this.saved.refresh();
    const { demoMode, openId } = this.choice.get();
    const stays = this.of(demo).some((filing) => filing.id === id);
    if (openId === id && !stays) this.show(demoMode, this.firstOf(demoMode));
  }

  private of(demo: boolean): FilingRecord[] {
    return this.all.get().filter((filing) => filing.demo === demo);
  }

  private firstOf(demo: boolean): string | null {
    return this.of(demo)[0]?.id ?? null;
  }

  private show(demoMode: boolean, openId: string | null): void {
    this.choice.set({ demoMode, openId });
  }

  /* A write that changes no return keeps the same objects, so no screen starts its work again. */
  private sameOr(found: FilingRecord[]): FilingRecord[] {
    const now = this.all.get();
    const read = found.filter((filing) => filing.id !== this.sampleInWork);
    return JSON.stringify(now) === JSON.stringify(read) ? now : read;
  }
}
