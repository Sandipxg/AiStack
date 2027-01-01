import { z } from "zod";
import {
  allResources,
  KINDS,
  getKind,
  getResource,
  primaryAction,
  search,
  withSite,
  type Kind,
  type Resource,
} from "@/content";
import { SITE } from "@/lib/utils";

/**
 * A small MCP server (Streamable HTTP, JSON responses, no sessions) over the
 * AiStack catalog. Agents can search, browse categories, read a resource and
 * get the exact install command or prompt text.
 */

export const PROTOCOL_VERSION = "2025-06-18";

const kindEnum = z.enum(["components", "prompts", "agents", "rules"]);

const TOOLS = [
  {
    name: "search",
    description:
      "Search AiStack for UI components, copy-ready prompts, subagents and agent rules (CLAUDE.md/AGENTS.md/Cursor). Returns slug, kind, category and a one-line summary for each match.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to match, e.g. 'approval card' or 'animated background'." },
        kind: { type: "string", enum: kindEnum.options, description: "Optional: limit to one kind." },
        limit: { type: "number", description: "Max results (default 10, max 20)." },
      },
      required: ["query"],
    },
    schema: z.object({ query: z.string().min(1), kind: kindEnum.optional(), limit: z.number().int().min(1).max(20).optional() }),
  },
  {
    name: "list_categories",
    description: "List every kind of resource on AiStack and its categories, with item counts.",
    inputSchema: { type: "object", properties: { kind: { type: "string", enum: kindEnum.options } } },
    schema: z.object({ kind: kindEnum.optional() }),
  },
  {
    name: "list_resources",
    description: "List up to 25 resources of one kind, optionally in one category (use list_categories for ids). Use `page` for more.",
    inputSchema: {
      type: "object",
      properties: { kind: { type: "string", enum: kindEnum.options }, category: { type: "string" }, page: { type: "number", description: "1-based page (25 per page, max 4 pages)." } },
      required: ["kind"],
    },
    schema: z.object({ kind: kindEnum, category: z.string().optional(), page: z.number().int().min(1).max(4).optional() }),
  },
  {
    name: "get_resource",
    description: "Full details for one resource: summary, tags, source, license, install command or prompt text.",
    inputSchema: {
      type: "object",
      properties: { kind: { type: "string", enum: kindEnum.options }, slug: { type: "string" } },
      required: ["kind", "slug"],
    },
    schema: z.object({ kind: kindEnum, slug: z.string() }),
  },
  {
    name: "get_install_command",
    description: "The exact shell command that installs a component, subagent or rules file.",
    inputSchema: {
      type: "object",
      properties: { kind: { type: "string", enum: ["components", "agents", "rules"] }, slug: { type: "string" } },
      required: ["kind", "slug"],
    },
    schema: z.object({ kind: z.enum(["components", "agents", "rules"]), slug: z.string() }),
  },
  {
    name: "get_prompt",
    description: "The full text of a copy-ready prompt, with its {{placeholders}} listed.",
    inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] },
    schema: z.object({ slug: z.string() }),
  },
] as const;

const brief = (r: Resource) => ({
  kind: r.kind,
  slug: r.slug,
  title: r.title,
  category: r.category,
  source: r.source,
  summary: r.summary,
  url: `${SITE.url}/${r.kind}/${r.slug}`,
});

function detail(r: Resource) {
  const base = { ...brief(r), tags: r.tags, upstream: r.url };
  switch (r.kind) {
    case "components":
      return r.html != null
        ? { ...base, html: r.html, css: r.cssCode, styling: "html+css" }
        : { ...base, install: withSite(r.install), alternatives: r.altInstalls, styling: r.styling };
    case "prompts":
      return { ...base, prompt: r.prompt, variables: r.variables, worksWith: r.worksWith };
    case "agents":
      return { ...base, file: `.claude/agents/${r.slug}.md`, content: r.content, tools: r.tools, model: r.model };
    case "rules":
      return { ...base, filename: r.filename, content: r.content };
  }
}

async function must(kind: Kind, slug: string): Promise<Resource> {
  const r = await getResource(kind, slug);
  if (!r) throw new ToolError(`No ${kind} item with slug "${slug}". Use search to find the right slug.`);
  return r;
}

class ToolError extends Error {}
class UnknownToolError extends Error {}

async function callTool(name: string, args: unknown): Promise<unknown> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) throw new UnknownToolError(`Unknown tool: ${name}`);
  const parsed = tool.schema.safeParse(args ?? {});
  if (!parsed.success) throw new ToolError(`Invalid arguments: ${parsed.error.message}`);
  const a: unknown = parsed.data;

  switch (name) {
    case "search": {
      const { query, kind, limit } = a as { query: string; kind?: Kind; limit?: number };
      return (await search(query, kind, limit ?? 10)).map(brief);
    }
    case "list_categories": {
      const { kind } = a as { kind?: Kind };
      const all = await allResources();
      return KINDS.filter((k) => !kind || k.id === kind).map((k) => ({
        kind: k.id,
        name: k.name,
        categories: k.categories.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          count: all.filter((r) => r.kind === k.id && r.category === c.id).length,
        })),
      }));
    }
    case "list_resources": {
      const { kind, category, page = 1 } = a as { kind: Kind; category?: string; page?: number };
      if (category && !getKind(kind)?.categories.some((c) => c.id === category))
        throw new ToolError(`Unknown category "${category}" for ${kind}. Use list_categories.`);
      const matches = (await allResources()).filter((r) => r.kind === kind && (!category || r.category === category));
      return { page, items: matches.slice((page - 1) * 25, page * 25).map(brief), more: matches.length > page * 25 && page < 4 };
    }
    case "get_resource": {
      const { kind, slug } = a as { kind: Kind; slug: string };
      return detail(await must(kind, slug));
    }
    case "get_install_command": {
      const { kind, slug } = a as { kind: Kind; slug: string };
      return { command: primaryAction(await must(kind, slug)).value };
    }
    case "get_prompt": {
      const r = await must("prompts", (a as { slug: string }).slug);
      return r.kind === "prompts" ? { title: r.title, prompt: r.prompt, variables: r.variables } : null;
    }
  }
  return null;
}

type JsonRpcRequest = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

function isRequest(msg: unknown): msg is JsonRpcRequest {
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return false;
  const request = msg as Record<string, unknown>;
  return request.jsonrpc === "2.0" && typeof request.method === "string" &&
    (request.id === undefined || request.id === null || typeof request.id === "string" || typeof request.id === "number");
}

/** Handles one JSON-RPC message. Returns null for valid notifications. */
export async function handleMessage(msg: unknown): Promise<object | null> {
  if (!isRequest(msg)) return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
  const id = msg.id ?? null;
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

  if (msg.id === undefined) return null; // notification, e.g. notifications/initialized

  switch (msg.method) {
    case "initialize":
      return ok({
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "aistack", version: "0.1.0" },
        instructions:
          "AiStack is a catalog of UI components, prompts, subagents and agent rules. Use it only to find and install individual items for the user you are helping: start with search, then get_resource or get_install_command. Do not bulk-download, mirror, republish or use AiStack content for AI training (see /terms).",
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case "tools/call": {
      const name = msg.params?.name;
      if (typeof name !== "string" || name.length === 0) return fail(-32602, "Invalid params: tool name is required");
      try {
        const data = await callTool(name, msg.params?.arguments);
        return ok({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: { result: data } });
      } catch (e) {
        if (e instanceof UnknownToolError) return fail(-32602, e.message);
        if (e instanceof ToolError) return ok({ content: [{ type: "text", text: e.message }], isError: true });
        return fail(-32603, "Internal error");
      }
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}
