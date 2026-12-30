import { useCallback, useEffect, useRef, useState } from 'react'
import Toast from 'react-native-simple-toast'
import {
  adminLogout,
  clearAdminSession,
  clearSession,
  getAdminProfile,
  getAdminSession,
  getProfile,
  getSession,
  isSessionExpired,
  logout,
  saveAdminSession,
  saveSession,
} from './api'

/**
 * Builds a session hook for one kind of login.
 *
 *   const { user, token, ready, refresh, setUser, signOut, handleError } = useSession(navigation)
 *
 * - Shows the saved user immediately, then (if refreshOnMount) fetches the latest from the server.
 * - No saved session, or the server says the token expired -> back to Login.
 */
const createSessionHook = ({ read, save, clear, fetchUser, serverLogout }) =>
  function useSessionHook(navigation, { refreshOnMount = true } = {}) {
  const [session, setSessionState] = useState(null)
  const sessionRef = useRef(null)
  const mounted = useRef(true)

  const setSession = useCallback(s => {
    sessionRef.current = s
    if (mounted.current) setSessionState(s)
  }, [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const goToLogin = useCallback(async () => {
    await clear()
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] })
  }, [navigation])

  /** Toast the error; on an expired session also go back to Login. */
  const handleError = useCallback(
    e => {
      Toast.show(e.message, Toast.SHORT)
      if (isSessionExpired(e)) goToLogin()
    },
    [goToLogin],
  )

  /** Store an updated user (e.g. returned by update_profile / upload_photo). */
  const setUser = useCallback(
    async user => {
      const current = sessionRef.current
      if (!current) return
      setSession({ ...current, user })
      await save(current.token, user)
    },
    [setSession],
  )

  const refreshWith = useCallback(
    async token => {
      try {
        const user = await fetchUser(token)
        setSession({ token, user })
        save(token, user)
      } catch (e) {
        if (mounted.current) handleError(e)
      }
    },
    [handleError, setSession],
  )

  useEffect(() => {
    ;(async () => {
      const saved = await read()
      if (!mounted.current) return
      if (!saved) {
        goToLogin()
        return
      }
      setSession(saved) // cached data first
      if (refreshOnMount) refreshWith(saved.token)
    })()
  }, [goToLogin, refreshWith, refreshOnMount, setSession])

  // Coming back to this screen (e.g. from Profile after saving): pick up the
  // latest saved user without a network call.
  useEffect(
    () =>
      navigation.addListener('focus', async () => {
        const saved = await read()
        if (saved && mounted.current && sessionRef.current) setSession(saved)
      }),
    [navigation, setSession],
  )

  const refresh = useCallback(async () => {
    if (sessionRef.current) await refreshWith(sessionRef.current.token)
  }, [refreshWith])

  const signOut = useCallback(async () => {
    const current = sessionRef.current
    try {
      if (current) await serverLogout(current.token)
    } catch (e) {
      // Log out locally even if the server can't be reached.
    }
    goToLogin()
  }, [goToLogin])

  return {
    ready: !!session,
    token: session ? session.token : null,
    user: session ? session.user : null,
    refresh,
    setUser,
    signOut,
    handleError,
  }
}

/** Carpenter / Architect / Dealer screens (dashboards, Profile, Scan, Wallet). */
const useSession = createSessionHook({
  read: getSession,
  save: saveSession,
  clear: clearSession,
  fetchUser: async token => (await getProfile(token)).user,
  serverLogout: logout,
})

/** Admin screens. `user` is the logged-in admin. */
export const useAdminSession = createSessionHook({
  read: getAdminSession,
  save: saveAdminSession,
  clear: clearAdminSession,
  fetchUser: async token => (await getAdminProfile(token)).admin,
  serverLogout: adminLogout,
})

export default useSession
