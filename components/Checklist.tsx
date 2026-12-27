import { useState } from "react";
import { Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useSubtasks } from "@/hooks/useSubtasks";
import { cn } from "@/lib/utils";

// The steps of one task. Every change is saved right away.
export function Checklist({ taskId }: { taskId: string }) {
  const {
    subtasks,
    isLoading,
    isSuggesting,
    error,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    suggestSubtasks,
  } = useSubtasks(taskId);
  const [title, setTitle] = useState("");
  const done = subtasks.filter((step) => step.completed).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim() && (await addSubtask(title))) setTitle("");
  };

  return (
    <Card className="mt-8">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-xl">
          Checklist
          {subtasks.length > 0 && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {done} of {subtasks.length} done
            </span>
          )}
        </CardTitle>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={suggestSubtasks}
          disabled={isSuggesting || isLoading}
        >
          {isSuggesting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          {isSuggesting ? "Thinking..." : "Suggest steps with AI"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isLoading && subtasks.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No steps yet. Add one, or let AI suggest some.
          </p>
        )}
        <ul className="space-y-1">
          {subtasks.map((step) => (
            <li key={step.subtask_id} className="flex items-center gap-3">
              <Checkbox
                id={step.subtask_id}
                checked={step.completed}
                onCheckedChange={(checked) =>
                  toggleSubtask(step.subtask_id, checked as boolean)
                }
              />
              <label
                htmlFor={step.subtask_id}
                className={cn(
                  "min-w-0 flex-1 break-words text-sm",
                  step.completed && "text-muted-foreground line-through"
                )}
              >
                {step.title}
              </label>
              {step.suggested_by_ai && <Badge variant="secondary">AI</Badge>}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => deleteSubtask(step.subtask_id)}
              >
                <Trash2 className="h-4 w-4" />
                <span className="sr-only">Delete step: {step.title}</span>
              </Button>
            </li>
          ))}
        </ul>
        <form onSubmit={handleAdd} className="flex gap-2">
          <Input
            aria-label="New step"
            placeholder="Add a step"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button type="submit" disabled={!title.trim()}>
            <Plus className="mr-2 h-4 w-4" />
            Add
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
