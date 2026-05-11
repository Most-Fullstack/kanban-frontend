import { http } from './http'
import type {
  Project,
  ProjectDetail,
  ProjectSummary,
  UpdateProjectPayload,
} from './types'

export async function listProjects(): Promise<ProjectSummary[]> {
  const { data } = await http.get<ProjectSummary[]>('/projects')
  return data
}

export async function getProject(id: number): Promise<ProjectDetail> {
  const { data } = await http.get<ProjectDetail>(`/projects/${id}`)
  return data
}

export async function createProject(name: string): Promise<ProjectSummary> {
  const { data } = await http.post<ProjectSummary>('/projects', { name })
  return data
}

export async function updateProject(
  id: number,
  partial: UpdateProjectPayload,
): Promise<Project> {
  const { data } = await http.patch<Project>(`/projects/${id}`, partial)
  return data
}

export async function deleteProject(id: number): Promise<void> {
  await http.delete(`/projects/${id}`)
}

export async function transferOwnership(
  id: number,
  newOwnerEmail: string,
): Promise<void> {
  await http.post(`/projects/${id}/transfer`, { newOwnerEmail })
}
