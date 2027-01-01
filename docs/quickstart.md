# Quickstart

[← Back to the README](../README.md)

OpenReturn is a desktop app. There is no installer yet, so you run it from a copy of the repository. It runs on macOS. It also builds and passes its tests on Linux. Windows is not tested yet.

You need:

- Node.js 24 or later
- [Rust](https://rustup.rs)
- On macOS, the Xcode command line tools: `xcode-select --install`. On Linux, [Tauri's system packages](https://v2.tauri.app/start/prerequisites/#linux).
- A model: a Google Gemini API key (default), an Anthropic or OpenAI API key, or an [Ollama](https://ollama.com) server with Gemma 4 31B

## 1. Install

```bash
git clone https://github.com/captaincole/OpenReturn.git
cd OpenReturn
npm install
npm --prefix desktop install
npm run corpus -- fetch    # the IRS and FTB library, about 500 MB
```

## 2. Run or build the app

For local development (isolated empty data folder, skips first-run setup unless `-- --setup` is passed):

```bash
npm run sandbox
```

To build the production app:

```bash
npm --prefix desktop run tauri:build
```

The first build compiles the Rust kernel, which takes a few minutes. Later builds take seconds.

## 3. Connect a model

In a production build (or `npm run sandbox -- --setup`), the app asks for a model on its first screen.

- **Google (Gemini), Anthropic, or OpenAI:** paste your key and choose whether to save it in a private local file (`keys.json`, readable only by your user) or keep it in memory for that session only. You can also launch with `GOOGLE_GENERATIVE_AI_API_KEY` (e.g. via 1Password `op run`) so no key is written to disk.
- **Ollama:** run `ollama pull gemma4:31b`, then choose Ollama and enter that model name.

Your facts and documents go to the model you choose. With Ollama on your own computer, nothing leaves it. We tested the desktop app from a W-2 to finished forms with Claude Haiku 5.5, and not yet with a local model.

## Explore

![A return in the desktop app: Cade has read a W-2, and a card asks for the next one](../static/screenshots/desktop-chat.png)

- **Start a 2025 return**, then give Cade a W-2.
- **Ask the Tax Code** a question, and check the quotes under the answer.
- **Look at the demo user.** Click your name at the bottom left and choose Alex Morales, a made-up taxpayer with a finished return.

## Better search

- `ollama pull embeddinggemma-2` lets search find passages by meaning. Without it, search uses keywords only.
- `npm run corpus -- law fetch` adds the law itself: the Internal Revenue Code, the Treasury regulations and California's tax code (about 1 GB). Canon reads it when the instructions conflict or do not settle a question.

## Your data

Your returns, conversations and documents are in one folder on your computer, outside the code:

| System | Folder |
| --- | --- |
| Mac | `~/Library/Application Support/org.openreturn.desktop/` |
| Linux | `~/.local/share/org.openreturn.desktop/` |
| Windows (not tested) | `%APPDATA%\org.openreturn.desktop\` |

So you can update or delete your copy of the repository and keep your returns. To start over, close the app and delete that folder. **Settings** can export a backup of the database.
