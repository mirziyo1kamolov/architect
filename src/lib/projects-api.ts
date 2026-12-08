import { supabase } from "@/integrations/supabase/client";
import type { Requirements } from "./catalog";

export type Project = {
  id: string;
  owner_id: string;
  name: string;
  project_type: string;
  status: string;
  wizard_step: number;
  requirements: Requirements;
  created_at: string;
  updated_at: string;
};

export type Room = {
  id: string;
  project_id: string;
  floor: number;
  name: string;
  category: string;
  x: number;
  y: number;
  width: number;
  length: number;
  target_area: number | null;
  notes: string | null;
};

/** Translate backend errors to user-friendly Uzbek text. */
export function friendlyError(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? "";
  if (/fetch|network/i.test(msg)) return "Internet aloqasi bilan muammo. Qayta urinib ko'ring.";
  if (/permission|row-level|policy/i.test(msg)) return "Bu amalga ruxsatingiz yo'q.";
  return "Xatolik yuz berdi. Qayta urinib ko'ring.";
}

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

function mapRoom(r: Record<string, unknown>): Room {
  return {
    ...(r as unknown as Room),
    x: num(r["x"]), y: num(r["y"]), width: num(r["width"]), length: num(r["length"]),
    target_area: r["target_area"] == null ? null : Number(r["target_area"]),
  };
}

export async function listProjects(): Promise<Project[]> {
  const { data, error } = await supabase.from("projects").select("*").order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Project[];
}

export async function getProject(id: string): Promise<Project | null> {
  const { data, error } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as Project | null;
}

export async function createProject(input: { name: string; project_type: string; requirements: Requirements; wizard_step: number }) {
  const { data, error } = await supabase.from("projects").insert({ ...input, requirements: input.requirements as never }).select("*").single();
  if (error) throw error;
  return data as unknown as Project;
}

export async function updateProject(id: string, patch: Partial<Pick<Project, "name" | "project_type" | "status" | "wizard_step" | "requirements">>) {
  const { data, error } = await supabase.from("projects").update(patch as never).eq("id", id).select("*").single();
  if (error) throw error;
  return data as unknown as Project;
}

export async function deleteProject(id: string) {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export async function listRooms(projectId: string): Promise<Room[]> {
  const { data, error } = await supabase.from("rooms").select("*").eq("project_id", projectId).order("created_at");
  if (error) throw error;
  return (data ?? []).map((r) => mapRoom(r as Record<string, unknown>));
}

/** Replace the project's full room set (used by the editor's Save). */
export async function saveRooms(projectId: string, rooms: Array<Omit<Room, "project_id"> & { isNew?: boolean }>) {
  const existing = await listRooms(projectId);
  const keep = new Set(rooms.filter((r) => !r.isNew).map((r) => r.id));
  const toDelete = existing.filter((r) => !keep.has(r.id)).map((r) => r.id);
  if (toDelete.length) {
    const { error } = await supabase.from("rooms").delete().in("id", toDelete);
    if (error) throw error;
  }
  const rows = rooms.map(({ isNew, ...r }) => ({
    ...(isNew ? {} : { id: r.id }),
    project_id: projectId,
    floor: r.floor, name: r.name, category: r.category,
    x: r.x, y: r.y, width: r.width, length: r.length,
    target_area: r.target_area, notes: r.notes,
  }));
  const updates = rows.filter((r) => "id" in r);
  const inserts = rows.filter((r) => !("id" in r));
  if (updates.length) {
    const { error } = await supabase.from("rooms").upsert(updates);
    if (error) throw error;
  }
  if (inserts.length) {
    const { error } = await supabase.from("rooms").insert(inserts);
    if (error) throw error;
  }
  return listRooms(projectId);
}

export async function insertRooms(projectId: string, rooms: Array<Omit<Room, "id" | "project_id">>) {
  if (!rooms.length) return;
  const { error } = await supabase.from("rooms").insert(rooms.map((r) => ({ ...r, project_id: projectId })));
  if (error) throw error;
}
