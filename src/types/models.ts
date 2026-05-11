export interface User {
  id: number | string
  email: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface AuthCredentials {
  email: string
  password: string
}

export interface PersistedAuth {
  token: string
  user: User
}
