# 不加班采集助手 · 本地 Agent

**语言 | Language：** [简体中文](README.md) · [English](README.en.md)

本仓库提供 **不加班采集助手** 的本地 Agent（WebSocket + CLI）与 Cursor **cjzs-collector** Skill，用于在 AI 工具中驱动 Chrome 扩展完成抖音 / 小红书关键词采集、导出 Excel、下载图片。

> Chrome 扩展安装包（发布版，已混淆与不透明 chunk 命名）请在 **[Releases](https://github.com/NewbieCheng/CJZS_agent/releases)** 下载 `cjzs-chrome-extension-v*-release.zip`。

---

## 仓库内容

| 路径 | 说明 |
|------|------|
| `src/` | Agent 源码（TypeScript） |
| `skills/cjzs-collector/` | Cursor Skill 与 CLI 参数说明 |
| `docs/integration.zh.md` | 集成指南（中文） |
| `docs/integration.en.md` | Integration guide (English) |

---

## 快速开始

### 1. 安装 Chrome 扩展

1. 打开 [Releases](https://github.com/NewbieCheng/CJZS_agent/releases)，下载 **`cjzs-chrome-extension-v*-release.zip`**（发布版，非开发包）。
2. 解压后打开 `chrome://extensions`，开启「开发者模式」，选择「加载已解压的扩展程序」。
3. 在扩展内完成 **激活码（CJZS-）** 验证，并在目标平台浏览器中 **登录**。

### 2. 启动本地 Agent

**方式 A — 源码运行**

```bash
npm ci
npm run build
npm start
```

看到 `WebSocket 服务端已启动: ws://localhost:8766` 即成功。

**方式 B — Release 预编译二进制**

从 [Releases](https://github.com/NewbieCheng/CJZS_agent/releases) 下载对应系统文件：

| 文件 | 平台 |
|------|------|
| `cjzs-agent-win.exe` | Windows |
| `cjzs-agent-macos-*` | macOS（Intel / Apple Silicon） |
| `cjzs-agent-linux` | Linux |

### 3. 扩展侧连接

1. 选项页或侧边栏打开 **本地 Agent**，填写 `ws://localhost:8766`（默认）。
2. 开启 **Agent Switch**，状态为 **已连接**。
3. **保持侧边栏打开**（采集任务由侧边栏执行）。

自定义端口：`CJZS_PORT=9000 npm start`

### 4. 安装 Cursor Skill

将 `skills/cjzs-collector/` 复制到 Cursor 的 skills 目录，或解压 Release 中的 `cjzs-collector-skill.zip`。

对 AI 示例：

```text
请按 skills/cjzs-collector/SKILL.md，用不加班采集助手在小红书 RPA 搜索「健身」20 条并导出 Excel。
```

---

## CLI 示例

```bash
node dist/cli.js list-platforms
node dist/cli.js check-auth --platform xiaohongshu
node dist/cli.js search --platform xiaohongshu --keyword "健身" --limit 20 --mode rpa
```

完整参数见 [skills/cjzs-collector/cli-reference.md](skills/cjzs-collector/cli-reference.md)。

---

## Release 资产说明

| 文件 | 说明 |
|------|------|
| `cjzs-chrome-extension-v*-release.zip` | **发布版扩展**（chunk 不透明命名 + 分级混淆，对外分发请用此包） |
| `cjzs-agent-win.exe` / `macos` / `linux` | 本地 Agent 可执行文件 |
| `cjzs-collector-skill.zip` | Cursor Skill 压缩包 |

---

## 架构简述

```
Cursor / Codex（Skill）
  → node dist/cli.js search ...
  → ws://localhost:8766（本仓库 Agent）
  → Chrome 扩展 Background / 侧边栏采集
  → CLI 写入 Excel 与媒体到本地
```

---

## 更多文档

- 中文集成说明：[docs/integration.zh.md](docs/integration.zh.md)
- English：[docs/integration.en.md](docs/integration.en.md)

---

## 许可与说明

扩展本体为商业/授权产品，需有效激活码；本仓库仅开源 Agent 与 Skill 相关代码，便于自行构建与 AI 集成。
