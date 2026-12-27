-- HW5: checklists. Each task can have many steps (subtasks), and each step belongs
-- to exactly one task.
create table public.subtasks (
  subtask_id uuid default gen_random_uuid() primary key,
  -- The relationship. Deleting a task also deletes its steps.
  task_id uuid not null references public.tasks on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  completed boolean not null default false,
  -- True if the AI suggested this step, false if the user typed it.
  suggested_by_ai boolean not null default false,
  -- The place in the list: 1, 2, 3...
  position integer not null default 1,
  created_at timestamp with time zone not null default now()
);

-- Optimization: find the steps of one task quickly, already in order.
create index idx_subtasks_task_position on public.subtasks (task_id, position);

-- Signed-in users may use the table. Row Level Security then decides which rows.
grant select, insert, update, delete on public.subtasks to authenticated;

alter table public.subtasks enable row level security;

-- Security policy: Users can CRUD only the steps of their own tasks. "using" checks
-- the rows they read, change or delete. "with check" checks the rows they save.
create policy "Users can CRUD subtasks of own tasks"
on public.subtasks for all
to authenticated
using (
  exists (
    select 1 from public.tasks
    where tasks.task_id = subtasks.task_id and tasks.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.tasks
    where tasks.task_id = subtasks.task_id and tasks.user_id = auth.uid()
  )
);
