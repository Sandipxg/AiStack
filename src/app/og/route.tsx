import { ogImage } from "@/lib/og";
import { catalogCountLabel } from "@/content";

/** Default link preview for the site. */
export async function GET() {
  const catalogCount = await catalogCountLabel();
  return ogImage({
    eyebrow: `${catalogCount} resources`,
    title: "The UI stack your AI agent can actually use.",
    subtitle: "Components with live previews, copy-ready prompts, subagents and agent rules. Install with one command or through MCP.",
  });
}
