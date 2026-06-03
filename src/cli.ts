#!/usr/bin/env node
/** CJZS 采集 CLI — 通过 WebSocket 调用扩展，支持 Excel 导出与媒体下载 */

import path from "node:path";
import { sendAgentRequest } from "./ws-client";
import { buildExcelBasename, writeRecordsToExcel } from "./export/excel";
import { writeNativeExcel } from "./export/write-excel";
import { downloadMedia } from "./export/media";
import type { AgentOutboundMessage, CollectMode, ExportMode, SearchKeywordPayload } from "./types";

const args = process.argv.slice(2);
const cmd = args[0];

type ParsedArgs = Record<string, string | boolean>;

function usage(): void {
  console.log(`cjzs-local-agent CLI

用法:
  node dist/cli.js list-platforms
  node dist/cli.js check-auth --platform douyin|xiaohongshu
  node dist/cli.js search --platform xiaohongshu --keyword "健身" [选项...]

通用选项:
  --keywords "A,B"     多关键词（逗号分隔）
  --limit 20           每关键词条数
  --mode rpa|api       默认 rpa
  --output ./cjzs-exports
  --export full|summary  默认 full（全字段 27 列）
  --no-excel           仅 JSON
  --no-download-images 跳过媒体下载
  --skip-auth-check

小红书 (--platform xiaohongshu):
  --note-type 0|1|2           笔记类型：不限|视频|图文（默认 0）
  --sort general              排序：general|time_descending|popularity_descending|comment_descending|collect_descending
  --filter-note-time 不限       发布时间：不限|一天内|一周内|半年内
  --filter-note-range 不限      搜索范围：不限|已看过|未看过|已关注

抖音 (--platform douyin):
  --content-type 0|1|2        内容形式：不限|视频|图文（默认 0）
  --sort-type 0|1|2           排序：0综合 1最多点赞 2最新发布
  --publish-time 0|1|7|180    发布时间：0不限 1一天内 7一周内 180半年内
  --filter-duration           时长：空不限 0-1 1-5 5-10000
  --search-range 0|1|2|3      搜索范围：0不限 1最近看过 2还未看过 3关注的人
  --no-video-tab              禁用视频 Tab 搜索（默认开启）

环境变量: CJZS_WS_URL (默认 ws://localhost:8766)`);
}

function parseArgs(argv: string[]): ParsedArgs {
  const out: ParsedArgs = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--no-excel") {
      out.excel = false;
      continue;
    }
    if (a === "--no-download-images") {
      out.downloadImages = false;
      continue;
    }
    if (a === "--skip-auth-check") {
      out.skipAuthCheck = true;
      continue;
    }
    if (a === "--no-video-tab") {
      out.useVideoTab = false;
      continue;
    }
    if (a.startsWith("--") && argv[i + 1] && !argv[i + 1].startsWith("--")) {
      out[a.slice(2)] = argv[++i];
    } else if (a.startsWith("--")) {
      out[a.slice(2)] = true;
    }
  }
  return out;
}

function logProgress(msg: AgentOutboundMessage): void {
  if (msg.type !== "SEARCH_PROGRESS") return;
  console.error(
    `[progress] ${msg.completed ?? 0}/${msg.total ?? 0} ${msg.status ?? ""} ${msg.taskName ?? ""}`
  );
}

function parseKeywords(opts: ParsedArgs): string[] {
  if (typeof opts.keywords === "string") {
    return opts.keywords.split(",").map((k) => k.trim()).filter(Boolean);
  }
  if (typeof opts.keyword === "string" && opts.keyword.trim()) {
    return [opts.keyword.trim()];
  }
  return ["测试"];
}

function buildSearchPayload(platform: string, opts: ParsedArgs): SearchKeywordPayload {
  const exportMode: ExportMode = opts.export === "summary" ? "summary" : "full";
  const payload: SearchKeywordPayload = {
    platform: platform as "douyin" | "xiaohongshu",
    keywords: parseKeywords(opts),
    limit: parseInt(String(opts.limit || "20"), 10),
    mode: opts.mode === "api" ? "api" : "rpa",
    export: exportMode,
  };

  if (platform === "xiaohongshu") {
    if (opts["note-type"] !== undefined) payload.note_type = parseInt(String(opts["note-type"]), 10);
    if (typeof opts.sort === "string") payload.sort = opts.sort;
    if (typeof opts["filter-note-time"] === "string") payload.filter_note_time = opts["filter-note-time"];
    if (typeof opts["filter-note-range"] === "string") payload.filter_note_range = opts["filter-note-range"];
  }

  if (platform === "douyin") {
    if (typeof opts["content-type"] === "string") payload.content_type = opts["content-type"];
    if (typeof opts["sort-type"] === "string") payload.sort_type = opts["sort-type"];
    if (typeof opts["publish-time"] === "string") payload.publish_time = opts["publish-time"];
    if (typeof opts["filter-duration"] === "string") payload.filter_duration = opts["filter-duration"];
    if (typeof opts["search-range"] === "string") payload.search_range = opts["search-range"];
    payload.useVideoTab = opts.useVideoTab !== false;
  }

  return payload;
}

async function cmdListPlatforms(): Promise<void> {
  const requestId = `cli-list-${Date.now()}`;
  const msg = await sendAgentRequest({ type: "LIST_PLATFORMS", requestId });
  console.log(JSON.stringify(msg, null, 2));
  if (msg.type === "ERROR") process.exit(1);
}

async function cmdCheckAuth(opts: ParsedArgs): Promise<void> {
  const platform = String(opts.platform || "douyin");
  const requestId = `cli-auth-${Date.now()}`;
  const msg = await sendAgentRequest({
    type: "CHECK_AUTH",
    requestId,
    platformCode: platform,
  });
  console.log(JSON.stringify(msg, null, 2));
  if (msg.type === "ERROR" || (msg.type === "AUTH_CHECK_RESULT" && !msg.ok)) process.exit(1);
}

async function cmdSearch(opts: ParsedArgs): Promise<void> {
  const platform = String(opts.platform || "douyin");
  const searchPayload = buildSearchPayload(platform, opts);
  const outputDir = path.resolve(String(opts.output || opts.o || "./cjzs-exports"));
  const writeExcel = opts.excel !== false;
  const downloadImages = opts.downloadImages !== false;

  if (!opts.skipAuthCheck) {
    const authId = `cli-auth-${Date.now()}`;
    const auth = await sendAgentRequest({
      type: "CHECK_AUTH",
      requestId: authId,
      platformCode: platform,
    });
    if (auth.type === "AUTH_CHECK_RESULT" && !auth.ok) {
      console.error(`平台 ${platform} 未登录，请先在浏览器登录`);
      process.exit(1);
    }
    if (auth.type === "ERROR") {
      console.error(auth.error);
      process.exit(1);
    }
    console.error(`[auth] ${platform} 已登录${auth.username ? `: ${auth.username}` : ""}`);
  }

  const requestId = `cli-search-${Date.now()}`;
  const msg = await sendAgentRequest(
    { type: "SEARCH_KEYWORD", requestId, payload: searchPayload },
    { timeoutMs: 600000, onProgress: logProgress }
  );

  if (msg.type === "ERROR") {
    console.error(msg.error);
    process.exit(1);
  }

  if (msg.type !== "SEARCH_RESULT") {
    console.error("意外响应:", msg.type);
    process.exit(1);
  }

  const records = msg.records ?? [];
  const keywords = searchPayload.keywords ?? [];
  const basename = buildExcelBasename(platform, keywords);
  const result: Record<string, unknown> = {
    type: "SEARCH_RESULT",
    platform,
    mode: msg.meta?.mode ?? searchPayload.mode,
    export: msg.meta?.export ?? searchPayload.export,
    keywords,
    count: records.length,
    fieldCount: msg.meta?.fieldCount ?? (records[0] ? Object.keys(records[0]).length : 0),
    columnCount: msg.excel?.columnCount ?? msg.meta?.fieldCount,
    rowCount: msg.meta?.rowCount ?? records.length,
    outputDir,
    searchParams: searchPayload,
  };

  if (writeExcel) {
    let excelPath: string;
    if (msg.excel?.excelBase64) {
      excelPath = writeNativeExcel(msg.excel, outputDir, basename);
      result.excelSource = "extension";
      result.excelColumns = msg.excel.columns;
      console.error(
        `[excel] 扩展原生导出 ${msg.excel.columnCount ?? "?"} 列 → ${excelPath}`
      );
    } else {
      excelPath = writeRecordsToExcel(records, outputDir, basename, platform);
      result.excelSource = "cli-fallback";
      console.error(`[excel] CLI 回退导出 ${result.fieldCount} 列 → ${excelPath}`);
    }
    result.excel = excelPath;

    if (downloadImages && records.length) {
      const mediaBase = path.join(outputDir, basename);
      const { downloaded, errors } = await downloadMedia(platform, records, mediaBase);
      result.mediaDir = mediaBase;
      result.mediaDownloaded = downloaded;
      result.mediaErrors = errors.length;
      console.error(`[media] ${downloaded} 个文件 → ${mediaBase}`);
      if (errors.length) console.error(`[media] ${errors.length} 个失败，见 download-errors.log`);
    }
  }

  if (!writeExcel) {
    result.records = records;
  }

  console.log(JSON.stringify(result, null, 2));
}

async function main(): Promise<void> {
  if (!cmd || cmd === "--help" || cmd === "-h") {
    usage();
    process.exit(cmd ? 0 : 1);
  }

  const opts = parseArgs(args.slice(1));

  try {
    if (cmd === "list-platforms") await cmdListPlatforms();
    else if (cmd === "check-auth") await cmdCheckAuth(opts);
    else if (cmd === "search") await cmdSearch(opts);
    else {
      console.error(`未知命令: ${cmd}`);
      usage();
      process.exit(1);
    }
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}

main();
