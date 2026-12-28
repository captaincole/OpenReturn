/* Settings: the look of the window, where documents are read, and the person's own data. */
import type { DesktopSettings } from "../core/desktopSettings";
import type { AppModel } from "../core/state/appModel";
import { derived } from "../core/state/readable";
import type { ViewModel } from "./viewModel";

export { READ_HERE } from "../core/readHere";

export type Theme = DesktopSettings["theme"];

export interface SettingsScreenState {
  theme: Theme;
  /** Documents are read on this computer, and the model gets their text with tokens. */
  readHere: boolean;
  /** Where the returns are; null before it is known. */
  dataPath: string | null;
  canBackUp: boolean;
  notice: { text: string; failed: boolean } | null;
}

export interface SettingsScreenActions {
  pickTheme(theme: Theme): void;
  readHere(on: boolean): void;
  backUp(): void;
}

const BACKUP_NAME = "openreturn-backup.db";

/* An eval keeps its hidden return in the database of the person until it ends. */
async function backUp({ kernel, store, appSettings }: AppModel): Promise<void> {
  if (await store.hasEvalReturns())
    return appSettings.tell("An eval is running. Export the backup when it has ended.", true);
  const saved = await kernel.db.exportBackup?.(BACKUP_NAME);
  if (saved) appSettings.tell(`Exported SQLite backup to ${saved}`);
}

export function settingsScreen(
  model: AppModel,
): ViewModel<SettingsScreenState, SettingsScreenActions> {
  const { appSettings, kernel } = model;
  const canBackUp = kernel.db.exportBackup !== undefined;
  /* A notice of an earlier visit is old news. */
  const old = appSettings.work.get().notice;
  return {
    state: derived(
      [appSettings.settings, appSettings.libraries, appSettings.work],
      ({ theme, readHere }, status, { notice }) => ({
        theme,
        readHere,
        dataPath: status?.appDbPath ?? null,
        canBackUp,
        notice: notice === old ? null : notice,
      }),
    ),
    actions: {
      pickTheme: (theme) => void appSettings.save({ theme }),
      readHere: (readHere) => void appSettings.save({ readHere }),
      backUp: () =>
        void backUp(model).catch((err: unknown) =>
          appSettings.tell(`The backup was not made: ${String(err)}`, true),
        ),
    },
  };
}
