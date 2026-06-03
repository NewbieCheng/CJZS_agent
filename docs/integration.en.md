# CJZS Local Agent / CLI Integration

**Language | 语言：** [English](integration.en.md) · [简体中文](integration.zh.md)

External AI tools (Cursor, etc.) drive the **不加班采集助手** Chrome extension via **CLI** for Douyin / Xiaohongshu keyword search, Excel export, and media download.

## Cursor Skill

- This repo: `skills/cjzs-collector/SKILL.md`
- CLI flags: `skills/cjzs-collector/cli-reference.md`

## Architecture

```
Cursor Agent (Skill)
  → node dist/cli.js search ...
  → ws://localhost:8766
  → Agent in this repo (WebSocket)
  → Chrome extension background
  → Sidepanel runTask
  → Excel + media on disk
```

Cookies stay in the browser; the CLI never handles passwords.

## Start the Agent

```bash
npm ci && npm run build && npm start
```

Custom port: `CJZS_PORT=9000 npm start`

## Extension setup

1. Install **`cjzs-chrome-extension-v*-release.zip`** from [Releases](https://github.com/NewbieCheng/CJZS_agent/releases)
2. Enable **Local Agent** at `ws://localhost:8766`
3. **Agent Switch connected**, **sidepanel open**

## CLI examples

```bash
node dist/cli.js check-auth --platform xiaohongshu
node dist/cli.js search --platform xiaohongshu --keyword "fitness" --limit 20 --mode rpa
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| WebSocket error | Run `npm start`; enable Agent in extension |
| Open sidepanel | Click extension icon |
| Not logged in | Log in on platform, rerun `check-auth` |
