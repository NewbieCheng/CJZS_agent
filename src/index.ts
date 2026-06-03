import { CjzsAgentServer } from "./server";

function parsePortFromUrl(url: string): number | null {
  try {
    const u = new URL(url);
    if (u.port) return parseInt(u.port, 10);
    return u.protocol === "wss:" ? 443 : 80;
  } catch {
    return null;
  }
}

const wsUrl = process.env.CJZS_WS_URL || "ws://localhost:8766";
const port =
  parseInt(process.env.CJZS_PORT || "", 10) ||
  parsePortFromUrl(wsUrl) ||
  8766;

const server = new CjzsAgentServer(port);

server.start().catch((err: Error) => {
  console.error("[cjzs-agent] 启动失败:", err.message);
  process.exit(1);
});
