<script lang="ts">
export interface RectLike { top: number; height: number }

// Exported for unit tests. First card whose vertical midpoint is below the
// cursor wins the insertion slot; a cursor below all midpoints drops at the
// end of the column.
export function computeDropIndex(rects: RectLike[], clientY: number): number {
  for (let i = 0; i < rects.length; i++) {
    const mid = rects[i]!.top + rects[i]!.height / 2
    if (clientY < mid) return i
  }
  return rects.length
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ProjectMember, Role, Status, Task, UpdateTaskPayload } from '../api/types'
import { useTasksStore } from '../stores/tasks'
import TaskCard from './TaskCard.vue'
import AssigneeSelect from './AssigneeSelect.vue'

const props = defineProps<{
  tasks: Task[]
  members: ProjectMember[]
  callerRole: Role
  projectId: number
}>()

const tasksStore = useTasksStore()

const COLUMNS: { status: Status; label: string }[] = [
  { status: 'todo',  label: 'To Do' },
  { status: 'doing', label: 'Doing' },
  { status: 'done',  label: 'Done' },
]

const isViewer = computed(() => props.callerRole === 'viewer')

function columnTasks(status: Status): Task[] {
  return props.tasks
    .filter((t) => t.status === status)
    .slice()
    .sort((a, b) => a.position - b.position)
}

interface DragState {
  taskId: Task['id']
  fromStatus: Status
}
const dragState = ref<DragState | null>(null)

interface DropIndicator {
  status: Status
  index: number
}
const dropIndicator = ref<DropIndicator | null>(null)

// Card refs per column, recorded on mount via ref function. We compare cursor
// clientY against each card's bounding-rect midpoint to compute an insertion
// index — first card whose midpoint is below the cursor wins; cursor below all
// midpoints drops at the column tail.
const columnCardRefs = ref<Record<Status, HTMLElement[]>>({
  todo:  [],
  doing: [],
  done:  [],
})

function setCardRef(status: Status, index: number, el: unknown) {
  const arr = columnCardRefs.value[status]
  if (!(el instanceof HTMLElement)) {
    arr.splice(index, 1)
    return
  }
  arr[index] = el
}

function handleDragStart(e: DragEvent, taskId: Task['id'], fromStatus: Status) {
  if (isViewer.value) {
    e.preventDefault()
    return
  }
  if (typeof taskId === 'string') {
    e.preventDefault()
    return
  }
  dragState.value = { taskId, fromStatus }
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(taskId))
  }
}

function handleDragEnd() {
  dragState.value = null
  dropIndicator.value = null
}

function handleDragOver(e: DragEvent, status: Status) {
  const drag = dragState.value
  if (isViewer.value || !drag) return
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'

  const cards = columnCardRefs.value[status].filter((el): el is HTMLElement => !!el)
  // Exclude the dragged card itself from index math when in the source column
  const filtered = drag.fromStatus === status
    ? cards.filter((el) => el.dataset.taskId !== String(drag.taskId))
    : cards
  const rects = filtered.map((el) => {
    const r = el.getBoundingClientRect()
    return { top: r.top, height: r.height }
  })
  const idx = computeDropIndex(rects, e.clientY)
  dropIndicator.value = { status, index: idx }
}

function handleDragLeave(e: DragEvent, status: Status) {
  const related = e.relatedTarget as Node | null
  const container = e.currentTarget as HTMLElement
  if (related && container.contains(related)) return
  if (dropIndicator.value?.status === status) {
    dropIndicator.value = null
  }
}

async function handleDrop(e: DragEvent, toStatus: Status) {
  if (isViewer.value || !dragState.value) return
  e.preventDefault()

  const drag = dragState.value
  const indicator = dropIndicator.value
  dragState.value = null
  dropIndicator.value = null

  if (typeof drag.taskId !== 'number') return
  const toIndex = indicator?.status === toStatus ? indicator.index : columnTasks(toStatus).length

  if (drag.fromStatus === toStatus) {
    const current = columnTasks(toStatus)
    const currentIndex = current.findIndex((t) => t.id === drag.taskId)
    if (currentIndex === -1) return
    if (currentIndex === toIndex || currentIndex === toIndex - 1) return
    const without = current.filter((t) => t.id !== drag.taskId)
    const insertAt = toIndex > currentIndex ? toIndex - 1 : toIndex
    const moving = current[currentIndex]!
    without.splice(insertAt, 0, moving)
    const orderedIds = without
      .map((t) => t.id)
      .filter((id): id is number => typeof id === 'number')
    try {
      await tasksStore.reorder(props.projectId, toStatus, orderedIds)
    } catch {
      // store handles rollback + error surface
    }
  } else {
    try {
      await tasksStore.move(drag.taskId, toStatus, toIndex)
    } catch {
      // store handles rollback + error surface
    }
  }
}

// New-task composer state, scoped per column.
const composerTitles = ref<Record<Status, string>>({ todo: '', doing: '', done: '' })
const composerSubmitting = ref<Record<Status, boolean>>({ todo: false, doing: false, done: false })
const composerErrors = ref<Record<Status, string | null>>({ todo: null, doing: null, done: null })

async function submitComposer(status: Status) {
  const trimmed = composerTitles.value[status].trim()
  if (!trimmed) {
    composerErrors.value = { ...composerErrors.value, [status]: 'Title is required' }
    return
  }
  composerSubmitting.value = { ...composerSubmitting.value, [status]: true }
  composerErrors.value = { ...composerErrors.value, [status]: null }
  try {
    await tasksStore.create({
      projectID: props.projectId,
      title: trimmed,
      status,
    })
    composerTitles.value = { ...composerTitles.value, [status]: '' }
  } catch (e) {
    composerErrors.value = {
      ...composerErrors.value,
      [status]: e instanceof Error ? e.message : 'Failed to create task',
    }
  } finally {
    composerSubmitting.value = { ...composerSubmitting.value, [status]: false }
  }
}

function handleCardUpdate(id: Task['id'], partial: UpdateTaskPayload) {
  if (typeof id !== 'number') return
  void tasksStore.update(id, partial)
}

function handleCardRemove(id: Task['id']) {
  if (typeof id !== 'number') return
  void tasksStore.remove(id)
}

// AssigneeSelect rendered as a fixed centered popover. Rect-based anchoring
// was considered but rejected: the chip is small, the popover is taller than
// the chip, and a centered modal is the simplest layout that doesn't get
// clipped by column scroll containers. This is documented in the wave-5 report.
const assigneePopoverTaskId = ref<number | null>(null)

const popoverTask = computed<Task | null>(() => {
  const id = assigneePopoverTaskId.value
  if (id === null) return null
  return props.tasks.find((t) => t.id === id) ?? null
})

function handleAssigneeClick(id: Task['id']) {
  if (typeof id !== 'number') return
  if (isViewer.value) return
  assigneePopoverTaskId.value = id
}

function closeAssigneePopover() {
  assigneePopoverTaskId.value = null
}

function handleAssigneeChange(userId: number | null) {
  const task = popoverTask.value
  assigneePopoverTaskId.value = null
  if (!task) return
  if (typeof task.id !== 'number') return
  if (task.assigneeId === userId) return
  void tasksStore.update(task.id, { assigneeId: userId })
}
</script>

<template>
  <div class="board" :class="{ 'board--viewer': isViewer }">
    <section
      v-for="col in COLUMNS"
      :key="col.status"
      class="column"
      :data-column="col.status"
      @dragover="handleDragOver($event, col.status)"
      @dragleave="handleDragLeave($event, col.status)"
      @drop="handleDrop($event, col.status)"
    >
      <header class="column-head">
        <h2 class="column-title">{{ col.label }}</h2>
        <span class="column-count">{{ columnTasks(col.status).length }}</span>
      </header>

      <div class="column-body">
        <template v-for="(t, idx) in columnTasks(col.status)" :key="t.id">
          <div
            v-if="dropIndicator && dropIndicator.status === col.status && dropIndicator.index === idx"
            class="drop-indicator"
            aria-hidden="true"
          />
          <div
            :ref="(el) => setCardRef(col.status, idx, el)"
            class="card-slot"
            :data-task-id="t.id"
            @dragstart="handleDragStart($event, t.id, col.status)"
            @dragend="handleDragEnd"
          >
            <TaskCard
              :task="t"
              :members="members"
              :caller-role="callerRole"
              @update="handleCardUpdate"
              @remove="handleCardRemove"
              @assignee-click="handleAssigneeClick"
            />
          </div>
        </template>
        <div
          v-if="dropIndicator && dropIndicator.status === col.status && dropIndicator.index === columnTasks(col.status).length"
          class="drop-indicator"
          aria-hidden="true"
        />

        <p v-if="columnTasks(col.status).length === 0 && !isViewer" class="empty">
          Drop here or add a task below.
        </p>
      </div>

      <form
        v-if="!isViewer"
        class="composer-form"
        @submit.prevent="submitComposer(col.status)"
        novalidate
      >
        <input
          v-model="composerTitles[col.status]"
          type="text"
          :placeholder="`Add to ${col.label.toLowerCase()}…`"
          :aria-label="`New task title in ${col.label}`"
          :disabled="composerSubmitting[col.status]"
          maxlength="200"
        />
        <button type="submit" :disabled="composerSubmitting[col.status]">
          {{ composerSubmitting[col.status] ? 'Adding…' : 'Add' }}
        </button>
        <p v-if="composerErrors[col.status]" class="composer-error" role="alert">
          {{ composerErrors[col.status] }}
        </p>
      </form>
    </section>

    <div
      v-if="popoverTask"
      class="assignee-popover-backdrop"
      role="presentation"
      @click.self="closeAssigneePopover"
    >
      <div class="assignee-popover-anchor">
        <AssigneeSelect
          :value="popoverTask.assigneeId"
          :members="members"
          @change="handleAssigneeChange"
          @close="closeAssigneePopover"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.board {
  display: grid;
  grid-template-columns: repeat(3, minmax(260px, 1fr));
  gap: 14px;
  width: 100%;
  align-items: flex-start;
}

.column {
  background: var(--list-bg);
  border-radius: 8px;
  padding: 10px 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 120px;
  transition: background 0.12s ease;
}
.column:hover {
  background: var(--list-bg-hover);
}

.column-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px;
}

.column-title {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--list-header);
  text-transform: uppercase;
}

.column-count {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--text-soft);
  background: rgba(9, 30, 66, 0.06);
  padding: 2px 8px;
  border-radius: 999px;
}

.column-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 8px;
}

.card-slot {
  cursor: grab;
}
.card-slot:active {
  cursor: grabbing;
}
.board--viewer .card-slot {
  cursor: default;
}

.drop-indicator {
  height: 4px;
  border-radius: 2px;
  background: var(--drop-outline);
  margin: 1px 4px;
}

.empty {
  margin: 4px 4px;
  padding: 8px;
  color: var(--text-faint);
  font-size: 0.8rem;
  font-weight: 500;
  font-style: italic;
}

.composer-form {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 6px;
  padding: 6px;
  background: var(--surface);
  border-radius: 6px;
  box-shadow: var(--card-shadow);
}

.composer-form input {
  flex: 1 1 60%;
  background: var(--surface);
  border: 1.5px solid transparent;
  border-radius: 4px;
  padding: 0.5rem 0.6rem;
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--text);
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
.composer-form input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-soft);
}

.composer-form button[type="submit"] {
  background: var(--primary);
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 0.4rem 0.85rem;
  font-size: 0.82rem;
  font-weight: 600;
}
.composer-form button[type="submit"]:hover:not(:disabled) {
  background: var(--primary-hover);
}
.composer-form button[type="submit"]:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.composer-error {
  margin: 2px 0 0;
  flex-basis: 100%;
  color: var(--danger);
  font-size: 0.8rem;
  font-weight: 600;
}

.assignee-popover-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(9, 30, 66, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 60;
  padding: 1rem;
}

.assignee-popover-anchor {
  /* Container exists so future refactors can swap a rect-anchored position
     without rewriting the AssigneeSelect itself. */
}
</style>
