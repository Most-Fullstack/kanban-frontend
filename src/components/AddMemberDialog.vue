<script setup lang="ts">
import { ref } from 'vue'
import { useProjectsStore } from '../stores/projects'
import type { Role } from '../api/types'

const props = defineProps<{
  projectId: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const projectsStore = useProjectsStore()

const email = ref('')
const role = ref<Role>('editor')
const submitting = ref(false)
const formError = ref<string | null>(null)

interface AxiosLikeError {
  isAxiosError?: true
  response?: { status?: number }
}

function isNotFound(e: unknown): boolean {
  const ax = e as AxiosLikeError
  return ax?.isAxiosError === true && ax.response?.status === 404
}

function messageOf(e: unknown, fallback: string): string {
  if (isNotFound(e)) return 'No registered user with that email'
  return e instanceof Error ? e.message : fallback
}

async function onSubmit() {
  formError.value = null
  const trimmed = email.value.trim()
  if (!trimmed) {
    formError.value = 'Email is required'
    return
  }
  submitting.value = true
  try {
    await projectsStore.addMember(props.projectId, trimmed, role.value)
    emit('close')
  } catch (e) {
    formError.value = messageOf(e, 'Could not add member')
  } finally {
    submitting.value = false
  }
}

function onCancel() {
  emit('close')
}
</script>

<template>
  <div class="dialog-backdrop" role="dialog" aria-modal="true" aria-label="Invite member">
    <form class="dialog" @submit.prevent="onSubmit" novalidate>
      <header class="dialog-head">
        <h2 class="dialog-title">Invite a member</h2>
      </header>

      <label class="field">
        <span class="field-label">Email</span>
        <input
          v-model="email"
          type="email"
          autocomplete="off"
          :disabled="submitting"
          placeholder="teammate@example.com"
          maxlength="254"
        />
      </label>

      <label class="field">
        <span class="field-label">Role</span>
        <select v-model="role" :disabled="submitting">
          <option value="editor">editor</option>
          <option value="viewer">viewer</option>
        </select>
      </label>

      <p v-if="formError" class="dialog-error" role="alert">{{ formError }}</p>

      <footer class="dialog-foot">
        <button
          type="button"
          class="btn btn--ghost"
          data-action="cancel"
          :disabled="submitting"
          @click="onCancel"
        >
          Cancel
        </button>
        <button type="submit" class="btn btn--primary" :disabled="submitting">
          {{ submitting ? 'Inviting…' : 'Invite' }}
        </button>
      </footer>
    </form>
  </div>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(9, 30, 66, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
  padding: 1rem;
}

.dialog {
  background: var(--surface);
  border-radius: 8px;
  padding: 20px 22px 16px;
  width: min(420px, 100%);
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 10px 30px -8px rgba(9, 30, 66, 0.35),
              0 0 0 1px rgba(9, 30, 66, 0.08);
}

.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dialog-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--text);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--text-soft);
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.field input,
.field select {
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: 6px;
  padding: 0.5rem 0.6rem;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text);
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
.field input:focus,
.field select:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-soft);
}

.dialog-error {
  margin: 0;
  color: var(--danger);
  font-size: 0.82rem;
  font-weight: 600;
}

.dialog-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.btn {
  border: none;
  border-radius: 6px;
  padding: 0.45rem 0.95rem;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.005em;
  transition: background 0.12s ease, color 0.12s ease;
}
.btn--primary {
  background: var(--primary);
  color: #fff;
}
.btn--primary:hover:not(:disabled) { background: var(--primary-hover); }
.btn--ghost {
  background: transparent;
  color: var(--text-soft);
}
.btn--ghost:hover:not(:disabled) {
  color: var(--text);
  background: var(--surface-alt);
}
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
</style>
