import { http } from './http'
import type { ProjectMember, Role } from './types'

export async function listMembers(projectID: number): Promise<ProjectMember[]> {
  const { data } = await http.get<ProjectMember[]>(`/projects/${projectID}/members`)
  return data
}

export async function addMember(
  projectID: number,
  email: string,
  role: Role,
): Promise<ProjectMember> {
  const { data } = await http.post<ProjectMember>(
    `/projects/${projectID}/members`,
    { email, role },
  )
  return data
}

export async function updateMemberRole(
  projectID: number,
  userID: number,
  role: Role,
): Promise<ProjectMember> {
  const { data } = await http.patch<ProjectMember>(
    `/projects/${projectID}/members/${userID}`,
    { role },
  )
  return data
}

export async function removeMember(projectID: number, userID: number): Promise<void> {
  await http.delete(`/projects/${projectID}/members/${userID}`)
}
