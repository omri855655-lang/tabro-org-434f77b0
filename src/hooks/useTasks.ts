import { useEffect, useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { dashboardRefresh } from "@/lib/dashboardRefresh";
import { CUSTOM_TASK_SHEET_PREFIX } from "@/lib/customBoardType";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { dashboardRead } from "@/lib/dashboardRead";
import { useActivityEvents } from "@/hooks/useActivityEvents";
import { toast } from "sonner";

const getPreferredDisplayName = (
  profile: {
    display_name?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    username?: string | null;
  } | null | undefined,
  fallbackEmail?: string | null
) => {
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim();
  return profile?.display_name?.trim() || fullName || profile?.username?.trim() || fallbackEmail || "משתמש";
};

export interface DbTask {
  id: string;
  user_id: string;
  description: string;
  category: string | null;
  responsible: string | null;
  status: string;
  status_notes: string | null;
  progress: string | null;
  planned_end: string | null;
  overdue: boolean;
  task_type: "personal" | "work";
  sheet_name: string | null;
  archived: boolean;
  creator_user_id: string | null;
  creator_email: string | null;
  creator_name: string | null;
  creator_username: string | null;
  last_editor_user_id: string | null;
  last_editor_email: string | null;
  last_editor_name: string | null;
  last_editor_username: string | null;
  parent_task_id: string | null;
  text_color: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  userId: string;
  description: string;
  category: string;
  responsible: string;
  status: "בוצע" | "טרם החל" | "בטיפול";
  statusNotes: string;
  progress: string;
  plannedEnd: string;
  overdue: boolean;
  urgent: boolean;
  sheetName: string;
  archived: boolean;
  creatorEmail: string;
  creatorName: string;
  creatorUsername: string;
  lastEditorEmail: string;
  lastEditorName: string;
  lastEditorUsername: string;
  parentTaskId: string;
  textColor: string;
  createdAt: string;
  updatedAt: string;
}

const mapDbTaskToTask = (dbTask: DbTask & { urgent?: boolean }): Task => ({
  id: dbTask.id,
  userId: dbTask.user_id,
  description: dbTask.description,
  category: dbTask.category || "",
  responsible: dbTask.responsible || "",
  status: (dbTask.status as Task["status"]) || "טרם החל",
  statusNotes: dbTask.status_notes || "",
  progress: dbTask.progress || "",
  plannedEnd: dbTask.planned_end || "",
  overdue: dbTask.overdue,
  urgent: dbTask.urgent || false,
  sheetName: dbTask.sheet_name || String(new Date().getFullYear()),
  archived: dbTask.archived || false,
  creatorEmail: dbTask.creator_email || "",
  creatorName: dbTask.creator_name || "",
  creatorUsername: dbTask.creator_username || "",
  lastEditorEmail: dbTask.last_editor_email || "",
  lastEditorName: dbTask.last_editor_name || "",
  lastEditorUsername: dbTask.last_editor_username || "",
  parentTaskId: dbTask.parent_task_id || "",
  textColor: dbTask.text_color || "",
  createdAt: dbTask.created_at,
  updatedAt: dbTask.updated_at,
});

const mapTaskToDbInsert = (
  task: Partial<Task>,
  userId: string,
  taskType: "personal" | "work",
  sheetName: string
) => {
  const insert: Database["public"]["Tables"]["tasks"]["Insert"] & {
    parent_task_id?: string;
    text_color?: string;
  } = {
    user_id: userId,
    description: task.description || "",
    category: task.category || null,
    responsible: task.responsible || null,
    status: task.status || "טרם החל",
    status_notes: task.statusNotes || null,
    progress: task.progress || null,
    planned_end: task.plannedEnd || null,
    overdue: task.overdue || false,
    urgent: task.urgent || false,
    archived: task.archived || false,
    task_type: taskType,
    sheet_name: sheetName,
  };

  // Older Tabro databases do not have the optional subtask/color columns yet.
  // Omitting empty values keeps ordinary task creation compatible with them.
  if (task.parentTaskId) insert.parent_task_id = task.parentTaskId;
  if (task.textColor) insert.text_color = task.textColor;

  return insert;
};

export function useTasks(
  taskType: "personal" | "work",
  sheetName?: string | null,
  ownerId?: string,
  excludeCustomSheets = false,
) {
  const { user } = useAuth();
  const { reportActivity } = useActivityEvents();
  const client = useQueryClient();
  const userId = user?.id;
  const queryKey = useMemo(() => ["task-rows", userId, taskType, ownerId ?? null, sheetName ?? null, excludeCustomSheets], [userId, taskType, ownerId, sheetName, excludeCustomSheets]);
  const { data: rows, isLoading: loading, isPaused, isFetching, refetch, error: loadError } = useQuery({
    ...dashboardRefresh, queryKey, enabled: Boolean(userId),
    retry: false,
    queryFn: ({ signal: outer }) => dashboardRead(outer, async signal => {
      if (!userId) return [];
      let query = supabase
        .from("tasks")
        .select("*")
        .eq("task_type", taskType)
        .order("created_at", { ascending: true });

      if (sheetName !== null && sheetName !== undefined) {
        query = query.eq("sheet_name", sheetName);
      } else if (excludeCustomSheets) {
        query = query.or(`sheet_name.is.null,sheet_name.not.like.${CUSTOM_TASK_SHEET_PREFIX}*`);
      }

      if (ownerId) {
        query = query.eq("user_id", ownerId);
      } else if (taskType === "personal") {
        query = query.eq("user_id", userId);
      }

      const { data, error } = await query.abortSignal(signal);
      if (error) throw error;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const mappedTasks = (data as unknown as DbTask[]).map((dbTask) => {
        const task = mapDbTaskToTask(dbTask);

        if (task.plannedEnd && task.status !== "בוצע") {
          const plannedDate = new Date(task.plannedEnd);
          plannedDate.setHours(0, 0, 0, 0);
          task.overdue = plannedDate < today;
        } else {
          task.overdue = false;
        }

        return task;
      });

      return mappedTasks;
    }),
  });
  const tasks = rows ?? [];
  const fetchTasks = useCallback(() => refetch(), [refetch]);
  const setTasks = useCallback((update: (rows: Task[]) => Task[]) => {
    client.setQueryData<Task[]>(queryKey, previous => update(previous ?? []));
    const current = client.getQueryCache().find({queryKey, exact: true});
    void client.invalidateQueries({ queryKey: ["task-rows", userId, taskType], predicate: q => q !== current });
    void client.invalidateQueries({ queryKey: ['task-summary', userId] });
  }, [client, queryKey, userId, taskType]);
  useEffect(() => {
    if (loadError) toast.error("שגיאה בטעינת משימות");
  }, [loadError]);

  useEffect(() => {
    if (!user) return;
    const targetOwnerId = ownerId ?? user.id;
    const channel = supabase
      .channel(`tasks:${targetOwnerId}:${taskType}:${sheetName ?? "all"}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `user_id=eq.${targetOwnerId}` },
        () => void fetchTasks()
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchTasks, ownerId, sheetName, taskType, user]);

  const addTask = useCallback(
    async (targetSheetName?: string, initialValues?: Partial<Task>): Promise<Task | null> => {
      if (!user) return null;

      const taskSheetName = targetSheetName ?? sheetName ?? String(new Date().getFullYear());
      const insertOwnerId = ownerId ?? user.id;

      const newDbTask = mapTaskToDbInsert(
        {
          description: "",
          category: "",
          responsible: "",
          status: "טרם החל",
          statusNotes: "",
          progress: "",
          plannedEnd: "",
          overdue: false,
          urgent: false,
          archived: false,
          ...initialValues,
        },
        insertOwnerId,
        taskType,
        taskSheetName
      );

      try {
        const { data, error } = await supabase
          .from("tasks")
          .insert([newDbTask])
          .select()
          .single();

        if (error) throw error;

        const newTask = mapDbTaskToTask(data as unknown as DbTask);
        setTasks((prev) => [...prev.filter(row => row.id !== newTask.id), newTask]);

        void reportActivity({
          eventType: "task_created",
          source: "tasks",
          idempotencyKey: `task-created:${newTask.id}`,
          referenceId: newTask.id,
          metadata: { taskType, sheetName: newTask.sheetName, urgent: newTask.urgent },
          label: newTask.description.trim() || "Task created",
          rewardSource: "challenge",
        });

        return newTask;
      } catch (error: any) {
        console.error("Error adding task:", error);
        toast.error("שגיאה בהוספת משימה");
        return null;
      }
    },
    [user, taskType, sheetName, ownerId, reportActivity, setTasks]
  );

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<Task>) => {
      if (!user) return;

      const currentTask = tasks.find((t) => t.id === taskId);

      const dbUpdates: Record<string, any> = {};
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.category !== undefined) dbUpdates.category = updates.category || null;
      if (updates.responsible !== undefined) dbUpdates.responsible = updates.responsible || null;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.statusNotes !== undefined) dbUpdates.status_notes = updates.statusNotes || null;
      if (updates.progress !== undefined) dbUpdates.progress = updates.progress || null;
      if (updates.plannedEnd !== undefined) dbUpdates.planned_end = updates.plannedEnd || null;
      if (updates.overdue !== undefined) dbUpdates.overdue = updates.overdue;
      if (updates.urgent !== undefined) dbUpdates.urgent = updates.urgent;
      if (updates.archived !== undefined) dbUpdates.archived = updates.archived;
      if (updates.parentTaskId !== undefined) dbUpdates.parent_task_id = updates.parentTaskId || null;
      if (updates.textColor !== undefined) dbUpdates.text_color = updates.textColor || null;

      const newPlannedEnd = updates.plannedEnd !== undefined ? updates.plannedEnd : currentTask?.plannedEnd;
      const newStatus = updates.status !== undefined ? updates.status : currentTask?.status;
      const nextDescription = typeof updates.description === "string" ? updates.description.trim() : "";
      const shouldNotifySharedOwner =
        !!ownerId &&
        ownerId !== user.id &&
        updates.description !== undefined &&
        nextDescription.length > 0 &&
        !(currentTask?.description || "").trim();

      if (newPlannedEnd && newStatus !== "בוצע") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const plannedDate = new Date(newPlannedEnd);
        plannedDate.setHours(0, 0, 0, 0);
        dbUpdates.overdue = plannedDate < today;
        updates.overdue = dbUpdates.overdue;
      } else if (newStatus === "בוצע" || !newPlannedEnd) {
        dbUpdates.overdue = false;
        updates.overdue = false;
      }

      try {
        let query = supabase.from("tasks").update(dbUpdates).eq("id", taskId);
        if (ownerId) query = query.eq("user_id", ownerId);
        const { data, error } = await query.select("id").maybeSingle();

        if (error) throw error;
        if (!data) {
          toast.error("אין הרשאה לעדכן את המשימה");
          return;
        }

        setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, ...updates } : task)));

        const becameCompleted = currentTask?.status !== "בוצע" && updates.status === "בוצע";
        if (becameCompleted) {
          const completedAt = new Date().toISOString();
          const baseInput = {
            source: "tasks" as const,
            referenceId: taskId,
            occurredAt: completedAt,
            metadata: { taskType, sheetName: currentTask?.sheetName || sheetName, urgent: Boolean(currentTask?.urgent), ownerId: ownerId || user.id },
            label: currentTask?.description.trim() || "Task completed",
            rewardSource: "challenge" as const,
          };
          void reportActivity({ ...baseInput, eventType: "task_completed", idempotencyKey: `task-completed:${taskId}` });
          if (currentTask?.urgent) void reportActivity({ ...baseInput, eventType: "important_task_completed", idempotencyKey: `important-task-completed:${taskId}` });
        }

        if (shouldNotifySharedOwner) {
          try {
            const { data: profile } = await supabase
              .from("profiles")
              .select("display_name, first_name, last_name, username")
              .eq("user_id", user.id)
              .maybeSingle();

            const creatorName = getPreferredDisplayName(profile, user.email);

            supabase.functions.invoke("notify-shared-task", {
              body: {
                ownerUserId: ownerId,
                taskDescription: nextDescription,
                creatorName,
                sheetName: currentTask?.sheetName || sheetName || String(new Date().getFullYear()),
              },
            }).catch((e) => console.error("Notify error:", e));
          } catch (notifyError) {
            console.error("Failed to send notification:", notifyError);
          }
        }
      } catch (error: any) {
        console.error("Error updating task:", error);
        toast.error("שגיאה בעדכון משימה");
      }
    },
    [user, tasks, ownerId, sheetName, taskType, reportActivity, setTasks]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user) return;

      try {
        let query = supabase.from("tasks").delete().eq("id", taskId);
        if (ownerId) query = query.eq("user_id", ownerId);
        const { data, error } = await query.select("id").maybeSingle();

        if (error) throw error;
        if (!data) {
          toast.error("אין הרשאה למחוק את המשימה");
          return;
        }

        setTasks((prev) => prev.filter((task) => task.id !== taskId && task.parentTaskId !== taskId));
      } catch (error: any) {
        console.error("Error deleting task:", error);
        toast.error("שגיאה במחיקת משימה");
      }
    },
    [user, ownerId, setTasks]
  );

  return {
    tasks,
    loading,
    readFailed: Boolean(loadError) || isPaused,
    hasSnapshot: rows !== undefined,
    isFetching,
    addTask,
    updateTask,
    deleteTask,
    refetch: fetchTasks,
  };
}
