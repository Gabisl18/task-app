# HW5: what we add to the task app

## 1. A checklist for each task (new data)

A task such as "Plan a birthday party" has many steps. The app could store only one title and one description, so there was no place for them.

New table **`subtasks`** (`supabase/migrations/9_add_subtasks.sql`). One task has many steps, and each step belongs to one task.

| Column | What it holds |
|---|---|
| `subtask_id` | The step's own ID |
| `task_id` | The task it belongs to. It points at `tasks.task_id` |
| `title` | The text of the step, up to 120 characters |
| `completed` | Whether it's ticked off |
| `suggested_by_ai` | Whether the AI suggested it or the user typed it |
| `position` | Its place in the list |
| `created_at` | When it was added |

**Who can see it:** a user can read and change only the steps of their own tasks. Row Level Security checks this in the database. Deleting a task also deletes its steps.

## 2. AI suggests the steps (new use of AI)

The original app uses AI to choose one label for a task. Now **Suggest steps with AI** reads the task and the steps already there, and adds 3 to 5 new ones.

1. The browser sends the task's ID to the Edge Function `suggest-subtasks`.
2. The function reads the task as the signed-in user, so it can't open someone else's task.
3. It asks the AI for a list in JSON format.
4. `subtaskRules.ts` checks the reply. It removes steps that are empty, repeated or too long.
5. The function saves the steps in `subtasks`, and the page shows them with an **AI** badge.

As in the original task app homework, the AI is Google's Gemini instead of OpenAI. The key stays in Supabase and never reaches the browser.

## 3. Sign in with GitHub

The sign-in page has a new button, **Login with GitHub**. The user signs in on GitHub's page, GitHub tells Supabase who they are, and Supabase sends them back to the dashboard. The app never sees their GitHub password.

This needs an OAuth app in GitHub. Its Client ID and Client Secret go into Supabase under **Authentication > Sign In / Providers > GitHub**, never into the code.

## Screens that change

- **Sign-in page:** the GitHub button.
- **Task page:** the checklist, under the task's details.
