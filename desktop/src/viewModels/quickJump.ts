/* Quick Jump: the screens, the forms of the return, and the passages that hold the words. */
import type { LibraryHit } from "../canonHost/librarySearch";
import type { AppModel } from "../core/state/appModel";
import { NOT_LOADED, type Loaded } from "../core/state/loaded";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import type { SerializedFormSummary } from "../engine/engineClient";
import type { Navigation } from "./navigation";
import type { NavSection } from "./sections";
import type { ViewModel } from "./viewModel";

export interface ScreenCommand {
  id: NavSection;
  label: string;
  shortcut: string;
}

export interface QuickJumpState {
  query: string;
  screens: ScreenCommand[];
  forms: SerializedFormSummary[];
  hits: LibraryHit[];
}

export interface QuickJumpActions {
  write(query: string): void;
  goTo(section: NavSection): void;
  openForm(formId: string): void;
  /** The documents of the library, where the passages are. */
  openDocuments(): void;
  close(): void;
}

const SCREENS: ScreenCommand[] = [
  { id: "home", label: "Home: your returns", shortcut: "⌘1" },
  { id: "overview", label: "Summary of this return", shortcut: "⌘2" },
  { id: "chat", label: "Talk to Cade about this return", shortcut: "⌘3" },
  { id: "deductions", label: "Deductions: standard or itemized", shortcut: "⌘4" },
  { id: "forms", label: "Forms & PDFs", shortcut: "⌘5" },
  { id: "ledger", label: "Ledger: facts, decisions, questions, documents", shortcut: "⌘6" },
  { id: "ask", label: "Ask the Tax Code", shortcut: "⌘7" },
  { id: "library", label: "Reference Library and the law", shortcut: "⌘8" },
  { id: "documents", label: "Documents: your W-2s, 1099s and other files", shortcut: "⌘9" },
  {
    id: "analyze",
    label: "Analyze a Return: read a filed return and ask Cade about it",
    shortcut: "⌘0",
  },
  { id: "settings", label: "Settings: models, keys, libraries", shortcut: "⌘," },
];
const MAX_FORMS = 6;
const MIN_LETTERS = 3;
const NOTHING: Readable<Loaded<LibraryHit[]>> = new StateCell<Loaded<LibraryHit[]>>(NOT_LOADED);

/* With no words, the forms that the return needs; with words, every form that has them. */
function formsWith(forms: SerializedFormSummary[], words: string): SerializedFormSummary[] {
  const has = (text: string) => text.toLowerCase().includes(words);
  return forms
    .filter((form) => (words ? has(form.title) || has(form.formId) : form.required))
    .slice(0, MAX_FORMS);
}

/* While the next letters are searched, the passages of the ones before stay. */
function passages({ library }: AppModel, query: Readable<string>): Readable<LibraryHit[]> {
  const words = derived([query], (typed) => typed.trim());
  const found = following(words, (typed) =>
    typed.length < MIN_LETTERS ? NOTHING : library.quickSearch(typed),
  );
  let last: LibraryHit[] = [];
  return derived([words, found], (typed, { value, problem }) => {
    if (typed.length < MIN_LETTERS || problem) last = [];
    else if (value) last = value;
    return last;
  });
}

/** It is made each time that Quick Jump opens, with no words. */
export function quickJump(
  model: AppModel,
  nav: Navigation,
): ViewModel<QuickJumpState, QuickJumpActions> {
  const { returnList, returns } = model;
  const query = new StateCell("");
  const openReturn = following(returnList.state, ({ open }) => returns.of(open));
  const close = () => nav.quickJumpOpen.set(false);
  const goTo = (section: NavSection) => {
    nav.goTo(section);
    close();
  };
  return {
    state: derived(
      [query, openReturn, passages(model, query)],
      (typed, { summary }, hits): QuickJumpState => {
        const words = typed.trim().toLowerCase();
        return {
          query: typed,
          screens: SCREENS.filter(({ label }) => label.toLowerCase().includes(words)),
          forms: formsWith(summary?.forms ?? [], words),
          hits,
        };
      },
    ),
    actions: {
      write: query.set,
      goTo,
      openForm(formId) {
        nav.selectedForm.set(formId);
        goTo("forms");
      },
      openDocuments() {
        goTo("library");
        nav.libraryTab.set("corpus");
      },
      close,
    },
  };
}
