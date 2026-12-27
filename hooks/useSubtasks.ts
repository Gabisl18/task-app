import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Subtask } from "@/types/models";

const SUGGEST_ENDPOINT = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/suggest-subtasks`;

const inOrder = (steps: Subtask[]) => [...steps].sort((a, b) => a.position - b.position);

// The checklist of one task. Row Level Security makes sure that users reach only
// the steps of their own tasks.
export function useSubtasks(taskId: string) {
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );

  // Run one change. If it fails, show the message under the checklist.
  const attempt = async (change: () => Promise<void>) => {
    setError(null);
    try {
      await change();
      return true;
    } catch (error: any) {
      console.error("Checklist error:", error);
      setError(error.message);
      return false;
    }
  };

  useEffect(() => {
    attempt(async () => {
      const { data, error } = await supabase
        .from("subtasks")
        .select("*")
        .eq("task_id", taskId)
        .order("position");
      if (error) throw error;
      setSubtasks(data || []);
    }).finally(() => setIsLoading(false));
  }, [taskId]);

  const addSubtask = (title: string) =>
    attempt(async () => {
      const position = Math.max(0, ...subtasks.map((s) => s.position)) + 1;
      const { data, error } = await supabase
        .from("subtasks")
        .insert({ task_id: taskId, title: title.trim(), position })
        .select()
        .single();
      if (error) throw error;
      setSubtasks((steps) => inOrder([...steps, data]));
    });

  const toggleSubtask = (id: string, completed: boolean) =>
    attempt(async () => {
      const { error } = await supabase
        .from("subtasks")
        .update({ completed })
        .eq("subtask_id", id);
      if (error) throw error;
      setSubtasks((steps) =>
        steps.map((s) => (s.subtask_id === id ? { ...s, completed } : s))
      );
    });

  const deleteSubtask = (id: string) =>
    attempt(async () => {
      const { error } = await supabase
        .from("subtasks")
        .delete()
        .eq("subtask_id", id);
      if (error) throw error;
      setSubtasks((steps) => steps.filter((s) => s.subtask_id !== id));
    });

  // Ask the AI for steps. The Edge Function saves them and sends them back.
  const suggestSubtasks = async () => {
    setIsSuggesting(true);
    await attempt(async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const response = await fetch(SUGGEST_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify({ task_id: taskId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to suggest steps");
      setSubtasks((steps) => inOrder([...steps, ...data]));
    });
    setIsSuggesting(false);
  };

  return {
    subtasks,
    isLoading,
    isSuggesting,
    error,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    suggestSubtasks,
  };
}
