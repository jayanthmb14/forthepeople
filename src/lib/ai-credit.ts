/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Who an AI analysis is credited to (pure; used by AIInsightCard).
//
// The footer used to say "Written by Gemini AI (poolside/laguna-s-2.1:free)"
// for EVERY model that was not Claude: the family name was hard-coded and
// only the id in brackets was true. The stored row has the model OpenRouter
// reports as having answered (AIModuleInsight.aiModel), so the credit is now
// derived from that id: a family name only when the id says so, else plain
// "AI" — the exact model id always follows in brackets.
// ═══════════════════════════════════════════════════════════

/** "openai/gpt-5.6-luna" → "openai"; "claude-haiku-4-5" → "claude-haiku-4-5". */
function vendorOf(model: string): string {
  const m = model.toLowerCase();
  return m.includes("/") ? m.split("/")[0] : m;
}

/**
 * The name shown after "Written by". Never claims a family the model id does
 * not show: unknown ids are credited to plain "AI".
 */
export function aiCreditName(provider: string | null | undefined, model: string | null | undefined): string {
  const id = (model ?? "").trim().toLowerCase();
  if (!id) return provider === "anthropic" ? "Claude AI" : "AI";
  const vendor = vendorOf(id);
  const name = id.includes("/") ? id.split("/").slice(1).join("/") : id;
  if (vendor === "anthropic" || name.startsWith("claude")) return "Claude AI";
  if (vendor === "google") {
    if (name.startsWith("gemini")) return "Gemini AI";
    if (name.startsWith("gemma")) return "Gemma AI";
    return "Google AI";
  }
  if (vendor === "openai") return "OpenAI";
  if (vendor === "meta-llama") return "Llama AI";
  if (vendor === "mistralai") return "Mistral AI";
  if (vendor === "deepseek") return "DeepSeek AI";
  return "AI";
}

/** The full credit line: "Claude AI (anthropic/claude-sonnet-5)", or just the name when no model is stored. */
export function aiCreditModel(model: string | null | undefined): string {
  const id = (model ?? "").trim();
  return id ? ` (${id})` : "";
}
