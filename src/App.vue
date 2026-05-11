<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import NavBar from './components/NavBar.vue'

const route = useRoute()
const isAuthPage = computed(() => route.name === 'login' || route.name === 'register')
</script>

<template>
  <div class="app" :class="{ 'app--auth': isAuthPage }">
    <NavBar v-if="!isAuthPage" />
    <main class="content" :class="{ 'content--auth': isAuthPage }">
      <RouterView v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>
  </div>
</template>

<style>
:root {
  --board-bg:         #026AA7;
  --board-bg-top:     #0079BF;
  --list-bg:          #EBECF0;
  --list-bg-hover:    #DFE1E6;
  --list-header:      #172B4D;
  --card-bg:          #FFFFFF;
  --card-shadow:      0 1px 0 rgba(9, 30, 66, 0.25);
  --card-shadow-hover:0 4px 8px -2px rgba(9, 30, 66, 0.25), 0 0 0 1px rgba(9, 30, 66, 0.08);
  --text:             #172B4D;
  --text-soft:        #5E6C84;
  --text-faint:       #97A0AF;
  --primary:          #0079BF;
  --primary-hover:    #026AA7;
  --primary-soft:     rgba(0, 121, 191, 0.12);
  --surface:          #FFFFFF;
  --surface-alt:      #F4F5F7;
  --border:           #DFE1E6;
  --danger:           #B04632;
  --drop-outline:     rgba(0, 121, 191, 0.55);

  --sans: 'Plus Jakarta Sans', 'Plus Jakarta Sans Placeholder', sans-serif;

  font-family: var(--sans);
  color: var(--text);
  color-scheme: light;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

*, *::before, *::after { box-sizing: border-box; }

html, body, #app {
  margin: 0;
  padding: 0;
  min-height: 100vh;
}

body {
  background: var(--board-bg);
  background-image: linear-gradient(180deg, var(--board-bg-top) 0%, var(--board-bg) 320px);
  background-attachment: fixed;
  color: var(--text);
}

a {
  color: var(--primary);
  text-decoration: none;
  font-weight: 600;
  transition: color 0.15s ease;
}
a:hover { color: var(--primary-hover); }

button {
  font-family: inherit;
  cursor: pointer;
}

input, textarea {
  font-family: inherit;
  color: var(--text);
}

::selection {
  background: var(--primary);
  color: #fff;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}
.page-enter-from { opacity: 0; transform: translateY(6px); }
.page-leave-to   { opacity: 0; transform: translateY(-6px); }
</style>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.content {
  flex: 1;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.content--auth {
  align-items: center;
  justify-content: center;
  padding: 2.5rem 1.25rem;
}

.app--auth {
  background: var(--board-bg);
  background-image: linear-gradient(180deg, var(--board-bg-top) 0%, var(--board-bg) 60%);
}
</style>
