import { apiRequest } from './apiClient.js'

const TOKEN_STORAGE_KEY = 'ecotrackify_token'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    }
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage errors gracefully
  }
}

export function registerAccount({ name, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { name: name?.trim() || '', email: email.trim(), password },
  })
}

export function loginAccount({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email: email.trim(), password },
  })
}

export function forgotPasswordRequest({ email }) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email: email.trim() },
  })
}

export function resetPasswordRequest({ token, password }) {
  return apiRequest(`/auth/reset-password/${encodeURIComponent(token.trim())}`, {
    method: 'POST',
    body: { password },
  })
}

export function fetchCurrentUser(token) {
  return apiRequest('/auth/me', {
    method: 'GET',
    token,
  })
}

export function logoutAccount(token) {
  return apiRequest('/auth/logout', {
    method: 'POST',
    token,
  })
}
