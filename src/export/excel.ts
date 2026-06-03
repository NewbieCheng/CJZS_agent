import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";

import { getKeywordFieldKeys, orderRecordsByFieldKeys } from "./field-keys";

const BEIJING_TZ = "Asia/Shanghai";

export function sanitizeFilenamePart(s: string): string {
  return s.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || "keyword";
}

/** 北京时间 YYYYMMDD-HHmmss，用于 Excel / 媒体目录命名 */
export function beijingTimestamp(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BEIJING_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}${get("month")}${get("day")}-${get("hour")}${get("minute")}${get("second")}`;
}

export function buildExcelBasename(platform: string, keywords: string[]): string {
  const kw = keywords.map(sanitizeFilenamePart).join("-");
  return `${platform}_${kw}_${beijingTimestamp()}`;
}

export function writeRecordsToExcel(
  records: Record<string, unknown>[],
  outputDir: string,
  basename: string,
  platform?: string
): string {
  fs.mkdirSync(outputDir, { recursive: true });
  const filePath = path.join(outputDir, `${basename}.xlsx`);

  if (!records.length) {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["无数据"]]), "data");
    XLSX.writeFile(wb, filePath);
    return filePath;
  }

  const keys = platform ? getKeywordFieldKeys(platform) : [];
  const { records: ordered, columns } = keys.length
    ? orderRecordsByFieldKeys(records, keys, true)
    : { records, columns: Object.keys(records[0]) };

  const header = columns.length ? [columns] : [];
  const rows = ordered.map((row) => columns.map((col) => row[col] ?? null));
  const sheet = XLSX.utils.aoa_to_sheet([...header, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "data");
  XLSX.writeFile(wb, filePath);
  return filePath;
}
