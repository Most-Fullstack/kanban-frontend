import { http } from './http'
import type {
  CreateTaskPayload,
  Status,
  Task,
  UpdateTaskPayload,
} from './types'

export async function listTasks(projectID: number): Promise<Task[]> {
  const { data } = await http.get<Task[]>(`/projects/${projectID}/tasks`)
  return data
}

export async function createTask(
  projectID: number,
  payload: CreateTaskPayload,
): Promise<Task> {
  const { data } = await http.post<Task>(`/projects/${projectID}/tasks`, payload)
  return data
}

export async function updateTask(
  projectID: number,
  taskID: number,
  partial: UpdateTaskPayload,
): Promise<Task> {
  const { data } = await http.patch<Task>(
    `/projects/${projectID}/tasks/${taskID}`,
    partial,
  )
  return data
}

export async function deleteTask(projectID: number, taskID: number): Promise<void> {
  await http.delete(`/projects/${projectID}/tasks/${taskID}`)
}

export async function moveTask(
  projectID: number,
  taskID: number,
  toStatus: Status,
  toIndex: number,
): Promise<void> {
  // Backend returns 204 No Content on success — the store's optimistic state
  // is already server-equivalent (same MoveTask algorithm both sides).
  await http.post(`/projects/${projectID}/tasks/${taskID}/move`, { toStatus, toIndex })
}

export async function reorderColumn(
  projectID: number,
  status: Status,
  orderedTaskIDs: number[],
): Promise<void> {
  await http.post(`/projects/${projectID}/tasks/reorder`, {
    status,
    orderedTaskIds: orderedTaskIDs,
  })
}
