<script setup lang="ts">
import { computed } from 'vue'
import type { Role } from '../api/types'

const props = defineProps<{
  value: Role
  disabled: boolean
  disableOwnerOption?: boolean
}>()

const emit = defineEmits<{
  (e: 'change', role: Role): void
}>()

const roles: Role[] = ['owner', 'editor', 'viewer']

const visibleRoles = computed<Role[]>(() =>
  props.disableOwnerOption ? roles.filter((r) => r !== 'owner') : roles,
)

function handleChange(e: Event) {
  const next = (e.target as HTMLSelectElement).value as Role
  if (next !== props.value) emit('change', next)
}
</script>

<template>
  <span v-if="disabled" :class="['role-pill', `role-pill--${value}`]" data-role="role-pill">
    {{ value }}
  </span>
  <select
    v-else
    :class="['role-select', `role-select--${value}`]"
    data-role="role-select"
    :value="value"
    @change="handleChange"
  >
    <option v-for="r in visibleRoles" :key="r" :value="r">{{ r }}</option>
  </select>
</template>

<style scoped>
.role-pill {
  display: inline-flex;
  align-items: center;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 10px;
  background: var(--surface-alt);
  color: var(--text-soft);
}
.role-pill--owner  { background: var(--primary-soft); color: var(--primary-hover); }
.role-pill--editor { background: rgba(0, 121, 191, 0.08); color: var(--text); }
.role-pill--viewer { background: var(--surface-alt); color: var(--text-faint); }

.role-select {
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 6px;
  cursor: pointer;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
.role-select:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-soft);
}
</style>
