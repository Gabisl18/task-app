// The rules for the steps that the AI suggests, used by the suggest-subtasks Edge
// Function. Plain TypeScript, so the Jest tests in tests/unit can test it too.

// The most steps the AI may add at one time.
export const MAX_SUGGESTIONS = 5;

// The AI doesn't add more steps to a checklist that already has this many.
export const MAX_SUBTASKS = 20;

// The longest step allowed. supabase/migrations/9_add_subtasks.sql has the same limit.
export const MAX_SUBTASK_LENGTH = 120;

// Remove list signs such as "1. ", "- " or "[ ] " and extra spaces.
export function tidyStep(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:[-*•]\s+|\d{1,2}[.)]\s+)/, "")
    .replace(/^\[[ x]?\]\s*/i, "")
    .trim();
}

// Turn the AI's reply (a JSON list of texts) into the steps to save. Leaves out
// steps that are empty, too long, repeated or already in the checklist.
export function chooseSteps(reply: string | null | undefined, existing: string[]): string[] {
  let list: unknown;
  try {
    list = JSON.parse(reply ?? "");
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];

  const room = Math.min(MAX_SUGGESTIONS, MAX_SUBTASKS - existing.length);
  const seen = new Set(existing.map((step) => tidyStep(step).toLowerCase()));
  const steps: string[] = [];
  for (const item of list) {
    if (steps.length >= room) break;
    const step = tidyStep(item);
    if (!step || step.length > MAX_SUBTASK_LENGTH || seen.has(step.toLowerCase())) continue;
    seen.add(step.toLowerCase());
    steps.push(step);
  }
  return steps;
}
