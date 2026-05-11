import { http } from './http'
import type { AuthCredentials, AuthResponse } from '../types/models'

export async function register(credentials: AuthCredentials): Promise<AuthResponse> {
  const { data } = await http.post<AuthResponse>('/auth/register', credentials)
  return data
}

export async function login(credentials: AuthCredentials): Promise<AuthResponse> {
  const { data } = await http.post<AuthResponse>('/auth/login', credentials)
  return data
}

export async function logout(): Promise<void> {
  await http.post('/auth/logout')
}
