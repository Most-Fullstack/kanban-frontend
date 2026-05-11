<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useProjectsStore } from '../stores/projects'
import { useTasksStore } from '../stores/tasks'

const auth = useAuthStore()
const projects = useProjectsStore()
const tasks = useTasksStore()
const router = useRouter()

async function handleLogout() {
  await auth.logout()
  projects.reset()
  tasks.reset()
  router.push({ name: 'login' })
}
</script>

<template>
  <header class="nav">
    <div class="nav-inner">
      <RouterLink to="/projects" class="brand" aria-label="Projects home">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="14" height="14">
            <rect x="4" y="5" width="6" height="14" rx="1.5" fill="currentColor" />
            <rect x="14" y="5" width="6" height="9" rx="1.5" fill="currentColor" />
          </svg>
        </span>
        <span class="brand-word">Board</span>
      </RouterLink>

      <div class="actions" v-if="auth.isAuthenticated">
        <span class="email" :title="auth.user?.email">{{ auth.user?.email }}</span>
        <button type="button" class="logout" @click="handleLogout">Sign out</button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 20;
  width: 100%;
  background: var(--primary-hover);
  box-shadow: 0 1px 0 rgba(9, 30, 66, 0.25), 0 2px 4px rgba(9, 30, 66, 0.18);
}

.nav-inner {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1rem;
  gap: 1rem;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: #fff;
  font-weight: 700;
  font-size: 1.05rem;
  letter-spacing: -0.005em;
  border: none;
  padding: 0.25rem 0.4rem;
  border-radius: 4px;
  transition: background 0.15s ease;
}
.brand:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
}

.brand-mark {
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
  border-radius: 4px;
}

.brand-word {
  font-weight: 700;
  line-height: 1;
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.email {
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.82rem;
  font-weight: 500;
  max-width: 22ch;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.logout {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.55);
  color: #fff;
  padding: 0.32rem 0.7rem;
  border-radius: 4px;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.08s ease;
}
.logout:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: #fff;
}
.logout:active { transform: translateY(1px); }

@media (max-width: 540px) {
  .email { max-width: 14ch; font-size: 0.78rem; }
  .nav-inner { padding: 0 0.65rem; }
}
</style>
