export type Role = 'owner' | 'editor' | 'viewer'

export type Status = 'todo' | 'doing' | 'done'

export interface ProjectSummary {
  // string ids are optimistic placeholders during create (see useProjectsStore);
  // backend always returns numeric ids.
  id: number | string
  name: string
  role: Role
  memberCount: number
  taskCount: number
  updatedAt: string
}

export interface Project {
  id: number
  name: string
  ownerId: number
  createdAt: string
  updatedAt: string
}

export interface ProjectMember {
  userId: number
  email: string
  role: Role
  joinedAt: string
}

export interface ProjectDetail {
  project: Project
  members: ProjectMember[]
  callerRole: Role
}

export interface Task {
  // string ids are optimistic placeholders during create (see useTasksStore);
  // backend always returns numeric ids.
  id: number | string
  projectId: number
  title: string
  description: string
  status: Status
  position: number
  assigneeId: number | null
  createdAt: string
  updatedAt: string
}

export interface CreateProjectPayload {
  name: string
}

export interface UpdateProjectPayload {
  name?: string
}

export interface TransferOwnershipPayload {
  newOwnerEmail: string
}

export interface AddMemberPayload {
  email: string
  role: Role
}

export interface UpdateMemberRolePayload {
  role: Role
}

export interface CreateTaskPayload {
  title: string
  description?: string
  status?: Status
  assigneeId?: number | null
}

export interface UpdateTaskPayload {
  title?: string
  description?: string
  assigneeId?: number | null
}

export interface MoveTaskPayload {
  toStatus: Status
  toIndex: number
}

export interface ReorderColumnPayload {
  status: Status
  orderedTaskIds: number[]
}
