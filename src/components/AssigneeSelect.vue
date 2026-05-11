<script setup lang="ts">
import { computed } from 'vue'
import type { ProjectMember } from '../api/types'

const props = defineProps<{
  value: number | null
  members: ProjectMember[]
}>()

const emit = defineEmits<{
  (e: 'change', userId: number | null): void
  (e: 'close'): void
}>()

const hasSelection = computed(() => props.value !== null)

function selectMember(userId: number) {
  emit('change', userId)
}

function clearSelection() {
  emit('change', null)
}

function labelOf(m: ProjectMember): string {
  const at = m.email.indexOf('@')
  return at >= 0 ? m.email.slice(0, at) : m.email
}
</script>

<template>
  <div class="assignee-select" role="dialog" aria-label="Assign to">
    <div class="head">
      <span class="head-title">Assign to</span>
      <button
        type="button"
        class="close-btn"
        aria-label="Close"
        data-action="close"
        @click="emit('close')"
      >&times;</button>
    </div>
    <ul class="options">
      <li>
        <button
          type="button"
          class="option"
          :class="{ 'option--selected': value === null }"
          data-option="unassigned"
          @click="clearSelection"
        >
          <span class="avatar avatar--empty" aria-hidden="true">·</span>
          <span class="label">Unassigned</span>
        </button>
      </li>
      <li v-for="m in members" :key="m.userId">
        <button
          type="button"
          class="option"
          :class="{ 'option--selected': value === m.userId }"
          :data-option="`member-${m.userId}`"
          @click="selectMember(m.userId)"
        >
          <span class="avatar" aria-hidden="true">{{ labelOf(m).slice(0, 2).toUpperCase() }}</span>
          <span class="label">{{ m.email }}</span>
        </button>
      </li>
    </ul>
    <footer v-if="hasSelection" class="foot">
      <button
        type="button"
        class="clear-btn"
        data-action="clear"
        @click="clearSelection"
      >
        Clear assignee
      </button>
    </footer>
  </div>
</template>

<style scoped>
.assignee-select {
  background: var(--surface);
  border-radius: 8px;
  padding: 8px 8px 6px;
  width: min(260px, 100%);
  box-shadow: 0 10px 30px -8px rgba(9, 30, 66, 0.35),
              0 0 0 1px rgba(9, 30, 66, 0.08);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px 4px;
}

.head-title {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-soft);
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--text-faint);
  font-size: 1rem;
  line-height: 1;
  padding: 2px 6px;
  border-radius: 4px;
}
.close-btn:hover { color: var(--text); background: var(--surface-alt); }

.options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 260px;
  overflow-y: auto;
}

.option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  background: transparent;
  border: none;
  border-radius: 6px;
  padding: 6px 8px;
  text-align: left;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text);
  transition: background 0.12s ease;
}
.option:hover { background: var(--surface-alt); }
.option--selected {
  background: var(--primary-soft);
  color: var(--primary-hover);
  font-weight: 600;
}

.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--primary-soft);
  color: var(--primary-hover);
  font-size: 0.7rem;
  font-weight: 700;
}
.avatar--empty { background: var(--border); color: var(--text-faint); }

.label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.foot {
  border-top: 1px solid var(--border);
  margin-top: 2px;
  padding-top: 4px;
}

.clear-btn {
  width: 100%;
  background: transparent;
  border: none;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--danger);
  text-align: left;
}
.clear-btn:hover { background: rgba(176, 70, 50, 0.08); }
</style>
