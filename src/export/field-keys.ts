/** 与 chunks/03g-cjzs-agent-protocol.js 中 fieldOptions.keys 保持一致 */

export const XHS_KEYWORD_FIELD_KEYS = [
  "note_id", "url", "type", "title", "content", "tag_list",
  "liked_count", "collected_count", "comment_count", "share_count",
  "create_date", "create_time", "update_time", "ip_location",
  "user.user_id", "user.url", "user.nickname", "user.red_id",
  "user.fans_count", "user.interaction_count", "user.desc",
  "image_count", "note_cover", "image_urls", "duration",
  "video_play_url", "search_keywords",
] as const;

export const DOUYIN_KEYWORD_FIELD_KEYS = [
  "aweme_id", "url", "media_type", "desc", "topics",
  "digg_count", "collect_count", "comment_count", "share_count",
  "create_time", "duration",
  "author.uid", "author.url", "author.nickname", "author.follower_count",
  "author.unique_id", "author.signature", "author.total_favorited",
  "suggest_words", "mix_name", "mv_name",
  "video_cover", "video_play_url", "music_url", "image_count", "image_urls",
  "anchor_info.tag", "anchor_info.title", "anchor_info.price",
  "anchor_info.goods_source", "anchor_info.sales", "anchor_info.app_desc",
  "search_keywords",
] as const;

export function getKeywordFieldKeys(platform: string): readonly string[] {
  return platform === "xiaohongshu" ? XHS_KEYWORD_FIELD_KEYS : DOUYIN_KEYWORD_FIELD_KEYS;
}

function isEmptyValue(v: unknown): boolean {
  if (v == null || v === "") return true;
  if (Array.isArray(v) && v.length === 0) return true;
  return false;
}

/** 按 fieldOptions.keys 顺序排列字段；skipEmpty 时跳过全空列 */
export function orderRecordsByFieldKeys(
  records: Record<string, unknown>[],
  keys: readonly string[],
  skipEmpty = true
): { records: Record<string, unknown>[]; columns: string[] } {
  if (!records.length) return { records: [], columns: [] };

  let columns = [...keys];
  if (skipEmpty) {
    columns = columns.filter((key) =>
      records.some((row) => !isEmptyValue(row[key]))
    );
  }

  const extraKeys = new Set<string>();
  for (const row of records) {
    for (const k of Object.keys(row)) {
      if (!keys.includes(k)) extraKeys.add(k);
    }
  }
  columns = [...columns, ...extraKeys];

  const ordered = records.map((row) => {
    const out: Record<string, unknown> = {};
    for (const key of columns) {
      if (key in row) out[key] = row[key];
    }
    return out;
  });

  return { records: ordered, columns };
}
