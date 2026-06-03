---
name: cjzs-collector
description: >-
  通过 CLI 调用「不加班采集助手」Chrome 扩展，在抖音/小红书按关键词采集并导出 Excel、下载图片。
  使用场景：采集助手、cjzs、抖音/小红书关键词搜索、社媒数据采集、导出 Excel。
  默认 RPA 模式；用户明确要求 api/静默时才用 api。采集后默认保存 Excel 并下载图片。
---

# 不加班采集助手 CLI 采集

## 前置条件（每次采集前确认）

1. 本地 Agent：`npm install && npm run build && npm start`（在 Agent 根目录；默认 `ws://localhost:8766`）。公开仓克隆后为仓库根目录；私有扩展仓为 `cjzs-local-agent/` 子目录。
2. Chrome 扩展 **Agent Switch 已开启**且 **已连接**
3. **侧边栏已打开**（点击扩展图标）
4. 目标平台已在浏览器 **登录**

## 采集模式

| 用户意图 | CLI 参数 |
|----------|----------|
| 默认、要看进度、跳转搜索页 | 不传 `--mode` 或 `--mode rpa` |
| api、接口、静默、不跳转页面 | `--mode api` |

## 推荐流程

在 **Agent 根目录**下执行（公开仓 [CJZS_agent](https://github.com/NewbieCheng/CJZS_agent) 克隆后的根目录，或私有仓的 `cjzs-local-agent/`）：

```bash
# 1. 检查登录
node dist/cli.js check-auth --platform xiaohongshu

# 2. 采集（默认 RPA + Excel + 下载图片）
node dist/cli.js search --platform xiaohongshu --keyword "健身" --limit 20 --mode rpa
```

多关键词：

```bash
node dist/cli.js search --platform xiaohongshu --keywords "健身,护肤" --limit 10
```

## 导出行为（默认）

| 步骤 | 说明 |
|------|------|
| Excel | `./cjzs-exports/{platform}_{关键词}_{北京时间YYYYMMDD-HHmmss}.xlsx` |
| 字段 | 默认 `--export full`，复用扩展原生 Excel 导出（中文列名、完整 27 列） |
| 图片/视频 | 同目录下 `{basename}/images/`、`attachments/` |
| 仅 JSON | 加 `--no-excel`（stdout 含 records） |
| 不下载媒体 | 加 `--no-download-images` |

## 常用参数

| 参数 | 默认 | 说明 |
|------|------|------|
| `--platform` | — | `douyin` 或 `xiaohongshu` |
| `--keyword` / `--keywords` | — | 单关键词或逗号分隔 |
| `--limit` | 20 | 每关键词条数 |
| `--mode` | `rpa` | `rpa` 或 `api` |
| `--export` | `full` | `full` 全字段（小红书 27 列）；`summary` 精简 |
| `--output` / `-o` | `./cjzs-exports` | 导出目录 |

### 小红书搜索筛选

| 参数 | 默认 | 可选值 |
|------|------|--------|
| `--note-type` | `0` | `0` 不限 · `1` 视频 · `2` 图文 |
| `--sort` | `general` | `general` 综合 · `time_descending` 最新 · `popularity_descending` 最多点赞 · `comment_descending` 最多评论 · `collect_descending` 最多收藏 |
| `--filter-note-time` | `不限` | `不限` · `一天内` · `一周内` · `半年内` |
| `--filter-note-range` | `不限` | `不限` · `已看过` · `未看过` · `已关注` |

### 抖音搜索筛选

| 参数 | 默认 | 可选值 |
|------|------|--------|
| `--content-type` | `0` | `0` 不限 · `1` 视频 · `2` 图文 |
| `--sort-type` | `0` | `0` 综合 · `1` 最多点赞 · `2` 最新发布 |
| `--publish-time` | `0` | `0` 不限 · `1` 一天内 · `7` 一周内 · `180` 半年内 |
| `--filter-duration` | 空 | 空不限 · `0-1` · `1-5` · `5-10000` |
| `--search-range` | `0` | `0` 不限 · `1` 最近看过 · `2` 还未看过 · `3` 关注的人 |

默认 `--export full` 时采集字段与侧边栏「可添加列」**全选**一致（小红书 27 项，含笔记详情+博主详情）。

完整参数见 [cli-reference.md](cli-reference.md)。

## 示例 Prompt

> 用 cjzs 在小红书 RPA 搜索「健身」20 条，导出 Excel 并下载图片

> 检查抖音是否登录，api 模式搜索「创业」每个 10 条，不要下载图片

> 小红书静默搜索「护肤」5 条（api + 仅 Excel）

对应命令：

```bash
# 小红书：综合排序 + 半年内 + 全字段
node dist/cli.js search --platform xiaohongshu --keyword "健身" --limit 20 \
  --sort popularity_descending --filter-note-time 半年内

# 抖音：视频 + 最多点赞 + 一周内
node dist/cli.js search --platform douyin --keyword "创业" --limit 10 \
  --content-type 1 --sort-type 1 --publish-time 7 --mode api --no-download-images
```

## 故障排查

| 现象 | 处理 |
|------|------|
| WebSocket 连接失败 | `npm start`；扩展开启 Agent |
| 请打开侧边栏 | 点击扩展图标打开 sidepanel |
| 平台未登录 | 浏览器打开平台并登录后重试 `check-auth` |
| 采集任务失败 | 确认 VIP 已开通对应平台 |
| 图片下载失败 | 查看 `{basename}/download-errors.log`（部分 CDN 需浏览器环境） |
