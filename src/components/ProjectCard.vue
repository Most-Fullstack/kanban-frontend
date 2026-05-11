<script setup lang="ts">
import { computed } from 'vue'
import type { ProjectSummary } from '../api/types'

const props = defineProps<{
  project: ProjectSummary
}>()

const roleLabel = computed(() => {
  const r = props.project.role
  return r.charAt(0).toUpperCase() + r.slice(1)
})

const linkTarget = computed(() => ({
  name: 'project-board' as const,
  params: { id: props.project.id },
}))
</script>

<template>
  <RouterLink :to="linkTarget" class="card" :aria-label="`Open project ${project.name}`">
    <header class="card-head">
      <h3 class="name">{{ project.name }}</h3>
      <span class="role" :class="`role--${project.role}`">{{ roleLabel }}</span>
    </header>

    <footer class="meta">
      <span class="meta-item" :title="`${project.memberCount} member${project.memberCount === 1 ? '' : 's'}`">
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
          <path fill="currentColor" d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.314 0-8 1.657-8 5v1h16v-1c0-3.343-4.686-5-8-5Z" />
        </svg>
        <span>{{ project.memberCount }}</span>
      </span>
      <span class="meta-item" :title="`${project.taskCount} task${project.taskCount === 1 ? '' : 's'}`">
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
          <rect x="4" y="5" width="6" height="14" rx="1.5" fill="currentColor" />
          <rect x="14" y="5" width="6" height="9" rx="1.5" fill="currentColor" />
        </svg>
        <span>{{ project.taskCount }}</span>
      </span>
    </footer>
  </RouterLink>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  background: var(--card-bg);
  border-radius: 8px;
  padding: 14px 14px 12px;
  min-height: 110px;
  text-decoration: none;
  color: var(--text);
  box-shadow: var(--card-shadow);
  transition: box-shadow 0.12s ease, transform 0.08s ease;
}
.card:hover {
  box-shadow: var(--card-shadow-hover);
  transform: translateY(-1px);
}
.card:active {
  transform: translateY(0);
}

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.name {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text);
  letter-spacing: -0.005em;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.role {
  flex: 0 0 auto;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 10px;
  background: var(--surface-alt);
  color: var(--text-soft);
}
.role--owner {
  background: rgba(0, 121, 191, 0.14);
  color: var(--primary-hover);
}
.role--editor {
  background: rgba(0, 121, 191, 0.08);
  color: var(--primary);
}
.role--viewer {
  background: rgba(94, 108, 132, 0.14);
  color: var(--text-soft);
}

.meta {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--text-soft);
  font-size: 0.78rem;
  font-weight: 600;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
</style>
