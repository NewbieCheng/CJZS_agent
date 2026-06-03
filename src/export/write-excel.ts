import fs from "node:fs";
import path from "node:path";

/** 写入扩展侧原生导出的 Excel（base64） */
export function writeNativeExcel(
  excel: { excelBase64?: string; filename?: string; columnCount?: number },
  outputDir: string,
  basename: string
): string {
  if (!excel?.excelBase64) {
    throw new Error("扩展未返回 Excel 数据");
  }
  fs.mkdirSync(outputDir, { recursive: true });
  const filePath = path.join(outputDir, `${basename}.xlsx`);
  fs.writeFileSync(filePath, Buffer.from(excel.excelBase64, "base64"));
  return filePath;
}
