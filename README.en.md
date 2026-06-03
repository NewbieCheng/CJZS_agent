# CJZS Agent · 不加班采集助手

**Language | 语言：** [English](README.en.md) · [简体中文](README.md)

This repository ships the **local Agent** (WebSocket + CLI) and **cjzs-collector** Cursor Skill for the **不加班采集助手** Chrome extension. Use it from AI tools to run Douyin / Xiaohongshu keyword collection, Excel export, and media download.

> Download the **release** Chrome extension (`cjzs-chrome-extension-v*-release.zip`, obfuscated build) from **[Releases](https://github.com/NewbieCheng/CJZS_agent/releases)**.

---

## What's in this repo

| Path | Description |
|------|-------------|
| `src/` | Agent source (TypeScript) |
| `skills/cjzs-collector/` | Cursor Skill + CLI reference |
| `docs/integration.zh.md` | Integration guide (Chinese) |
| `docs/integration.en.md` | Integration guide (English) |

---

## Quick start

### 1. Install the Chrome extension

1. Open [Releases](https://github.com/NewbieCheng/CJZS_agent/releases) and download **`cjzs-chrome-extension-v*-release.zip`** (release build, not the dev package).
2. Unzip, open `chrome://extensions`, enable Developer mode, **Load unpacked**.
3. Activate with your **CJZS-** license key and **log in** to target platforms in the browser.

### 2. Start the local Agent

**Option A — from source**

```bash
npm ci
npm run build
npm start
```

You should see `WebSocket server` on `ws://localhost:8766`.

**Option B — prebuilt binaries**

Download from [Releases](https://github.com/NewbieCheng/CJZS_agent/releases):

| Asset | Platform |
|-------|----------|
| `cjzs-agent-win.exe` | Windows |
| `cjzs-agent-macos-*` | macOS (Intel / Apple Silicon) |
| `cjzs-agent-linux` | Linux |

### 3. Connect in the extension

1. Open **Local Agent** in options or sidepanel; set `ws://localhost:8766` (default).
2. Turn on **Agent Switch** until status is **Connected**.
3. **Keep the sidepanel open** while collecting.

Custom port: `CJZS_PORT=9000 npm start`

### 4. Install the Cursor Skill

Copy `skills/cjzs-collector/` into your Cursor skills folder, or unzip `cjzs-collector-skill.zip` from Releases.

Example prompt:

```text
Follow skills/cjzs-collector/SKILL.md and collect 20 Xiaohongshu posts for keyword "fitness" via CJZS CLI with RPA and Excel export.
```

---

## CLI examples

```bash
node dist/cli.js list-platforms
node dist/cli.js check-auth --platform xiaohongshu
node dist/cli.js search --platform xiaohongshu --keyword "fitness" --limit 20 --mode rpa
```

See [skills/cjzs-collector/cli-reference.md](skills/cjzs-collector/cli-reference.md) for all flags.

---

## Release assets

| File | Description |
|------|-------------|
| `cjzs-chrome-extension-v*-release.zip` | **Release extension** (opaque chunk names + obfuscation) |
| `cjzs-agent-win.exe` / macOS / Linux | Agent binaries |
| `cjzs-collector-skill.zip` | Cursor Skill archive |

---

## Architecture

```
Cursor / Codex (Skill)
  → node dist/cli.js search ...
  → ws://localhost:8766 (this Agent)
  → Chrome extension background / sidepanel
  → Excel + media written locally
```

---

## More docs

- Chinese: [docs/integration.zh.md](docs/integration.zh.md)
- English: [docs/integration.en.md](docs/integration.en.md)

---

## License note

The extension requires a valid activation key; this repo only publishes Agent + Skill sources for self-build and AI integration.
