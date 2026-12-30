import AsyncStorage from '@react-native-async-storage/async-storage'
import { T, withHindi } from '../locales/strings'

/**
 * Backend address (CodeIgniter project, routes in application/config/routes.php).
 *
 * TODO: set this to your server before testing.
 *  - Live server:              'https://your-domain.com'
 *  - Local XAMPP + Android emulator: 'http://10.0.2.2/garvitparivar'
 *  - Local XAMPP + real phone: 'http://<your PC's LAN IP>/garvitparivar'
 */
export const BASE_URL = 'https://garvitparivar.greathub.in'

const API = `${BASE_URL}/api/user`
const ADMIN_API = `${BASE_URL}/api/admin`
const SESSION_KEY = '@garvit/session'
const ADMIN_SESSION_KEY = '@garvit/admin_session'
const TIMEOUT_MS = 20000

/**
 * True when the mobile number is already registered as another user type
 * (one mobile = one type). error.data.registered_type / registered_label say which.
 */
export const isTypeMismatch = error => !!(error && error.code === 'TYPE_MISMATCH')

/** True when the error means the saved login token is no longer valid (HTTP 401). */
export const isSessionExpired = error => !!(error && error.sessionExpired)

// User types stored in gp_users.user_type on the backend.
export const USER_TYPES = {
  CARPENTER: 'CARPENTER',
  ARCHITECT: 'ARCHITECT',
  DEALER: 'DEALER',
}

// Dashboard screen for each user type (must match Navigation.js names).
export const DASHBOARD_ROUTES = {
  [USER_TYPES.CARPENTER]: 'CarpenterDashboard',
  [USER_TYPES.ARCHITECT]: 'ArchitectDashboard',
  [USER_TYPES.DEALER]: 'DealerDashboard',
}

/** Dashboard route for a saved/returned user, or undefined. */
export const dashboardRouteFor = user => user && DASHBOARD_ROUTES[user.user_type]

/* ------------------------------ session ------------------------------ */
// Carpenter / Architect / Dealer and admin logins are saved under separate keys.
// Only one of them is kept at a time (logging in as one clears the other).

const saveTo = async (key, token, user) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify({ token, user }))
  } catch (e) {
    // Not fatal: the user just has to log in again next time.
  }
}

const readFrom = async key => {
  try {
    const raw = await AsyncStorage.getItem(key)
    const session = raw ? JSON.parse(raw) : null
    return session && session.token && session.user ? session : null
  } catch (e) {
    return null
  }
}

const removeKey = async key => {
  try {
    await AsyncStorage.removeItem(key)
  } catch (e) {}
}

export const saveSession = async (token, user) => {
  await removeKey(ADMIN_SESSION_KEY)
  await saveTo(SESSION_KEY, token, user)
}

/** Returns { token, user } or null. */
export const getSession = () => readFrom(SESSION_KEY)

export const clearSession = () => removeKey(SESSION_KEY)

/** Admin session: { token, user } where user is the admin (gp_admin). */
export const saveAdminSession = async (token, admin) => {
  await removeKey(SESSION_KEY)
  await saveTo(ADMIN_SESSION_KEY, token, admin)
}

export const getAdminSession = () => readFrom(ADMIN_SESSION_KEY)

export const clearAdminSession = () => removeKey(ADMIN_SESSION_KEY)

export const ADMIN_DASHBOARD_ROUTE = 'AdminDashboard'

/* ------------------------------ requests ----------------------------- */

// body: JSON-encoded. form: FormData (file uploads; fetch sets the multipart header).
const request = async (
  path,
  { base = API, method = 'GET', body, form, token, timeout = TIMEOUT_MS } = {},
) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)

  let res
  try {
    res = await fetch(`${base}/${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(form ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}`, 'X-Auth-Token': token } : {}),
      },
      body: form || (body ? JSON.stringify(body) : undefined),
      signal: controller.signal,
    })
  } catch (e) {
    throw new Error(T.noInternet)
  } finally {
    clearTimeout(timer)
  }

  if (res.status === 401) {
    const err = new Error(T.sessionExpired)
    err.sessionExpired = true
    throw err
  }

  let json
  try {
    json = await res.json()
  } catch (e) {
    // Not JSON: e.g. a 404/500 HTML page because the server code is outdated.
    throw new Error(res.ok ? T.somethingWrong : T.serverError(res.status))
  }

  // Server messages are English; show Hindi + English everywhere.
  json.message = withHindi(json.message)

  if (String(json.status) !== '1') {
    const err = new Error(json.message || T.somethingWrong)
    err.code = json.code // e.g. 'TYPE_MISMATCH'
    err.data = json
    throw err
  }
  return json
}

/* ------------------------------ endpoints ---------------------------- */

/** userType: one of USER_TYPES ('CARPENTER' | 'ARCHITECT' | 'DEALER') */
export const sendOtp = (userType, mobile) =>
  request('send_otp', { method: 'POST', body: { user_type: userType, mobile } })

/** Returns { token, user, is_new, message }. user has user_type and type_label. */
export const verifyOtp = (userType, mobile, otp) =>
  request('verify_otp', {
    method: 'POST',
    body: { user_type: userType, mobile, otp, device: 'react-native' },
  })

export const getProfile = token => request('profile', { token })

/** data: name, email, address, city, country_id, state_id, zipcode */
export const updateProfile = (token, data) =>
  request('update_profile', { method: 'POST', token, body: data })

/** photo: asset from react-native-image-picker ({ uri, type, fileName }). */
export const uploadPhoto = (token, photo) => {
  const form = new FormData()
  form.append('photo', {
    uri: photo.uri,
    type: photo.type || 'image/jpeg',
    name: photo.fileName || 'photo.jpg',
  })
  return request('upload_photo', { method: 'POST', token, form, timeout: 60000 })
}

/** Returns [{ country_id, code, name }]. */
export const getCountries = async () => (await request('countries')).countries || []

/** Returns [{ state_id, country_id, name }]. */
export const getStates = async countryId =>
  (await request(`states?country_id=${encodeURIComponent(countryId)}`)).states || []

export const logout = token => request('logout', { method: 'POST', token })

/* -------------------------------- scans -------------------------------- */
// models/Scan_model.php

// Account types that can scan coupon QR codes (same as Scan_model::SCAN_TYPES).
export const SCAN_USER_TYPES = [USER_TYPES.CARPENTER, USER_TYPES.ARCHITECT]

export const canScan = user => !!user && SCAN_USER_TYPES.includes(user.user_type)

/**
 * code: text read from the coupon QR code.
 * Returns { scan: { code, type, amount, dealer: { name, mobile, city }, scanned_at }, message }.
 * Errors: error.code 'ALREADY_SCANNED' (error.data.scan has the details) | 'ALREADY_USED' | none.
 */
export const scanCoupon = (token, code) =>
  request('scan_coupon', { method: 'POST', token, body: { code } })

/**
 * Returns { scans, page, per_page, total, total_amount, has_more }, newest first.
 * date 'YYYY-MM-DD' or '', type '18MM' etc. or ''.
 */
export const getScans = (token, { date = '', type = '', page = 1 } = {}) =>
  request(
    `scans?date=${encodeURIComponent(date)}&type=${encodeURIComponent(type)}&page=${page}`,
    { token },
  )

/* -------------------------------- wallet ------------------------------- */
// models/Wallet_model.php. Only carpenters / architects (canScan) have a wallet.

export const REDEEM_STATUSES = ['PENDING', 'APPROVED', 'REJECTED']

/**
 * Dashboard blocks. Returns { total_scans, today_scans, today_earned,
 * earned, redeemed, pending, available, min_redeem, pending_request }.
 */
export const getUserDashboard = async token => (await request('dashboard', { token })).stats

/**
 * Returns { wallet: { earned, redeemed, pending, available, min_redeem,
 * pending_request: { id, amount, status, remarks, created, processed_at } | null } }.
 */
export const getWallet = async token => (await request('wallet', { token })).wallet

// Same rule as Wallet_model::UPI_PATTERN (checked lower-cased).
export const UPI_PATTERN = /^[a-z0-9][a-z0-9._-]{1,98}@[a-z][a-z0-9]{1,48}$/

/**
 * Raises a redeem request for amount (min_redeem .. available) to be paid to upiId.
 * Returns { request, wallet, message }. On error, error.data.wallet (when present)
 * has the fresh balance.
 */
export const redeemWallet = (token, amount, upiId) =>
  request('redeem', { method: 'POST', token, body: { amount, upi_id: upiId } })

/**
 * Returns { requests, page, per_page, total, total_amount, has_more }, newest first.
 * status '' | 'PENDING' | 'APPROVED' | 'REJECTED', date 'YYYY-MM-DD' or ''.
 */
export const getRedeemRequests = (token, { status = '', date = '', page = 1 } = {}) =>
  request(
    `redeem_requests?status=${encodeURIComponent(status)}&date=${encodeURIComponent(date)}&page=${page}`,
    { token },
  )

/* -------------------------------- dealer ------------------------------- */
// models/Dealer_model.php. Only DEALER accounts.

/**
 * Returns { total_coupons, scanned, not_scanned, total_value, not_scanned_value,
 * redeemers, redeemed_amount, today_scans }.
 */
export const getDealerDashboard = async token => (await request('dealer_dashboard', { token })).stats

/**
 * Returns { coupons, page, per_page, total, total_amount, has_more }, newest first.
 * coupon: { id, code, type, amount, status, is_scanned, scanned_by: { name, mobile,
 *           user_type } | null, scanned_at, created }
 * status '' | 'scanned' | 'not_scanned'; type '18MM' etc. or ''; date 'YYYY-MM-DD' or ''.
 */
export const getDealerCoupons = (token, { status = '', type = '', date = '', search = '', page = 1 } = {}) => {
  const q = [
    `status=${encodeURIComponent(status)}`,
    `type=${encodeURIComponent(type)}`,
    `date=${encodeURIComponent(date)}`,
    `search=${encodeURIComponent(search)}`,
    `page=${page}`,
  ].join('&')
  return request(`dealer_coupons?${q}`, { token })
}

/**
 * Carpenters / architects who redeemed the dealer's coupons.
 * Returns { redeemers: [{ id, name, mobile, user_type, city, coupons, amount, last_scan }],
 *           page, per_page, total, total_scans, total_amount, has_more }.
 */
export const getDealerRedeemers = (token, { search = '', userType = '', page = 1 } = {}) =>
  request(
    `dealer_redeemers?search=${encodeURIComponent(search)}&user_type=${encodeURIComponent(userType)}&page=${page}`,
    { token },
  )

/** Returns { scans: [{ id, code, type, amount, scanned_at }], total, total_amount, has_more }. */
export const getDealerRedeemerScans = (token, userId, page = 1) =>
  request(`dealer_redeemer_scans?user_id=${encodeURIComponent(userId)}&page=${page}`, { token })

/* ---------------------------- admin endpoints --------------------------- */
// controllers/admin/Admin_api.php

/** login: admin email or mobile number. Returns { token, admin }. */
export const adminLogin = (login, password) =>
  request('login', {
    base: ADMIN_API,
    method: 'POST',
    body: { login, password, device: 'react-native' },
  })

/** Returns { admin }. */
export const getAdminProfile = token => request('profile', { base: ADMIN_API, token })

/**
 * Returns { stats: { total_users, users_by_type, today_scans, total_commission,
 * approved_requests }, leaderboard: [{ rank, id, name, mobile, user_type,
 * photo_url, scans, commission }] }.
 */
export const getAdminDashboard = token => request('dashboard', { base: ADMIN_API, token })

/** Returns { users, page, per_page, total, has_more }. userType '' = all types. */
export const getAdminUsers = (token, { search = '', userType = '', page = 1 } = {}) => {
  const q = `search=${encodeURIComponent(search)}&user_type=${encodeURIComponent(userType)}&page=${page}`
  return request(`users?${q}`, { base: ADMIN_API, token })
}

/* --------------------------- redeem requests --------------------------- */
// models/Wallet_model.php (admin part)

/**
 * Returns { requests, page, per_page, total, total_amount, pending_count,
 * pending_amount, has_more }. Pending requests come oldest first.
 * request: { id, amount, upi_id, status, remarks, created, processed_at,
 *            processed_by, user: { id, name, mobile, user_type, city } }
 * status '' = all; userType '' = carpenters + architects.
 */
export const getAdminRedeemRequests = (
  token,
  { status = '', userType = '', date = '', search = '', page = 1 } = {},
) => {
  const q = [
    `status=${encodeURIComponent(status)}`,
    `user_type=${encodeURIComponent(userType)}`,
    `date=${encodeURIComponent(date)}`,
    `search=${encodeURIComponent(search)}`,
    `page=${page}`,
  ].join('&')
  return request(`redeem_requests?${q}`, { base: ADMIN_API, token })
}

/** action 'approve' | 'reject'; remarks required for reject. Returns { request, message }. */
export const processRedeemRequest = (token, requestId, action, remarks = '') =>
  request('process_request', {
    base: ADMIN_API,
    method: 'POST',
    token,
    body: { request_id: requestId, action, remarks },
  })

/* ------------------------------- coupons ------------------------------- */
// models/Coupon_model.php. The QR code of a coupon holds just its `code`.

// Board types, in form order.
export const COUPON_TYPES = ['18MM', '12MM', '9MM', '6MM']

/** Returns [{ id, name, mobile, city, status }] (all dealers). */
export const getAdminDealers = async token =>
  (await request('dealers', { base: ADMIN_API, token })).dealers || []

/**
 * Returns { coupons, page, per_page, total, has_more }, newest first.
 * coupon: { id, code, type, amount, status, is_used, dealer: { id, name, mobile },
 *           used_by, used_at, created }
 * dealerId '' = all, date 'YYYY-MM-DD' or '', status 'used' | 'unused' | ''.
 */
export const getAdminCoupons = (token, { dealerId = '', date = '', status = '', page = 1 } = {}) => {
  const q = [
    `dealer_id=${encodeURIComponent(dealerId)}`,
    `date=${encodeURIComponent(date)}`,
    `status=${encodeURIComponent(status)}`,
    `page=${page}`,
  ].join('&')
  return request(`coupons?${q}`, { base: ADMIN_API, token })
}

/**
 * items: [{ type: '18MM', quantity, amount }]. Returns { count, first_code, last_code, message }.
 */
export const generateCoupons = (token, { dealerId, prefix, items }) =>
  request('generate_coupons', {
    base: ADMIN_API,
    method: 'POST',
    token,
    body: { dealer_id: dealerId, prefix, items },
    timeout: 60000,
  })

export const adminLogout = token => request('logout', { base: ADMIN_API, method: 'POST', token })
