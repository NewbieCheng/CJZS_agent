import { WebSocketServer, WebSocket } from "ws";
import {
  resolveRequest,
  peekRequest,
  clearConnection,
  trackRequest,
  isTerminalOutbound,
} from "./tools/request-tracker";
import type { AgentInboundMessage, AgentOutboundMessage } from "./types";

export type LogEntry = {
  time: string;
  level: "info" | "warn" | "error";
  msg: string;
};

export class CjzsAgentServer {
  private wss: WebSocketServer | null = null;
  private extensionWs: WebSocket | null = null;
  private toolCount = 0;
  private logs: LogEntry[] = [];
  private _port: number;

  get port() {
    return this._port;
  }

  constructor(port = 8766) {
    this._port = port;
  }

  private log(level: LogEntry["level"], msg: string) {
    const entry: LogEntry = { time: new Date().toLocaleTimeString(), level, msg };
    this.logs.push(entry);
    if (this.logs.length > 200) this.logs.shift();
    if (level === "error") console.error(`[cjzs-agent] ${msg}`);
    else console.log(`[cjzs-agent] ${msg}`);
  }

  start(): Promise<number> {
    return new Promise((resolve, reject) => {
      if (this.wss) {
        resolve(this._port);
        return;
      }
      this.wss = new WebSocketServer({ port: this._port });
      this.wss.on("listening", () => {
        this.log("info", `WebSocket 服务端已启动: ws://localhost:${this._port}`);
        resolve(this._port);
      });
      this.wss.on("connection", (ws) => this.handleConnection(ws));
      this.wss.on("error", (err) => {
        this.log("error", `服务端错误: ${err.message}`);
        reject(err);
      });
    });
  }

  private sendToExtension(data: unknown): boolean {
    if (this.extensionWs && this.extensionWs.readyState === WebSocket.OPEN) {
      this.extensionWs.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  private forwardToExtension(toolWs: WebSocket, msg: AgentInboundMessage): void {
    trackRequest(msg.requestId, toolWs);
    if (!this.sendToExtension({ message: msg })) {
      resolveRequest(msg.requestId);
      toolWs.send(
        JSON.stringify({
          message: {
            type: "ERROR",
            requestId: msg.requestId,
            error: "采集助手插件未连接，请在扩展设置中开启本地 Agent 并打开侧边栏。",
          } satisfies AgentOutboundMessage,
        })
      );
    }
  }

  private handleExtensionMessage(data: AgentOutboundMessage): void {
    // SEARCH_PROGRESS 仅转发，不能 resolveRequest，否则 CLI 收不到最终 SEARCH_RESULT
    const targetWs = isTerminalOutbound(data.type)
      ? resolveRequest(data.requestId)
      : peekRequest(data.requestId);
    if (targetWs && targetWs.readyState === WebSocket.OPEN) {
      targetWs.send(JSON.stringify({ message: data }));
    }
  }

  private handleConnection(ws: WebSocket): void {
    let role: "extension" | "tool" | "unknown" = "unknown";

    ws.on("message", (raw: Buffer) => {
      let data: any;
      try {
        data = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (data.type === "ping") {
        ws.send(JSON.stringify({ type: "pong" }));
        return;
      }

      if (role === "unknown") {
        if (data.from === "extension") {
          role = "extension";
          this.extensionWs = ws;
          this.log("info", "Extension 已连接");
          return;
        }
        if (data.from === "tool") {
          role = "tool";
          this.toolCount++;
          this.log("info", "CLI 客户端已连接");
          if (data.message) this.forwardToExtension(ws, data.message as AgentInboundMessage);
          return;
        }
      }

      if (role === "extension" && data.message) {
        this.handleExtensionMessage(data.message as AgentOutboundMessage);
      } else if (role === "tool" && data.message) {
        this.forwardToExtension(ws, data.message as AgentInboundMessage);
      }
    });

    ws.on("close", () => {
      if (role === "extension") {
        this.extensionWs = null;
        this.log("info", "Extension 已断开");
      } else if (role === "tool") {
        this.toolCount = Math.max(0, this.toolCount - 1);
        this.log("info", "CLI 客户端已断开");
        clearConnection(ws);
      }
    });

    ws.on("error", (err) => {
      this.log("error", `WebSocket 错误: ${err.message}`);
    });
  }
}
