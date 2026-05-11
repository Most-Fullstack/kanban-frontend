import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { setTokenGetter, setUnauthorizedHandler, setForbiddenHandler } from './api/http'
import { useAuthStore } from './stores/auth'
import { useProjectsStore } from './stores/projects'
import { useTasksStore } from './stores/tasks'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)

const auth = useAuthStore()
const projects = useProjectsStore()
const tasks = useTasksStore()

setTokenGetter(() => auth.token)
setUnauthorizedHandler(() => {
  auth.clear()
  projects.reset()
  tasks.reset()
  if (router.currentRoute.value.name !== 'login') {
    router.push({ name: 'login' })
  }
})

setForbiddenHandler(() => {
  // No toast lib is installed; a console.warn is the documented stand-in
  // until one lands. The hook still refetches role for the current board so
  // the UI re-renders permission-gated affordances.
  console.warn('Insufficient permission')
  const current = router.currentRoute.value
  if (current.name === 'project-board') {
    const rawId = current.params.id
    const id = typeof rawId === 'string' ? Number(rawId) : NaN
    if (Number.isFinite(id)) {
      void projects.fetchOne(id)
    }
  }
})

app.use(router)
app.mount('#app')
