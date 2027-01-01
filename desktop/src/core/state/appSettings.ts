/*
 * The settings, the keys that this computer has, and the library files. From these three comes
 * the connection: which model Cade and Canon use, and whether each can answer now.
 */
import type {
  CorpusLibrary,
  CorpusStatus,
  DesktopKernel,
  KeySource,
  ProviderId,
} from "../../kernel/types";
import {
  DEFAULT_DESKTOP_SETTINGS,
  loadSettings,
  saveSettings,
  type DesktopSettings,
} from "../desktopSettings";
import type { ModelConfig } from "../llm";
import { cadeModelOf, connectedModelsOf, judgeModelOf, PROVIDERS } from "../modelConfig";
import { modelErrorText } from "../modelErrorText";
import { StateCell, type Readable } from "./readable";

/** The models of Cade and of Canon. */
export interface Connection {
  /** Null until the settings are read. */
  cadeModel: ModelConfig | null;
  /** False when the chosen provider has no key or address yet. */
  ready: boolean;
  /** Canon has a model and the reference library. */
  canonReady: boolean;
}

/** Cade's model when it can answer now, else null. */
export function connectedModel(connection: Readable<Connection>): ModelConfig | null {
  const { cadeModel, ready } = connection.get();
  return ready ? cadeModel : null;
}

/** Where the key of each provider comes from. The page learns that, never the key. */
export type KeySources = Readonly<Partial<Record<ProviderId, KeySource>>>;

/** A server that the person runs or rents. */
export type OwnServer = "ollama" | "custom";

export interface SettingsWork {
  /** The first setup is being saved. */
  settingUp: boolean;
  /** What each server answered when it was tested, by its address. */
  serverAnswers: Readonly<Record<string, string>>;
  /** How the last save, backup or change of a library ended. */
  notice: { text: string; failed: boolean } | null;
}

const KEY_HOLDERS: ProviderId[] = ["google", "anthropic", "openai", "custom"];
const MAX_NAMES = 8;
const wordsOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

function withoutTrailingSlashes(address: string): string {
  let out = address.trim();
  while (out.endsWith("/")) out = out.slice(0, -1);
  return out;
}

function modelsIn(body: string): string {
  const { data = [] } = JSON.parse(body) as { data?: Array<{ id?: string }> };
  const names = data.map((model) => model.id).filter(Boolean);
  const more = names.length > MAX_NAMES ? ", …" : "";
  return `Connected. ${names.length} models: ${names.slice(0, MAX_NAMES).join(", ")}${more}`;
}

export class AppSettings {
  private readonly settingsCell = new StateCell(DEFAULT_DESKTOP_SETTINGS);
  readonly settings: Readable<DesktopSettings> = this.settingsCell;
  private readonly keysCell = new StateCell<KeySources>({});
  readonly keys: Readable<KeySources> = this.keysCell;
  private readonly librariesCell = new StateCell<CorpusStatus | null>(null);
  readonly libraries: Readable<CorpusStatus | null> = this.librariesCell;
  private readonly workCell = new StateCell<SettingsWork>({
    settingUp: false,
    serverAnswers: {},
    notice: null,
  });
  readonly work: Readable<SettingsWork> = this.workCell;

  readonly connection = new StateCell<Connection>({
    cadeModel: null,
    ready: true,
    canonReady: false,
  });
  /** Every model that can answer now. */
  readonly connectedModels = new StateCell<ModelConfig[]>([]);
  /** Canon's model while it can answer, else null. */
  readonly canonModel = new StateCell<ModelConfig | null>(null);

  private saved: Promise<void> = Promise.resolve();

  constructor(private readonly kernel: DesktopKernel) {}

  /** Reads everything at the start of the app. */
  async load(): Promise<void> {
    const [settings] = await Promise.all([
      loadSettings(this.kernel.db).catch(() => DEFAULT_DESKTOP_SETTINGS),
      this.readKeys(),
      this.readLibraries(),
    ]);
    this.settingsCell.set(settings);
    /* A key in the environment is the setup: the person who started the app gave it on purpose. */
    const keyIsGiven = this.keysCell.get()[settings.provider] === "environment";
    if (!settings.setupDone && keyIsGiven) await this.save({ setupDone: true });
    this.connect();
  }

  /** Changes these settings and keeps the others. Saves are stored one after the other. */
  save(change: Partial<DesktopSettings>): Promise<void> {
    this.settingsCell.update((settings) => ({ ...settings, ...change }));
    this.connect();
    this.saved = this.saved
      .then(() => saveSettings(this.kernel.db, this.settingsCell.get()))
      .catch((err: unknown) => this.tell(`The settings were not saved: ${wordsOf(err)}`, true));
    return this.saved;
  }

  /** Ends the first setup, with a key when the provider needs one. */
  async setUp(
    change: Partial<DesktopSettings>,
    apiKey: string | null,
    options?: { persistKey?: boolean },
  ): Promise<void> {
    const provider = change.provider ?? this.settingsCell.get().provider;
    this.change({ settingUp: true, notice: null });
    try {
      if (apiKey) {
        await this.kernel.keychain.setKey(provider, apiKey, {
          persist: options?.persistKey ?? true,
        });
      }
      await this.readKeys();
      await this.save({ ...change, setupDone: true });
    } catch (err) {
      this.tell(wordsOf(err), true);
    } finally {
      this.change({ settingUp: false });
    }
  }

  /** Puts a key in the kernel's key store (private local file or session memory). Kept nowhere else. */
  setKey(provider: ProviderId, apiKey: string, options?: { persist?: boolean }): Promise<void> {
    return this.changeKeys(() => this.kernel.keychain.setKey(provider, apiKey, options));
  }

  removeKey(provider: ProviderId): Promise<void> {
    return this.changeKeys(() => this.kernel.keychain.deleteKey(provider));
  }

  /** Asks a server for its model list: the quickest proof that the address is right. */
  async testServer(provider: OwnServer, address: string): Promise<void> {
    const answer = (words: string) =>
      this.workCell.update((work) => ({
        ...work,
        serverAnswers: { ...work.serverAnswers, [address]: words },
      }));
    answer("Asking the server…");
    try {
      /* The kernel reads the address from the saved settings. */
      await this.save(provider === "ollama" ? { ollamaUrl: address } : { customUrl: address });
      const { status, body } = await this.kernel.llm.jsonRequest({
        provider,
        url: `${withoutTrailingSlashes(address)}/models`,
        method: "GET",
        headers: {},
        body: "",
        keychainProvider: provider === "custom" ? "custom" : undefined,
      });
      if (status < 200 || status >= 300) throw new Error(`The server answered ${status}.`);
      answer(modelsIn(body));
    } catch (err) {
      answer(modelErrorText(err));
    }
  }

  /** Asks for a library file and installs it. */
  installLibrary(library: CorpusLibrary): Promise<void> {
    return this.changeLibraries(() => this.kernel.corpus.installLibrary?.(library));
  }

  removeLibrary(library: CorpusLibrary): Promise<void> {
    return this.changeLibraries(() => this.kernel.corpus.removeLibrary?.(library));
  }

  /** Says how something ended; a null text takes the last notice away. */
  tell(text: string | null, failed = false): void {
    this.change({ notice: text === null ? null : { text, failed } });
  }

  private async changeKeys(work: () => Promise<void>): Promise<void> {
    this.tell(null);
    await work().catch((err: unknown) => this.tell(wordsOf(err), true));
    await this.readKeys();
    this.connect();
  }

  private async changeLibraries(work: () => Promise<unknown> | undefined): Promise<void> {
    this.tell(null);
    try {
      await work();
      await this.readLibraries();
      this.connect();
    } catch (err) {
      this.tell(wordsOf(err), true);
    }
  }

  private async sourceOfKey(provider: ProviderId): Promise<KeySource> {
    const { keychain } = this.kernel;
    if (keychain.keySource) return keychain.keySource(provider).catch(() => "none" as const);
    return (await keychain.hasKey(provider).catch(() => false)) ? "file" : "none";
  }

  private async readKeys(): Promise<void> {
    const sources = KEY_HOLDERS.map(async (id) => [id, await this.sourceOfKey(id)] as const);
    this.keysCell.set(Object.fromEntries(await Promise.all(sources)));
  }

  private async readLibraries(): Promise<void> {
    this.librariesCell.set(await this.kernel.corpus.status().catch(() => null));
  }

  /* A model is connected when its provider has what it needs: a key, or an address. */
  private canUse(provider: ProviderId): boolean {
    if (provider === "custom") return this.settingsCell.get().customUrl.trim() !== "";
    const needsKey = PROVIDERS.find((known) => known.id === provider)?.needsKey ?? false;
    return !needsKey || (this.keysCell.get()[provider] ?? "none") !== "none";
  }

  private connect(): void {
    const settings = this.settingsCell.get();
    const hasLibrary = this.librariesCell.get()?.corpusExists === true;
    const canonReady = hasLibrary && this.canUse(settings.judgeProvider);
    this.connection.set({
      cadeModel: cadeModelOf(settings),
      ready: this.canUse(settings.provider),
      canonReady,
    });
    this.connectedModels.set(connectedModelsOf(settings, (provider) => this.canUse(provider)));
    const canon = canonReady ? judgeModelOf(settings) : null;
    if (JSON.stringify(canon) !== JSON.stringify(this.canonModel.get())) this.canonModel.set(canon);
  }

  private change(change: Partial<SettingsWork>): void {
    this.workCell.update((work) => ({ ...work, ...change }));
  }
}
