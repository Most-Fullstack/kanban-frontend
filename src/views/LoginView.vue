<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const submitting = ref(false)
const errorMessage = ref<string | null>(null)

async function handleSubmit() {
  errorMessage.value = null
  if (!email.value.trim() || !password.value) {
    errorMessage.value = 'Email and password are required'
    return
  }
  submitting.value = true
  try {
    await auth.login({ email: email.value.trim(), password: password.value })
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/projects'
    router.push(redirect)
  } catch (e: unknown) {
    if (axios.isAxiosError(e)) {
      const data = e.response?.data as { message?: string; error?: string } | undefined
      errorMessage.value = data?.message || data?.error || 'Sign in failed'
    } else {
      errorMessage.value = 'Sign in failed'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <article class="card">
    <header class="card-header">
      <div class="logo" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20">
          <rect x="4" y="5" width="6" height="14" rx="1.5" fill="currentColor" />
          <rect x="14" y="5" width="6" height="9" rx="1.5" fill="currentColor" />
        </svg>
      </div>
      <h1 class="brand">Board</h1>
      <p class="tagline">Log in to keep moving.</p>
    </header>

    <form class="form" @submit.prevent="handleSubmit" novalidate>
      <label class="field">
        <span class="field-label">Email</span>
        <input
          v-model="email"
          type="email"
          required
          autocomplete="email"
          spellcheck="false"
          placeholder="you@example.com"
        />
      </label>
      <label class="field">
        <span class="field-label">Password</span>
        <input
          v-model="password"
          type="password"
          required
          autocomplete="current-password"
          placeholder="Your password"
        />
      </label>

      <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

      <button type="submit" class="submit" :disabled="submitting">
        {{ submitting ? 'Signing in…' : 'Log in' }}
      </button>
    </form>

    <footer class="card-footer">
      <p>
        Don't have an account?
        <RouterLink to="/register">Sign up</RouterLink>
      </p>
    </footer>
  </article>
</template>

<style scoped>
.card {
  width: 100%;
  max-width: 360px;
  background: var(--surface);
  padding: 2rem 1.75rem 1.75rem;
  border-radius: 8px;
  box-shadow:
    0 8px 16px -4px rgba(9, 30, 66, 0.25),
    0 0 0 1px rgba(9, 30, 66, 0.08);
}

.card-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.logo {
  width: 36px;
  height: 36px;
  margin: 0 auto 0.65rem;
  background: var(--primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}

.brand {
  margin: 0;
  font-size: 1.7rem;
  font-weight: 700;
  color: var(--primary);
  letter-spacing: -0.015em;
  line-height: 1.1;
}

.tagline {
  margin: 0.4rem 0 0;
  color: var(--text-soft);
  font-size: 0.9rem;
  font-weight: 500;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-soft);
  letter-spacing: 0.005em;
}

.field input {
  width: 100%;
  background: var(--surface-alt);
  border: 1.5px solid var(--border);
  border-radius: 4px;
  padding: 0.6rem 0.7rem;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text);
  transition: border-color 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
}
.field input:focus {
  outline: none;
  background: #fff;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-soft);
}
.field input::placeholder {
  color: var(--text-faint);
  font-weight: 500;
}

.error {
  margin: 0;
  color: var(--danger);
  font-size: 0.85rem;
  font-weight: 600;
}

.submit {
  margin-top: 0.25rem;
  padding: 0.7rem 1rem;
  background: var(--primary);
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: 0.005em;
  transition: background 0.12s ease, transform 0.08s ease;
}
.submit:hover:not(:disabled) { background: var(--primary-hover); }
.submit:active:not(:disabled) { transform: translateY(1px); }
.submit:disabled { opacity: 0.55; cursor: not-allowed; }

.card-footer {
  margin-top: 1.4rem;
  text-align: center;
}
.card-footer p {
  margin: 0;
  color: var(--text-soft);
  font-size: 0.88rem;
  font-weight: 500;
}
</style>
