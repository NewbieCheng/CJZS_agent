import WebSocket from "ws";
import type { AgentInboundMessage, AgentOutboundMessage } from "./types";

const WS_URL = process.env.CJZS_WS_URL || "ws://localhost:8766";

export type WsClientOptions = {
  timeoutMs?: number;
  onProgress?: (msg: AgentOutboundMessage) => void;
};

export function sendAgentRequest(
  message: AgentInboundMessage,
  options: WsClientOptions = {}
): Promise<AgentOutboundMessage> {
  const { timeoutMs = 600000, onProgress } = options;

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_URL);
    let handshakeDone = false;

    const timer = setTimeout(() => {
      ws.close();
      reject(new Error("请求超时，请确认 Agent 已启动、扩展已连接且侧边栏已打开"));
    }, timeoutMs);

    ws.on("open", () => {
      ws.send(JSON.stringify({ from: "tool" }));
      ws.send(JSON.stringify({ from: "tool", message }));
      handshakeDone = true;
    });

    ws.on("message", (raw) => {
      let data: { message?: AgentOutboundMessage };
      try {
        data = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!data.message) return;

      if (data.message.type === "SEARCH_PROGRESS") {
        onProgress?.(data.message);
        return;
      }

      clearTimeout(timer);
      ws.close();
      resolve(data.message);
    });

    ws.on("error", (e) => {
      clearTimeout(timer);
      reject(new Error(`WebSocket 连接失败: ${e.message}。请运行 npm start 并开启扩展 Agent`));
    });

    ws.on("close", () => {
      if (!handshakeDone) {
        clearTimeout(timer);
        reject(new Error("WebSocket 连接已关闭"));
      }
    });
  });
}
