// Unit tests for the rules of the suggest-subtasks Edge Function.
// They need no Supabase project and no keys: npx jest tests/unit
import {
  chooseSteps,
  MAX_SUBTASK_LENGTH,
  MAX_SUBTASKS,
  MAX_SUGGESTIONS,
} from "../../supabase/functions/_shared/subtaskRules";

const steps = (list: unknown, existing: string[] = []) =>
  chooseSteps(JSON.stringify(list), existing);

describe("Subtask rules", () => {
  test("keeps good steps in order", () => {
    expect(steps(["Choose a date", "Invite friends"])).toEqual(["Choose a date", "Invite friends"]);
  });

  test("removes list signs and extra spaces", () => {
    expect(steps(["1. Choose  a date", "- Invite friends", "[ ] Buy a cake", "2 eggs"])).toEqual([
      "Choose a date",
      "Invite friends",
      "Buy a cake",
      "2 eggs",
    ]);
  });

  test("leaves out repeated and existing steps", () => {
    expect(steps(["Buy a cake", "buy a cake", "Invite friends"], ["invite friends"])).toEqual(["Buy a cake"]);
  });

  test("leaves out steps that are empty, too long or not text", () => {
    expect(steps(["", "  ", 5, null, "x".repeat(MAX_SUBTASK_LENGTH + 1), "Buy a cake"])).toEqual(["Buy a cake"]);
  });

  test("never adds too many", () => {
    const many = Array.from({ length: 12 }, (_, i) => `Step number ${i}`);
    expect(steps(many)).toHaveLength(MAX_SUGGESTIONS);
    const almostFull = Array.from({ length: MAX_SUBTASKS - 1 }, (_, i) => `Old ${i}`);
    expect(steps(many, almostFull)).toHaveLength(1);
  });

  test("ignores a reply that isn't a list", () => {
    expect(chooseSteps("Sure! Here are some steps", [])).toEqual([]);
    expect(chooseSteps(null, [])).toEqual([]);
    expect(steps({ step: "Buy a cake" })).toEqual([]);
  });
});
