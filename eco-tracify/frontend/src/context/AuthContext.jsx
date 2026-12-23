import { useCallback, useEffect, useState } from 'react'
import { AuthContext } from './authContext.js'
import {
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
  loginAccount,
  logoutAccount,
  registerAccount,
  setStoredToken,
} from '../services/authService.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => getStoredToken())
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()))
  const [deactivatedMessage, setDeactivatedMessage] = useState('')

  useEffect(() => {
    let active = true

    async function hydrateSession() {
      const storedToken = getStoredToken()
      if (!storedToken) {
        if (active) setInitializing(false)
        return
      }

      try {
        const data = await fetchCurrentUser(storedToken)
        if (active) {
          setUser(data.user)
          setToken(storedToken)
        }
      } catch (error) {
        clearStoredToken()
        if (active) {
          setUser(null)
          setToken(null)
          if (error?.code === 'ACCOUNT_DEACTIVATED' || error?.code === 'ORG_DEACTIVATED') {
            setDeactivatedMessage(error.message)
          }
        }
      } finally {
        if (active) setInitializing(false)
      }
    }

    hydrateSession()
    return () => {
      active = false
    }
  }, [])

  const applySession = useCallback((data) => {
    if (data.token) {
      setStoredToken(data.token)
      setToken(data.token)
    }
    if (data.user) {
      setUser(data.user)
    }
    return data
  }, [])

  const register = useCallback(
    async (credentials) => {
      const data = await registerAccount(credentials)
      return applySession(data)
    },
    [applySession]
  )

  const login = useCallback(
    async (credentials) => {
      const data = await loginAccount(credentials)
      return applySession(data)
    },
    [applySession]
  )

  const logout = useCallback(async () => {
    const currentToken = token || getStoredToken()
    clearStoredToken()
    setToken(null)
    setUser(null)
    if (currentToken) {
      await logoutAccount(currentToken).catch(() => {})
    }
  }, [token])

  const clearDeactivatedMessage = useCallback(() => {
    setDeactivatedMessage('')
  }, [])

  const value = {
    user,
    token,
    initializing,
    isAuthenticated: Boolean(user && token),
    deactivatedMessage,
    clearDeactivatedMessage,
    register,
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
