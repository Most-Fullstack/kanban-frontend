<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useProjectsStore } from '../stores/projects'
import ProjectCard from '../components/ProjectCard.vue'

const store = useProjectsStore()

const newName = ref('')
const submitting = ref(false)
const formError = ref<string | null>(null)

onMounted(() => {
  store.fetchAll()
})

async function handleCreate() {
  formError.value = null
  const trimmed = newName.value.trim()
  if (!trimmed) {
    formError.value = 'Name is required'
    return
  }
  submitting.value = true
  try {
    await store.create(trimmed)
    newName.value = ''
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Could not create project'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="projects">
    <header class="head">
      <h1 class="title">Projects</h1>
    </header>

    <form class="create" @submit.prevent="handleCreate" novalidate>
      <input
        v-model="newName"
        type="text"
        placeholder="Name a new project…"
        aria-label="New project name"
        :disabled="submitting"
        maxlength="200"
      />
      <button type="submit" :disabled="submitting">
        {{ submitting ? 'Creating…' : 'Create project' }}
      </button>
    </form>
    <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>

    <div v-if="store.loading && store.projects.length === 0" class="state">Loading projects…</div>
    <div v-else-if="store.error" class="state state--error" role="alert">{{ store.error }}</div>
    <div v-else-if="store.projects.length === 0" class="state state--empty">
      No projects yet. Create your first one above.
    </div>

    <ul v-else class="grid">
      <li v-for="project in store.projects" :key="project.id">
        <ProjectCard :project="project" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.projects {
  flex: 1;
  padding: 22px 22px 32px;
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 48px);
}

.head {
  margin-bottom: 16px;
}

.title {
  margin: 0;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.01em;
  text-shadow: 0 1px 0 rgba(9, 30, 66, 0.18);
}

.create {
  display: flex;
  gap: 10px;
  margin-bottom: 6px;
  max-width: 520px;
}

.create input {
  flex: 1;
  background: var(--surface);
  border: 1.5px solid transparent;
  border-radius: 6px;
  padding: 0.6rem 0.75rem;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text);
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
.create input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-soft);
}
.create input::placeholder {
  color: var(--text-faint);
  font-weight: 500;
}

.create button {
  background: var(--primary);
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 0 1.1rem;
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.005em;
  transition: background 0.12s ease, transform 0.08s ease;
}
.create button:hover:not(:disabled) { background: var(--primary-hover); }
.create button:active:not(:disabled) { transform: translateY(1px); }
.create button:disabled { opacity: 0.55; cursor: not-allowed; }

.form-error {
  margin: 6px 0 0;
  color: #ffd7cf;
  font-size: 0.85rem;
  font-weight: 600;
}

.state {
  margin: 22px 0 0;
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
.state--empty { background: rgba(255, 255, 255, 0.14); }

.grid {
  list-style: none;
  margin: 22px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px;
}
</style>
