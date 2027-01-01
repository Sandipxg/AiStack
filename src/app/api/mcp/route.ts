import { handleMessage, PROTOCOL_VERSION } from "@/lib/mcp";

const MAX_BATCH_SIZE = 20;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version",
};

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers: CORS });
  }
  if (Array.isArray(body) && (body.length === 0 || body.length > MAX_BATCH_SIZE)) {
    const message = body.length === 0 ? "Invalid Request" : `Batch must contain at most ${MAX_BATCH_SIZE} messages`;
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message } }, {
      headers: { ...CORS, "Mcp-Protocol-Version": PROTOCOL_VERSION },
    });
  }
  const messages = Array.isArray(body) ? body : [body];
  const replies = (
    await Promise.all(messages.map(handleMessage))
  ).filter((r): r is object => r !== null);

  if (replies.length === 0) return new Response(null, { status: 202, headers: CORS });
  return Response.json(Array.isArray(body) ? replies : replies[0], {
    headers: { ...CORS, "Mcp-Protocol-Version": PROTOCOL_VERSION },
  });
}

/** This server does not push messages, so there is no SSE stream to open. */
export function GET() {
  return new Response("AiStack MCP: POST JSON-RPC messages to this URL.", { status: 405, headers: { ...CORS, Allow: "POST" } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
