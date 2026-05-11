<script setup lang="ts">
import { computed, ref } from 'vue'
import { useProjectsStore } from '../stores/projects'
import { useAuthStore } from '../stores/auth'
import type { ProjectMember, Role } from '../api/types'
import RoleSelect from './RoleSelect.vue'
import AddMemberDialog from './AddMemberDialog.vue'

const props = defineProps<{
  projectId: number
}>()

const projectsStore = useProjectsStore()
const authStore = useAuthStore()

const members = computed<ProjectMember[]>(
  () => projectsStore.currentProject?.members ?? [],
)
const callerRole = computed<Role>(
  () => projectsStore.currentProject?.callerRole ?? 'viewer',
)
const isOwner = computed(() => callerRole.value === 'owner')

const selfUserId = computed<number | null>(() => {
  const raw = authStore.user?.id
  if (raw === undefined || raw === null) return null
  return typeof raw === 'number' ? raw : Number(raw)
})

const otherMembersCount = computed(() =>
  members.value.filter((m) => m.userId !== selfUserId.value).length,
)

// Viewer or editor can leave when they are not the owner AND at least one other
// person remains (owners use the transfer-ownership flow instead).
const canLeave = computed(
  () =>
    callerRole.value !== 'owner' &&
    selfUserId.value !== null &&
    otherMembersCount.value > 0,
)

const showInviteDialog = ref(false)

function isSelf(m: ProjectMember): boolean {
  return selfUserId.value !== null && m.userId === selfUserId.value
}

function canRemove(m: ProjectMember): boolean {
  return isOwner.value && m.role !== 'owner' && !isSelf(m)
}

function canChangeRole(m: ProjectMember): boolean {
  return isOwner.value && m.role !== 'owner'
}

async function onRoleChange(m: ProjectMember, role: Role) {
  try {
    await projectsStore.updateMemberRole(props.projectId, m.userId, role)
  } catch {
    // store sets itemErrors[String(userId)]; UI surfaces it below.
  }
}

async function onRemove(m: ProjectMember) {
  try {
    await projectsStore.removeMember(props.projectId, m.userId)
  } catch {
    // store sets itemErrors[String(userId)]; UI surfaces it below.
  }
}

async function onLeave() {
  try {
    await projectsStore.leave(props.projectId)
  } catch {
    // store sets store.error; UI surfaces it below.
  }
}

function memberError(m: ProjectMember): string | undefined {
  return projectsStore.itemErrors[String(m.userId)]
}
</script>

<template>
  <section class="members-panel" aria-label="Project members">
    <header class="head">
      <h2 class="title">Members</h2>
      <button
        v-if="isOwner"
        type="button"
        class="invite-btn"
        data-action="invite"
        @click="showInviteDialog = true"
      >
        Invite
      </button>
    </header>

    <ul class="list">
      <li
        v-for="m in members"
        :key="m.userId"
        class="row"
        :data-user-id="m.userId"
      >
        <div class="row-main">
          <span class="email">{{ m.email }}</span>
          <span v-if="isSelf(m)" class="self-tag">(you)</span>
        </div>
        <div class="row-controls">
          <RoleSelect
            :value="m.role"
            :disabled="!canChangeRole(m)"
            :disable-owner-option="true"
            @change="(r: Role) => onRoleChange(m, r)"
          />
          <button
            v-if="canRemove(m)"
            type="button"
            class="remove-btn"
            data-action="remove-member"
            :aria-label="`Remove ${m.email}`"
            @click="onRemove(m)"
          >
            Remove
          </button>
        </div>
        <p v-if="memberError(m)" class="row-error" role="alert">{{ memberError(m) }}</p>
      </li>
    </ul>

    <footer v-if="canLeave" class="foot">
      <button
        type="button"
        class="leave-btn"
        data-action="leave"
        @click="onLeave"
      >
        Leave project
      </button>
    </footer>

    <AddMemberDialog
      v-if="showInviteDialog"
      :project-id="projectId"
      @close="showInviteDialog = false"
    />
  </section>
</template>

<style scoped>
.members-panel {
  background: var(--surface);
  border-radius: 8px;
  padding: 14px 16px 12px;
  box-shadow: var(--card-shadow);
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 280px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text);
}

.invite-btn {
  background: var(--primary);
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 0.35rem 0.75rem;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition: background 0.12s ease;
}
.invite-btn:hover { background: var(--primary-hover); }

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px 10px;
  align-items: center;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--surface-alt);
}

.row-main {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}

.email {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.self-tag {
  font-size: 0.7rem;
  color: var(--text-faint);
  font-weight: 600;
}

.row-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.remove-btn {
  background: transparent;
  color: var(--danger);
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 0.25rem 0.55rem;
  font-size: 0.75rem;
  font-weight: 600;
}
.remove-btn:hover {
  background: rgba(176, 70, 50, 0.08);
  border-color: rgba(176, 70, 50, 0.25);
}

.row-error {
  grid-column: 1 / -1;
  margin: 2px 0 0;
  color: var(--danger);
  font-size: 0.78rem;
  font-weight: 600;
}

.foot {
  display: flex;
  justify-content: flex-end;
}

.leave-btn {
  background: transparent;
  color: var(--danger);
  border: 1px solid var(--danger);
  border-radius: 6px;
  padding: 0.4rem 0.85rem;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.005em;
  transition: background 0.12s ease;
}
.leave-btn:hover {
  background: rgba(176, 70, 50, 0.08);
}
</style>
