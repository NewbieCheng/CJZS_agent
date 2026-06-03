import type WebSocket from "ws";

const pendingRequests = new Map<string, WebSocket>();

export function trackRequest(requestId: string, ws: WebSocket): void {
  pendingRequests.set(requestId, ws);
}

export function peekRequest(requestId: string): WebSocket | undefined {
  return pendingRequests.get(requestId);
}

export function resolveRequest(requestId: string): WebSocket | undefined {
  const ws = pendingRequests.get(requestId);
  if (ws) pendingRequests.delete(requestId);
  return ws;
}

const TERMINAL_OUTBOUND = new Set([
  "SEARCH_RESULT",
  "ERROR",
  "PLATFORM_LIST",
  "AUTH_CHECK_RESULT",
]);

export function isTerminalOutbound(type: string): boolean {
  return TERMINAL_OUTBOUND.has(type);
}

export function clearConnection(ws: WebSocket): void {
  for (const [requestId, conn] of pendingRequests) {
    if (conn === ws) pendingRequests.delete(requestId);
  }
}
