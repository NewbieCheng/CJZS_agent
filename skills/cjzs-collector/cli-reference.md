# CJZS CLI 参考

## 启动 Agent 服务

```bash
cd cjzs-local-agent
npm install
npm run build
npm start
```

环境变量：

| 变量 | 默认 | 说明 |
|------|------|------|
| `CJZS_WS_URL` | `ws://localhost:8766` | WebSocket 地址 |
| `CJZS_PORT` | `8766` | 仅 `npm start` 时覆盖监听端口 |

## 命令

### list-platforms

列出支持平台及浏览器登录状态。

```bash
node dist/cli.js list-platforms
```

### check-auth

```bash
node dist/cli.js check-auth --platform douyin
node dist/cli.js check-auth --platform xiaohongshu
```

### search

关键词搜索采集。

```bash
node dist/cli.js search \
  --platform xiaohongshu \
  --keyword "健身" \
  --limit 20 \
  --mode rpa \
  --output ./cjzs-exports
```

| 参数 | 默认 | 说明 |
|------|------|------|
| `--platform` | `douyin` | `douyin` \| `xiaohongshu` |
| `--keyword` | `测试` | 单个关键词 |
| `--keywords` | — | 逗号分隔，优先于 `--keyword` |
| `--limit` | `20` | 每关键词条数，1–200 |
| `--mode` | `rpa` | `rpa`：跳转搜索页 + 进度；`api`：静默接口 |
| `--export` | `full` | `full` 全字段（小红书 27 列）；`summary` 精简 |
| `--output` / `-o` | `./cjzs-exports` | 导出根目录 |
| `--no-excel` | — | 不写 Excel，stdout 输出完整 records |
| `--no-download-images` | — | 跳过图片/视频下载 |
| `--skip-auth-check` | — | 跳过采集前登录检查（调试用） |

#### 小红书 `--platform xiaohongshu`

| 参数 | 默认 | 说明 |
|------|------|------|
| `--note-type` | `0` | `0` 不限 · `1` 视频 · `2` 图文 |
| `--sort` | `general` | `general` · `time_descending` · `popularity_descending` · `comment_descending` · `collect_descending` |
| `--filter-note-time` | `不限` | `不限` · `一天内` · `一周内` · `半年内` |
| `--filter-note-range` | `不限` | `不限` · `已看过` · `未看过` · `已关注` |

#### 抖音 `--platform douyin`

| 参数 | 默认 | 说明 |
|------|------|------|
| `--content-type` | `0` | `0` 不限 · `1` 视频 · `2` 图文 |
| `--sort-type` | `0` | `0` 综合 · `1` 最多点赞 · `2` 最新发布 |
| `--publish-time` | `0` | `0` 不限 · `1` 一天内 · `7` 一周内 · `180` 半年内 |
| `--filter-duration` | 空 | 空 · `0-1` · `1-5` · `5-10000` |
| `--search-range` | `0` | `0` 不限 · `1` 最近看过 · `2` 还未看过 · `3` 关注的人 |
| `--no-video-tab` | — | 禁用视频 Tab（默认开启） |

`--export full` 时字段与侧边栏「可添加列」全选一致，会额外请求笔记详情/博主详情接口以补全字段。

## 输出文件

- Excel：`{output}/{platform}_{关键词}_{北京时间YYYYMMDD-HHmmss}.xlsx`
- 媒体：`{output}/{platform}_{关键词}_{北京时间YYYYMMDD-HHmmss}/images/`、`.../attachments/`
- 下载失败：`.../download-errors.log`

## 进度

RPA 采集时进度输出到 **stderr**：

```
[progress] 5/20 processing Agent关键词搜索
```

## 成功 JSON（stdout）

```json
{
  "type": "SEARCH_RESULT",
  "platform": "xiaohongshu",
  "mode": "rpa",
  "export": "full",
  "keywords": ["健身"],
  "count": 20,
  "fieldCount": 27,
  "searchParams": { "sort": "general", "note_type": 0 },
  "outputDir": "...",
  "excel": ".../xiaohongshu_健身_20260602-143052.xlsx",
  "mediaDir": ".../xiaohongshu_健身_20260602-143052",
  "mediaDownloaded": 15,
  "mediaErrors": 2
}
```

## 故障排查

| 错误 | 原因 | 处理 |
|------|------|------|
| WebSocket 连接失败 | Agent 未启动 | `npm start` |
| 请求超时 | 侧边栏未开或任务卡住 | 打开侧边栏；检查平台页 |
| 平台未登录 | Cookie 失效 | 浏览器重新登录 |
| 未开通平台权限 | VIP | 选项页激活 |
| HTTP 403 下载 | CDN 防盗链 | 正常，见 download-errors.log |
