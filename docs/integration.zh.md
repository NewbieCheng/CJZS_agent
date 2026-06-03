# 采集助手本地 Agent / CLI 集成指南

**语言 | Language：** [简体中文](integration.zh.md) · [English](integration.en.md)

外部 AI（Cursor 等）通过 **CLI** 调用采集助手，完成抖音 / 小红书关键词搜索，并自动导出 Excel、下载图片/附件。

## Cursor Skill

- 本仓库：`skills/cjzs-collector/SKILL.md`
- CLI 参数：`skills/cjzs-collector/cli-reference.md`

## 架构

```
Cursor Agent (Skill)
  → node dist/cli.js search ...
  → ws://localhost:8766
  → 本仓库 Agent（WebSocket）
  → Chrome 扩展 Background
  → 侧边栏 runTask 采集
  → CLI 写 Excel + 下载媒体
```

Cookie 与登录态仅在浏览器；CLI 不接触账号密码。

## 启动 Agent

```bash
npm ci && npm run build && npm start
```

自定义端口：`CJZS_PORT=9000 npm start`

## 扩展侧

1. 安装 [Releases](https://github.com/NewbieCheng/CJZS_agent/releases) 中的 **`cjzs-chrome-extension-v*-release.zip`**
2. 选项页 / 侧边栏开启 **本地 Agent**，地址 `ws://localhost:8766`
3. **Agent Switch 已连接**，**侧边栏保持打开**

## CLI 示例

```bash
node dist/cli.js check-auth --platform xiaohongshu
node dist/cli.js search --platform xiaohongshu --keyword "健身" --limit 20 --mode rpa
```

## 故障排查

| 现象 | 处理 |
|------|------|
| WebSocket 失败 | 确认 `npm start` 与扩展 Agent 已开启 |
| 请打开侧边栏 | 点击扩展图标打开 sidepanel |
| 平台未登录 | 浏览器登录后重试 `check-auth` |
