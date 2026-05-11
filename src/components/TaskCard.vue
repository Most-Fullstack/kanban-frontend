<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ProjectMember, Role, Task, UpdateTaskPayload } from '../api/types'

const props = defineProps<{
  task: Task
  members: ProjectMember[]
  callerRole: Role
}>()

const emit = defineEmits<{
  (e: 'update', id: Task['id'], partial: UpdateTaskPayload): void
  (e: 'remove', id: Task['id']): void
  (e: 'assignee-click', id: Task['id']): void
}>()

const isOptimistic = computed(() => typeof props.task.id === 'string')
const isViewer = computed(() => props.callerRole === 'viewer')
const isReadOnly = computed(() => isViewer.value || isOptimistic.value)

const assignee = computed(() =>
  props.task.assigneeId === null
    ? null
    : props.members.find((m) => m.userId === props.task.assigneeId) ?? null,
)

const assigneeLabel = computed(() => {
  if (!assignee.value) return 'Unassigned'
  const at = assignee.value.email.indexOf('@')
  return at >= 0 ? assignee.value.email.slice(0, at) : assignee.value.email
})

const assigneeInitials = computed(() => {
  if (!assignee.value) return '·'
  const local = assigneeLabel.value
  const cleaned = local.replace(/[^a-zA-Z0-9]+/g, ' ').trim()
  if (!cleaned) return '·'
  const parts = cleaned.split(/\s+/)
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase()
  }
  return (parts[0]![0]! + parts[1]![0]!).toUpperCase()
})

const titleEl = ref<HTMLElement | null>(null)
const descEl = ref<HTMLElement | null>(null)

watch(
  () => props.task.title,
  (next) => {
    if (titleEl.value && titleEl.value.innerText !== next) {
      titleEl.value.innerText = next
    }
  },
)
watch(
  () => props.task.description,
  (next) => {
    if (descEl.value && descEl.value.innerText !== next) {
      descEl.value.innerText = next
    }
  },
)

function handleTitleBlur(e: FocusEvent) {
  const target = e.target as HTMLElement
  const next = target.innerText.trim()
  if (next === props.task.title) return
  emit('update', props.task.id, { title: next })
}

function handleDescriptionBlur(e: FocusEvent) {
  const target = e.target as HTMLElement
  const next = target.innerText
  if (next === props.task.description) return
  emit('update', props.task.id, { description: next })
}

function handleAssigneeClick() {
  if (isReadOnly.value) return
  emit('assignee-click', props.task.id)
}

function handleRemove() {
  emit('remove', props.task.id)
}
</script>

<template>
  <article
    class="task-card"
    :class="{
      'task-card--readonly': isReadOnly,
      'task-card--optimistic': isOptimistic,
    }"
    :draggable="!isReadOnly"
    :data-task-id="task.id"
  >
    <div class="row row--head">
      <template v-if="isReadOnly">
        <div class="title title--static" data-field="title">{{ task.title }}</div>
      </template>
      <template v-else>
        <div
          ref="titleEl"
          class="title"
          data-field="title"
          contenteditable="true"
          spellcheck="false"
          @blur="handleTitleBlur"
        >{{ task.title }}</div>
      </template>

      <button
        v-if="!isReadOnly"
        type="button"
        class="remove"
        aria-label="Delete task"
        @click.stop="handleRemove"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4Zm-2 6h10l-1 11H8Z" />
        </svg>
      </button>
    </div>

    <template v-if="isReadOnly">
      <div
        v-if="task.description"
        class="desc desc--static"
        data-field="description"
      >{{ task.description }}</div>
    </template>
    <template v-else>
      <div
        ref="descEl"
        class="desc"
        data-field="description"
        contenteditable="true"
        spellcheck="false"
        :data-placeholder="'Add a description…'"
        @blur="handleDescriptionBlur"
      >{{ task.description }}</div>
    </template>

    <footer class="row row--foot">
      <button
        type="button"
        class="assignee"
        :class="{ 'assignee--empty': !assignee, 'assignee--readonly': isReadOnly }"
        :disabled="isReadOnly"
        data-role="assignee-chip"
        :title="assignee ? assignee.email : 'Unassigned'"
        @click.stop="handleAssigneeClick"
      >
        <span class="avatar" aria-hidden="true">{{ assigneeInitials }}</span>
        <span class="assignee-label">{{ assigneeLabel }}</span>
      </button>
    </footer>
  </article>
</template>

<style scoped>
.task-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: var(--card-bg);
  border-radius: 6px;
  padding: 10px 12px 10px;
  box-shadow: var(--card-shadow);
  color: var(--text);
  transition: box-shadow 0.12s ease, transform 0.08s ease;
}
.task-card:hover:not(.task-card--readonly) {
  box-shadow: var(--card-shadow-hover);
}
.task-card--optimistic {
  opacity: 0.7;
  pointer-events: none;
}

.row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.row--head {
  justify-content: space-between;
}

.title {
  flex: 1;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text);
  line-height: 1.3;
  outline: none;
  padding: 2px 4px;
  margin: -2px -4px;
  border-radius: 4px;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.title[contenteditable="true"]:focus {
  background: var(--surface-alt);
  box-shadow: inset 0 0 0 2px var(--primary);
}

.desc {
  font-size: 0.83rem;
  font-weight: 500;
  color: var(--text-soft);
  line-height: 1.35;
  outline: none;
  padding: 2px 4px;
  margin: 0 -4px;
  border-radius: 4px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  min-height: 1.1em;
}
.desc[contenteditable="true"]:focus {
  background: var(--surface-alt);
  box-shadow: inset 0 0 0 2px var(--primary);
}
.desc[contenteditable="true"]:empty::before {
  content: attr(data-placeholder);
  color: var(--text-faint);
  font-weight: 500;
}

.remove {
  flex: 0 0 auto;
  background: transparent;
  border: none;
  padding: 2px 4px;
  color: var(--text-faint);
  border-radius: 4px;
  transition: color 0.12s ease, background 0.12s ease;
}
.remove:hover {
  color: var(--danger);
  background: var(--surface-alt);
}

.row--foot {
  align-items: center;
  justify-content: flex-start;
}

.assignee {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--surface-alt);
  border: 1px solid transparent;
  border-radius: 999px;
  padding: 2px 9px 2px 2px;
  color: var(--text-soft);
  font-size: 0.74rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.assignee:hover:not(:disabled) {
  border-color: var(--primary-soft);
  background: var(--primary-soft);
  color: var(--primary-hover);
}
.assignee:disabled,
.assignee--readonly {
  cursor: default;
}
.assignee--empty {
  color: var(--text-faint);
}

.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--primary-soft);
  color: var(--primary-hover);
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.assignee--empty .avatar {
  background: var(--border);
  color: var(--text-faint);
}

.assignee-label {
  line-height: 1;
}

.title--static,
.desc--static {
  user-select: text;
}
</style>
