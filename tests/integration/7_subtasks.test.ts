import { supabase } from "../test-utils/supabase-client";
import {
  TestUser,
  getOrCreateTestUser,
  cleanupTestUser,
  createTask,
} from "../test-utils/user-testing-utils";

const OWNER = {
  name: "Checklist Owner (Test User)",
  email: "test-user.checklist-owner@pixegami.io",
  password: "Test123!@#Owner",
};
const STRANGER = {
  name: "Checklist Stranger (Test User)",
  email: "test-user.checklist-stranger@pixegami.io",
  password: "Test123!@#Stranger",
};

const signIn = (user: TestUser) =>
  supabase.auth.signInWithPassword({ email: user.email, password: user.password });

describe("Suite 7: Subtasks", () => {
  let owner: TestUser;
  let stranger: TestUser;
  let taskId: string;

  beforeAll(async () => {
    owner = await getOrCreateTestUser(OWNER);
    stranger = await getOrCreateTestUser(STRANGER);
    const { data, error } = await createTask(owner, "Task with steps");
    if (error) throw error;
    taskId = data![0].task_id;
  });

  afterAll(async () => {
    await cleanupTestUser(owner?.id);
    await cleanupTestUser(stranger?.id);
  });

  test("the owner can add a step, tick it off and read it back", async () => {
    await signIn(owner);
    const { data: added, error } = await supabase
      .from("subtasks")
      .insert({ task_id: taskId, title: "First step" })
      .select()
      .single();
    expect(error).toBeFalsy();
    expect(added.completed).toBe(false);

    await supabase.from("subtasks").update({ completed: true }).eq("subtask_id", added.subtask_id);
    const { data: read } = await supabase.from("subtasks").select().eq("task_id", taskId);
    expect(read).toHaveLength(1);
    expect(read![0].completed).toBe(true);
  });

  test("another user can't read, add, change or delete the steps", async () => {
    await signIn(stranger);
    const { data: read } = await supabase.from("subtasks").select().eq("task_id", taskId);
    expect(read).toHaveLength(0);

    const { error } = await supabase.from("subtasks").insert({ task_id: taskId, title: "Not mine" });
    expect(error).toBeTruthy();

    await supabase.from("subtasks").update({ title: "Changed" }).eq("task_id", taskId);
    await supabase.from("subtasks").delete().eq("task_id", taskId);
    await signIn(owner);
    const { data: after } = await supabase.from("subtasks").select().eq("task_id", taskId);
    expect(after).toHaveLength(1);
    expect(after![0].title).toBe("First step");
  });

  test("deleting a task deletes its steps", async () => {
    await signIn(owner);
    await supabase.from("tasks").delete().eq("task_id", taskId);
    const { data } = await supabase.from("subtasks").select().eq("task_id", taskId);
    expect(data).toHaveLength(0);
  });
});
