/* The screens of the app: their names, their shortcut keys, and which ones show one return. */
export type NavSection =
  | "home"
  | "documents"
  | "analyze"
  | "overview"
  | "chat"
  | "deductions"
  | "forms"
  | "ledger"
  | "ask"
  | "library"
  | "evals"
  | "settings";

export const SECTION_TITLES: Record<NavSection, string> = {
  home: "Home",
  documents: "Documents",
  analyze: "Analyze a Return",
  overview: "Summary",
  chat: "Cade",
  deductions: "Deductions",
  forms: "Forms & PDFs",
  ledger: "Ledger",
  ask: "Ask the Tax Code",
  library: "Reference Library",
  evals: "Evals",
  settings: "Settings",
};

/** The sections that show one return. The header names the return before the section. */
export const RETURN_SECTIONS: NavSection[] = ["overview", "chat", "deductions", "forms", "ledger"];

/** The sections with details for the inspector. */
export const INSPECTOR_SECTIONS: NavSection[] = ["chat", "deductions", "forms", "ledger"];

export const SHORTCUT_SECTIONS: Record<string, NavSection> = {
  "1": "home",
  "2": "overview",
  "3": "chat",
  "4": "deductions",
  "5": "forms",
  "6": "ledger",
  "7": "ask",
  "8": "library",
  "9": "documents",
  "0": "analyze",
  ",": "settings",
};
