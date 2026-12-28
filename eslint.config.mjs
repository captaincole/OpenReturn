/*
 * Five jobs: comment style, names, promise safety, size caps, engine money rules.
 * Formatting is Prettier's job; correctness is tsc + the golden tests.
 */
import stylistic from "@stylistic/eslint-plugin";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";

/* The desktop screens that have a view model. A screen that gets one joins the list. */
const DESKTOP_VIEWS_WITH_A_VIEW_MODEL = [
  "desktop/src/ui/{ChatWorkspace,FormsView,DeductionReplies,DeductionsStrip,UploadCards}.tsx",
  "desktop/src/ui/{DocumentsView,AskView,AskAnswer,AnalyzeView}.tsx",
  "desktop/src/ui/{HomeView,Sidebar,SidebarFooter,ReturnButtons,OverviewView,LedgerView,InspectorPane}.tsx",
  "desktop/src/ui/{LibraryView,LawReader,LawCitation,ChartPicture,EvalsView}.tsx",
  "desktop/src/ui/{chat,forms,documents,ask,analyze,overview,ledger,inspector}/**/*.{ts,tsx}",
  "desktop/src/ui/{library,formGraph,evals}/**/*.{ts,tsx}",
];

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/.data/**",
      ".scratch/**",
      ".claude/**",
      "**/dist/**",
      "desktop/src-tauri/target/**",
      "desktop/src-tauri/gen/**",
      /* c8's HTML report (npm run coverage). */
      "engine/coverage/**",
      /* Lean 4 build output. */
      "formal/.lake/**",
      /* Dafny checkers compiled to JS. */
      "formal/dafny/generated/**",
    ],
  },
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.mjs", "**/*.js"],
    languageOptions: { parser: tsParser },
    plugins: { "@stylistic": stylistic },
    rules: {
      "@stylistic/multiline-comment-style": ["error", "starred-block"],
      /* A name says what the value is; `_` (ignored) and `i` (index) are the only short names. */
      "id-length": ["error", { min: 2, properties: "never", exceptions: ["_", "i"] }],
    },
  },
  /*
   * Type-aware: runs only on files a tsconfig covers. An explicit `void`
   * marks intentional fire-and-forget.
   */
  {
    files: [
      "canon/**/*.ts",
      "cade/**/*.ts",
      "engine/**/*.ts",
      "desktop/{src,tests,e2e}/**/*.{ts,tsx}",
      "desktop/evals/{ingest,prior-year}/**/*.ts",
      "desktop/evals/*.ts",
    ],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { "@typescript-eslint": tsPlugin },
    rules: {
      "@typescript-eslint/no-floating-promises": ["error", { ignoreVoid: true }],
      /* checksVoidReturn catches an async handler passed as () => void; tsc does not. */
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/await-thenable": "error",
    },
  },
  /* Narrowed effect deps are sometimes deliberate: warn, and disable inline with a reason. */
  {
    files: ["desktop/src/**/*.tsx", "desktop/src/**/*.ts"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  /*
   * The layers of the desktop app (AGENTS.md, "Model, view model, view"): a view draws and
   * sends actions, a view model knows no React, and the Model knows neither. A view may name
   * the types of the state it shows.
   */
  {
    files: DESKTOP_VIEWS_WITH_A_VIEW_MODEL,
    plugins: { "@typescript-eslint": tsPlugin },
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/{core,engine,kernel,canonHost,cadeHost}/**",
                "**/cade/src/**",
                "**/evals/runs",
              ],
              allowTypeImports: true,
              message: "A view reads its state and sends actions: put this in its view model.",
            },
          ],
        },
      ],
      /* The rule above lets every type through, so these names have a rule of their own. */
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/core/filingStore", "**/kernel/types", "**/engine/engineClient"],
              importNames: ["FilingStore", "DesktopKernel", "ProtectedEngineClient"],
              message: "A view does not hold the database, the files or the engine.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["desktop/src/viewModels/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "react", message: "ui/useViewModel.ts connects a view model to React." }],
          patterns: [{ group: ["**/ui/**"], message: "A view model does not know its view." }],
        },
      ],
    },
  },
  {
    files: ["desktop/src/{core,engine,kernel,canonHost,cadeHost}/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "react", message: "The Model does not know the screens." }],
          patterns: [
            {
              group: ["**/ui/**", "**/viewModels/**"],
              message: "The Model does not know the screens.",
            },
          ],
        },
      ],
    },
  },
  /* Size caps. No grandfather list: offenders fail until split. Exceptions disable inline with a reason. */
  {
    files: ["canon/**/*.ts", "cade/**/*.ts", "engine/**/*.ts", "desktop/**/*.ts"],
    rules: {
      "max-lines": ["error", { max: 400, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ["canon/**/*.ts", "cade/**/*.ts", "engine/**/*.ts", "desktop/**/*.ts"],
    rules: {
      "max-lines-per-function": ["error", { max: 50, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    /* A screen's markup takes more lines than logic does. */
    files: ["desktop/**/*.tsx"],
    rules: {
      "max-lines": ["error", { max: 400, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 100, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    /*
     * The form engine rounds and formats money in one place: money.ts.
     * A bare Math.round here would skip the IRS nearest-dollar rule.
     */
    files: ["engine/src/**/*.ts"],
    ignores: ["engine/src/money.ts", "**/*.test.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        ...["round", "ceil", "floor", "trunc"].map((property) => ({
          object: "Math",
          property,
          message: "Money math goes through engine/src/money.ts (roundDollars, stepsOf, …).",
        })),
        ...["toFixed", "toLocaleString"].map((property) => ({
          property,
          message: "Money formatting goes through engine/src/money.ts (formatDollars).",
        })),
      ],
    },
  },
  {
    /* Per-form files mirror the paper form; tests favor readability over size. */
    files: [
      "engine/src/federal/**",
      "engine/src/state/**",
      "engine/tests/**",
      "canon/tests/**",
      "cade/tests/**",
      "desktop/tests/**",
      "desktop/e2e/**",
      "**/*.test.ts",
    ],
    rules: {
      "max-lines": "off",
      "max-lines-per-function": "off",
    },
  },
];
