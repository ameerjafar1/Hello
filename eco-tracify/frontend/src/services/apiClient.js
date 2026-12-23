const RAW_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')
const API_V1_BASE = `${RAW_BASE}/api/v1`
const REQUEST_TIMEOUT_MS = 15000

export class ApiError extends Error {
  constructor(message, status = 0, code = 'REQUEST_ERROR', details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  const headers = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    const response = await fetch(`${API_V1_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: signal || controller.signal,
    })

    if (response.status === 204) {
      return null
    }

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new ApiError(
        data.message || 'Something went wrong. Please try again.',
        response.status,
        data.code || 'API_ERROR',
        data.details || null
      )
    }

    return data
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    if (error.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.', 408, 'TIMEOUT')
    }
    throw new ApiError(
      'We couldn’t reach the server. Please check your connection and try again.',
      0,
      'NETWORK_ERROR'
    )
  } finally {
    clearTimeout(timeoutId)
  }
}
