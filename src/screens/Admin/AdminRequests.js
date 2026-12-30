import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import Toast from 'react-native-simple-toast'
import ScreenWrapper from '../../components/ScreenWrapper'
import TextBox from '../../components/TextBox'
import Button from '../../components/Button'
import DateFilterButton from '../../components/DateFilterButton'
import { AdminFooter, FOOTER_BG } from '../../components/Footer'
import { formatDate } from '../../components/UserDashboard'
import { useAdminSession } from '../../helpers/useSession'
import {
  REDEEM_STATUSES,
  SCAN_USER_TYPES,
  getAdminRedeemRequests,
  processRedeemRequest,
} from '../../helpers/api'
import { T, typeLabel } from '../../locales/strings'
import { formatMoney, formatNumber } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'
const SEARCH_DELAY_MS = 400

// Pending first: it's the admin's work queue and the default filter.
const STATUS_FILTERS = [
  ...REDEEM_STATUSES.map(s => ({ key: s, label: T.redeemStatus[s] })),
  { key: '', label: T.all },
]

const TYPE_FILTERS = [
  { key: '', label: T.allUserTypes },
  ...SCAN_USER_TYPES.map(t => ({ key: t, label: typeLabel(t) })),
]

const STATUS_COLORS = {
  PENDING: { bg: '#FFF1D6', text: '#9A6A00' },
  APPROVED: { bg: '#DDF3E2', text: '#1E7B34' },
  REJECTED: { bg: '#FBE0E0', text: '#B3261E' },
}

const GREEN = '#1E7B34'
const RED = '#B3261E'

/**
 * Admin Requests tab: carpenters' / architects' wallet redeem requests.
 * Shows PENDING by default (oldest first); each pending request can be
 * approved (after paying to its UPI id) or rejected (amount goes back to
 * the user's wallet).
 */
const AdminRequests = ({ navigation }) => {
  const { ready, token, user, handleError } = useAdminSession(navigation, { refreshOnMount: false })
  const [status, setStatus] = useState('PENDING')
  const [userType, setUserType] = useState('')
  const [date, setDate] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('') // debounced search
  const [requests, setRequests] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [pending, setPending] = useState({ count: 0, amount: 0 })
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  // Approve / reject popup
  const [action, setAction] = useState(null) // { type: 'approve'|'reject', request }
  const [remarks, setRemarks] = useState('')
  const [remarksError, setRemarksError] = useState(null)
  const [processing, setProcessing] = useState(false)

  const requestId = useRef(0)

  // Wait until typing stops before searching.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS)
    return () => clearTimeout(t)
  }, [search])

  const fetchPage = useCallback(
    async pageNo => {
      if (!token) return
      const id = ++requestId.current
      try {
        const res = await getAdminRedeemRequests(token, {
          status,
          userType,
          date,
          search: query,
          page: pageNo,
        })
        if (id !== requestId.current) return // a newer filter replaced this one
        setRequests(prev => (pageNo === 1 ? res.requests : [...prev, ...res.requests]))
        setPage(pageNo)
        setTotal(Number(res.total) || 0)
        setTotalAmount(Number(res.total_amount) || 0)
        setPending({ count: Number(res.pending_count) || 0, amount: Number(res.pending_amount) || 0 })
        setHasMore(!!res.has_more)
      } catch (e) {
        if (id === requestId.current) handleError(e)
      }
    },
    [token, status, userType, date, query, handleError],
  )

  useEffect(() => {
    if (!token) return
    setLoading(true)
    fetchPage(1).finally(() => setLoading(false))
  }, [token, fetchPage])

  const onRefresh = async () => {
    setRefreshing(true)
    await fetchPage(1)
    setRefreshing(false)
  }

  const onEndReached = async () => {
    if (!hasMore || loading || loadingMore) return
    setLoadingMore(true)
    await fetchPage(page + 1)
    setLoadingMore(false)
  }

  /* ---------------------------- approve / reject ---------------------------- */

  const openAction = (type, request) => {
    setRemarks('')
    setRemarksError(null)
    setAction({ type, request })
  }

  const closeAction = () => {
    if (!processing) setAction(null)
  }

  // The request left PENDING (by us or another admin): update the list in place.
  const applyProcessed = (old, updated) => {
    setPending(p => ({
      count: Math.max(0, p.count - 1),
      amount: Math.max(0, p.amount - (Number(old.amount) || 0)),
    }))
    if (status === 'PENDING') {
      setRequests(list => list.filter(r => r.id !== old.id))
      setTotal(t => Math.max(0, t - 1))
      setTotalAmount(a => Math.max(0, a - (Number(old.amount) || 0)))
    } else if (updated) {
      setRequests(list => list.map(r => (r.id === old.id ? updated : r)))
    }
  }

  const confirmAction = async () => {
    const { type, request } = action
    const text = remarks.trim()
    if (type === 'reject' && !text) {
      setRemarksError(T.rejectReasonRequired)
      return
    }
    setProcessing(true)
    try {
      const res = await processRedeemRequest(token, request.id, type, text)
      applyProcessed(request, res.request)
      setAction(null)
      Toast.show(res.message, Toast.LONG)
    } catch (e) {
      handleError(e)
      // Someone else processed it: refresh so the list shows its real status.
      if (/already been processed/.test(e.message)) {
        setAction(null)
        fetchPage(1)
      }
    } finally {
      setProcessing(false)
    }
  }

  /* --------------------------------- rows --------------------------------- */

  const renderItem = ({ item }) => {
    const c = STATUS_COLORS[item.status] || STATUS_COLORS.PENDING
    const u = item.user || {}
    const isPending = item.status === 'PENDING'
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.userWrap}>
            <Text style={[styles.userName, !u.name && styles.noName]} numberOfLines={1}>
              {u.name || T.noName}
            </Text>
            <Text style={styles.userSub} numberOfLines={1}>
              {typeLabel(u.user_type)} · {u.mobile}
              {u.city ? ` · ${u.city}` : ''}
            </Text>
          </View>
          <Text style={styles.amount}>{formatMoney(item.amount)}</Text>
        </View>

        <View style={styles.upiBox}>
          <Text style={styles.upiLabel}>UPI</Text>
          <Text style={styles.upiValue} selectable>
            {item.upi_id || '--'}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.date}>
            {T.requestedOn}: {formatDate(item.created, true)}
          </Text>
          <Text style={[styles.statusBadge, { backgroundColor: c.bg, color: c.text }]}>
            {T.redeemStatus[item.status] || item.status}
          </Text>
        </View>

        {!isPending ? (
          <Text style={styles.date}>
            {T.processedOn}: {formatDate(item.processed_at, true)}
            {item.processed_by ? ` · ${T.processedBy}: ${item.processed_by}` : ''}
          </Text>
        ) : null}
        {item.remarks ? (
          <Text style={styles.remarks}>
            {T.remarks}: {item.remarks}
          </Text>
        ) : null}

        {isPending ? (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.rejectBtn]}
              onPress={() => openAction('reject', item)}
              activeOpacity={0.8}
            >
              <Text style={[styles.actionText, styles.rejectText]}>✕ {T.reject}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.approveBtn]}
              onPress={() => openAction('approve', item)}
              activeOpacity={0.8}
            >
              <Text style={[styles.actionText, styles.approveText]}>✓ {T.approve}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    )
  }

  const chips = (filters, value, onChange) => (
    <View style={styles.chips}>
      {filters.map(f => {
        const active = f.key === value
        return (
          <TouchableOpacity
            key={f.key || 'all'}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(f.key)}
            activeOpacity={0.8}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )

  const filtered = !!(userType || date || query)
  const emptyText = status === 'PENDING' && !filtered ? T.noPendingRequests : T.noRequests

  /* -------------------------------- screen -------------------------------- */

  const act = action && action.request
  const isApprove = action && action.type === 'approve'

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={ready ? FOOTER_BG : PRIMARY} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{T.requestsTitle}</Text>
          {!loading ? (
            <Text style={styles.headerSub}>
              ⏳ {T.pendingSummary(formatNumber(pending.count), formatMoney(pending.amount))}
            </Text>
          ) : null}
        </View>

        <View style={styles.body}>
          <View style={styles.filters}>
            <TextBox
              placeholder={T.searchRequests}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={styles.search}
            />
            <DateFilterButton value={date} onChange={setDate} style={styles.dateBtn} />
            {chips(STATUS_FILTERS, status, setStatus)}
            {chips(TYPE_FILTERS, userType, setUserType)}
            {!loading && total > 0 ? (
              <Text style={styles.resultLine}>
                {T.filteredTotal(formatNumber(total), formatMoney(totalAmount))}
              </Text>
            ) : null}
          </View>

          {!ready || loading ? (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          ) : (
            <FlatList
              data={requests}
              keyExtractor={item => String(item.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              keyboardShouldPersistTaps="handled"
              onEndReached={onEndReached}
              onEndReachedThreshold={0.4}
              refreshing={refreshing}
              onRefresh={onRefresh}
              ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
              ListFooterComponent={
                loadingMore ? <ActivityIndicator color={PRIMARY} style={styles.moreLoader} /> : null
              }
            />
          )}
        </View>

        {ready ? <AdminFooter navigation={navigation} active="requests" user={user} /> : null}
      </View>

      <Modal visible={!!action} transparent animationType="fade" onRequestClose={closeAction}>
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.overlayContent} keyboardShouldPersistTaps="handled">
            {act ? (
              <View style={styles.popup}>
                <Text style={[styles.popupTitle, { color: isApprove ? GREEN : RED }]}>
                  {isApprove ? T.approveTitle : T.rejectTitle}
                </Text>

                <View style={styles.popupSummary}>
                  <Text style={styles.popupAmount}>{formatMoney(act.amount)}</Text>
                  <Text style={styles.popupUser} numberOfLines={1}>
                    {(act.user && act.user.name) || T.noName} · {act.user && act.user.mobile}
                  </Text>
                  <Text style={styles.popupUpi} selectable>
                    UPI: {act.upi_id || '--'}
                  </Text>
                </View>

                <TextBox
                  label={isApprove ? T.paymentRef : T.rejectReason}
                  placeholder={isApprove ? T.paymentRefPlaceholder : T.rejectReasonPlaceholder}
                  value={remarks}
                  onChangeText={t => {
                    setRemarks(t)
                    setRemarksError(null)
                  }}
                  maxLength={255}
                  multiline={!isApprove}
                  editable={!processing}
                  error={remarksError}
                  style={styles.field}
                />

                <Text style={styles.popupNote}>{isApprove ? T.approveNote : T.rejectNote}</Text>

                <Button
                  title={isApprove ? `✓ ${T.approve}` : `✕ ${T.reject}`}
                  onPress={confirmAction}
                  loading={processing}
                  style={[styles.popupBtn, { backgroundColor: isApprove ? GREEN : RED }]}
                />
                <Button
                  title={T.cancel}
                  variant="outline"
                  onPress={closeAction}
                  disabled={processing}
                  style={styles.popupBtn}
                />
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  )
}

export default AdminRequests

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
  },
  header: {
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2),
    paddingBottom: responsiveHeight(2.5),
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
  },
  headerSub: {
    color: '#FFF4E0',
    fontSize: responsiveFontSize(1.6),
    marginTop: 2,
  },
  body: {
    flex: 1,
    backgroundColor: BODY_BG,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  filters: {
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2),
  },
  search: {
    marginBottom: responsiveHeight(1.2),
  },
  dateBtn: {
    marginBottom: responsiveHeight(1.2),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: responsiveWidth(3),
    paddingVertical: responsiveHeight(0.7),
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4D6C2',
    marginRight: responsiveWidth(2),
    marginBottom: responsiveHeight(1),
  },
  chipActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  chipText: {
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.45),
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  resultLine: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.4),
    fontWeight: '600',
    marginBottom: responsiveHeight(1),
  },
  loader: {
    marginTop: responsiveHeight(8),
  },
  moreLoader: {
    marginVertical: responsiveHeight(2),
  },
  list: {
    paddingHorizontal: responsiveWidth(5),
    paddingBottom: responsiveHeight(3),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: responsiveWidth(3.5),
    marginBottom: responsiveHeight(1.3),
    elevation: 1,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userWrap: {
    flex: 1,
    marginRight: responsiveWidth(2),
  },
  userName: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.85),
    fontWeight: '800',
  },
  noName: {
    color: '#A8998A',
    fontStyle: 'italic',
    fontWeight: '600',
  },
  userSub: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.4),
    marginTop: 2,
  },
  amount: {
    color: PRIMARY,
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
  },
  upiBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(1),
    paddingHorizontal: responsiveWidth(2.5),
    paddingVertical: responsiveHeight(0.7),
    borderRadius: 8,
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#F0E7DA',
  },
  upiLabel: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.3),
    fontWeight: '800',
    marginRight: responsiveWidth(2),
  },
  upiValue: {
    flex: 1,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.65),
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(0.8),
  },
  date: {
    flex: 1,
    color: '#A8998A',
    fontSize: responsiveFontSize(1.3),
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 9,
    overflow: 'hidden',
    fontSize: responsiveFontSize(1.25),
    fontWeight: '800',
  },
  remarks: {
    marginTop: 4,
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.45),
  },
  actions: {
    flexDirection: 'row',
    marginTop: responsiveHeight(1.2),
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: responsiveHeight(1.1),
    borderRadius: 10,
    borderWidth: 1.5,
  },
  rejectBtn: {
    borderColor: RED,
    backgroundColor: '#FFFFFF',
    marginRight: responsiveWidth(2.5),
  },
  approveBtn: {
    borderColor: GREEN,
    backgroundColor: GREEN,
  },
  actionText: {
    fontSize: responsiveFontSize(1.6),
    fontWeight: '800',
  },
  rejectText: {
    color: RED,
  },
  approveText: {
    color: '#FFFFFF',
  },
  empty: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
    marginTop: responsiveHeight(6),
    paddingHorizontal: responsiveWidth(6),
  },

  // popup
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  overlayContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: responsiveWidth(6),
  },
  popup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: responsiveWidth(5),
  },
  popupTitle: {
    fontSize: responsiveFontSize(2.3),
    fontWeight: '800',
    textAlign: 'center',
  },
  popupSummary: {
    alignItems: 'center',
    marginVertical: responsiveHeight(2),
    paddingVertical: responsiveHeight(1.5),
    paddingHorizontal: responsiveWidth(3),
    borderRadius: 14,
    backgroundColor: '#F1E3CF',
  },
  popupAmount: {
    color: PRIMARY,
    fontSize: responsiveFontSize(3.6),
    fontWeight: '800',
  },
  popupUser: {
    marginTop: 2,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.7),
    fontWeight: '700',
  },
  popupUpi: {
    marginTop: 4,
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.7),
    fontWeight: '700',
  },
  field: {
    marginBottom: responsiveHeight(0.8),
  },
  popupNote: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
    textAlign: 'center',
    marginBottom: responsiveHeight(0.5),
  },
  popupBtn: {
    marginTop: responsiveHeight(1.2),
  },
})
