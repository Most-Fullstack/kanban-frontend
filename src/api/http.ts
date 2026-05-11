import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

export const http = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

let onForbidden: ((err: AxiosError) => void) | null = null

export function setForbiddenHandler(handler: (err: AxiosError) => void) {
  onForbidden = handler
}

let tokenGetter: (() => string | null) | null = null

export function setTokenGetter(getter: () => string | null) {
  tokenGetter = getter
}

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenGetter ? tokenGetter() : null
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && onUnauthorized) {
      onUnauthorized()
    } else if (error.response?.status === 403 && onForbidden) {
      onForbidden(error)
    }
    return Promise.reject(error)
  },
)
