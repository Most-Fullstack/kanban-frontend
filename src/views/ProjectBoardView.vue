<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useProjectsStore } from '../stores/projects'
import { useTasksStore } from '../stores/tasks'
import ProjectBoard from '../components/ProjectBoard.vue'
import MembersPanel from '../components/MembersPanel.vue'

const props = defineProps<{ id: number }>()

const projectsStore = useProjectsStore()
const tasksStore = useTasksStore()

const detail = computed(() => projectsStore.currentProject)
const callerRole = computed(() => detail.value?.callerRole ?? 'viewer')
const members = computed(() => detail.value?.members ?? [])
const projectName = computed(() => detail.value?.project.name ?? '')
const showMembers = ref(false)
const isLoading = computed(
  () => (projectsStore.loading || tasksStore.loading) && !detail.value,
)
const loadError = computed(() => projectsStore.error ?? tasksStore.error)

async function loadAll(id: number) {
  await Promise.all([projectsStore.fetchOne(id), tasksStore.fetch(id)])
}

onMounted(() => {
  void loadAll(props.id)
})

watch(
  () => props.id,
  (next, prev) => {
    if (next !== prev) void loadAll(next)
  },
)

const roleLabel = computed(() => {
  const r = callerRole.value
  return r.charAt(0).toUpperCase() + r.slice(1)
})
</script>

<template>
  <section class="board-view">
    <header class="head">
      <div class="head-left">
        <h1 class="title">{{ projectName || `Project ${id}` }}</h1>
        <span v-if="detail" class="role" :class="`role--${callerRole}`">{{ roleLabel }}</span>
      </div>
      <div v-if="detail && callerRole === 'owner'" class="head-right">
        <button
          type="button"
          class="members-btn"
          :aria-expanded="showMembers"
          aria-label="Manage members"
          @click="showMembers = !showMembers"
        >
          {{ showMembers ? 'Hide members' : 'Manage members' }}
        </button>
      </div>
    </header>

    <div v-if="isLoading" class="state">Loading board…</div>
    <div v-else-if="loadError && !detail" class="state state--error" role="alert">
      {{ loadError }}
    </div>
    <div v-else-if="detail" class="layout" :class="{ 'layout--with-panel': showMembers }">
      <ProjectBoard
        :tasks="tasksStore.tasks"
        :members="members"
        :caller-role="callerRole"
        :project-id="detail.project.id"
      />
      <aside v-if="showMembers" class="members-aside">
        <MembersPanel :project-id="detail.project.id" />
      </aside>
    </div>
  </section>
</template>

<style scoped>
.board-view {
  flex: 1;
  padding: 18px 22px 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: calc(100vh - 48px);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.title {
  margin: 0;
  color: #fff;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.005em;
  text-shadow: 0 1px 0 rgba(9, 30, 66, 0.18);
}

.role {
  flex: 0 0 auto;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}
.role--owner {
  background: rgba(255, 255, 255, 0.24);
}
.role--editor {
  background: rgba(255, 255, 255, 0.18);
}
.role--viewer {
  background: rgba(255, 255, 255, 0.12);
}

.head-right {
  display: flex;
  gap: 8px;
}

.members-btn {
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 0.45rem 0.85rem;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.005em;
  transition: background 0.12s ease;
}
.members-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.26);
}
.members-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.state {
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
  font-weight: 500;
  border-radius: 8px;
  font-size: 0.92rem;
  width: max-content;
  max-width: 100%;
}
.state--error { background: rgba(176, 70, 50, 0.92); }

.layout {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: stretch;
}
.layout--with-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 14px;
  align-items: flex-start;
}
@media (max-width: 880px) {
  .layout--with-panel {
    grid-template-columns: 1fr;
  }
}

.members-aside {
  align-self: flex-start;
}
</style>
