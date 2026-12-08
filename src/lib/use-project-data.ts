import { useQuery } from "@tanstack/react-query";
import { getProject, listRooms } from "./projects-api";
import { summarize, validateLayout, type Boundary } from "./geometry";

export function useProjectData(id: string) {
  const project = useQuery({ queryKey: ["project", id], queryFn: () => getProject(id) });
  const rooms = useQuery({ queryKey: ["rooms", id], queryFn: () => listRooms(id) });
  const req = project.data?.requirements ?? {};
  const boundary: Boundary = req.plot_width && req.plot_length ? { width: req.plot_width, length: req.plot_length } : null;
  const list = rooms.data ?? [];
  return {
    project, rooms, boundary,
    summary: summarize(list, boundary),
    warnings: validateLayout(list, boundary),
  };
}
