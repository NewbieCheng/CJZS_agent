/** 采集助手 Agent WebSocket 协议（与扩展侧 03g-cjzs-agent-protocol.js 对称） */

export type CollectMode = "api" | "rpa";
export type ExportMode = "full" | "summary";

export interface SearchKeywordPayload {
  platform: "douyin" | "xiaohongshu";
  keywords: string[];
  limit?: number;
  mode?: CollectMode;
  export?: ExportMode;
  /** 抖音：内容形式 0不限 1视频 2图文 */
  content_type?: string;
  /** 抖音：0综合 1最多点赞 2最新发布 */
  sort_type?: string;
  /** 抖音：0不限 1一天内 7一周内 180半年内 */
  publish_time?: string;
  /** 抖音：空不限 0-1 1-5 5-10000 */
  filter_duration?: string;
  /** 抖音：0不限 1最近看过 2还未看过 3关注的人 */
  search_range?: string;
  useVideoTab?: boolean;
  /** 小红书：0不限 1视频 2图文 */
  note_type?: number;
  /** 小红书：general|time_descending|popularity_descending|comment_descending|collect_descending */
  sort?: string;
  /** 小红书：不限|一天内|一周内|半年内 */
  filter_note_time?: string;
  /** 小红书：不限|已看过|未看过|已关注 */
  filter_note_range?: string;
}

export interface AgentInboundMessage {
  type: "SEARCH_KEYWORD" | "LIST_PLATFORMS" | "CHECK_AUTH";
  requestId: string;
  payload?: SearchKeywordPayload;
  platformCode?: string;
}

export interface AgentOutboundMessage {
  type: "SEARCH_RESULT" | "SEARCH_PROGRESS" | "PLATFORM_LIST" | "AUTH_CHECK_RESULT" | "ERROR";
  requestId: string;
  completed?: number;
  total?: number;
  status?: string;
  taskName?: string;
  keyword?: string;
  records?: Record<string, unknown>[];
  excel?: {
    excelBase64?: string;
    filename?: string;
    columnCount?: number;
    rowCount?: number;
    columns?: string[];
  } | null;
  meta?: {
    platform?: string;
    mode?: CollectMode;
    export?: ExportMode;
    keywords?: string[];
    total?: number;
    fieldCount?: number;
    rowCount?: number;
  };
  platforms?: Array<{
    code: string;
    name: string;
    authed: boolean;
    username?: string;
  }>;
  platformCode?: string;
  ok?: boolean;
  username?: string;
  error?: string;
}
