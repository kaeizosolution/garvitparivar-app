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
import Footer, { FOOTER_BG } from '../../components/Footer'
import Button from '../../components/Button'
import TextBox from '../../components/TextBox'
import DateFilterButton from '../../components/DateFilterButton'
import { formatDate } from '../../components/UserDashboard'
import useSession from '../../helpers/useSession'
import {
  REDEEM_STATUSES,
  UPI_PATTERN,
  canScan,
  getRedeemRequests,
  getWallet,
  redeemWallet,
} from '../../helpers/api'
import { T } from '../../locales/strings'
import { formatMoney } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'

const STATUS_FILTERS = [
  { key: '', label: T.all },
  ...REDEEM_STATUSES.map(s => ({ key: s, label: T.redeemStatus[s] })),
]

const STATUS_COLORS = {
  PENDING: { bg: '#FFF1D6', text: '#9A6A00' },
  APPROVED: { bg: '#DDF3E2', text: '#1E7B34' },
  REJECTED: { bg: '#FBE0E0', text: '#B3261E' },
}

/**
 * Wallet tab (carpenter / architect): available balance, "Request Redeem"
 * (popup -> request for the whole balance, approved by the admin) and the
 * history of redeem requests with status / date filters.
 */
const Wallet = ({ navigation }) => {
  const { ready, token, user, handleError } = useSession(navigation, { refreshOnMount: false })
  const hasWallet = ready && canScan(user)

  const [wallet, setWallet] = useState(null)
  const [status, setStatus] = useState('')
  const [date, setDate] = useState('')
  const [requests, setRequests] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [popup, setPopup] = useState(false)
  const [redeeming, setRedeeming] = useState(false)
  const [amountText, setAmountText] = useState('')
  const [upi, setUpi] = useState('')
  const [errors, setErrors] = useState({})
  const requestId = useRef(0)

  const loadWallet = useCallback(async () => {
    try {
      setWallet(await getWallet(token))
    } catch (e) {
      handleError(e)
    }
  }, [token, handleError])

  const fetchPage = useCallback(
    async pageNo => {
      const id = ++requestId.current
      try {
        const res = await getRedeemRequests(token, { status, date, page: pageNo })
        if (id !== requestId.current) return // a newer filter replaced this one
        setRequests(prev => (pageNo === 1 ? res.requests : [...prev, ...res.requests]))
        setPage(pageNo)
        setHasMore(!!res.has_more)
      } catch (e) {
        if (id === requestId.current) handleError(e)
      }
    },
    [token, status, date, handleError],
  )

  useEffect(() => {
    if (hasWallet) loadWallet()
  }, [hasWallet, loadWallet])

  useEffect(() => {
    if (!hasWallet) return
    setLoading(true)
    fetchPage(1).finally(() => setLoading(false))
  }, [hasWallet, fetchPage])

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([loadWallet(), fetchPage(1)])
    setRefreshing(false)
  }

  const onEndReached = async () => {
    if (!hasMore || loading || loadingMore) return
    setLoadingMore(true)
    await fetchPage(page + 1)
    setLoadingMore(false)
  }

  const available = wallet ? Number(wallet.available) || 0 : 0
  const pendingRequest = wallet && wallet.pending_request
  const minRedeem = (wallet && Number(wallet.min_redeem)) || 1
  const canRedeem = !!wallet && !pendingRequest && available >= minRedeem

  // Amount as plain text for the input: 1234.5 -> "1234.5" (no ₹ / commas).
  const amountInput = n => String(Math.round(n * 100) / 100)

  const openPopup = () => {
    setAmountText(amountInput(available))
    setUpi(wallet.last_upi_id || '')
    setErrors({})
    setPopup(true)
  }

  // Digits with at most one "." and 2 decimals.
  const onAmountChange = text => {
    const clean = text.replace(/[^0-9.]/g, '')
    const m = clean.match(/^(\d*)(\.?)(\d{0,2})/)
    setAmountText(m ? m[1] + m[2] + m[3] : '')
    setErrors(e => ({ ...e, amount: null }))
  }

  const validate = () => {
    const next = {}
    const amount = Number(amountText)
    if (!amountText || !/^\d+(\.\d{1,2})?$/.test(amountText) || !(amount > 0)) {
      next.amount = T.invalidRedeemAmount
    } else if (amount < minRedeem) {
      next.amount = T.minRedeemAmount(formatMoney(minRedeem))
    } else if (amount > available) {
      next.amount = T.amountTooHigh
    }
    if (!UPI_PATTERN.test(upi.trim().toLowerCase())) next.upi = T.invalidUpi
    setErrors(next)
    return !next.amount && !next.upi
  }

  const confirmRedeem = async () => {
    if (!validate()) return
    setRedeeming(true)
    try {
      const res = await redeemWallet(token, amountText, upi.trim().toLowerCase())
      setWallet(res.wallet)
      setPopup(false)
      Toast.show(res.message, Toast.LONG)
      fetchPage(1)
    } catch (e) {
      // Over the balance / already pending: show the fresh figures, keep the
      // popup open so the user can correct the amount.
      if (e.data && e.data.wallet) setWallet(e.data.wallet)
      handleError(e)
    } finally {
      setRedeeming(false)
    }
  }

  /* ------------------------------ pieces ------------------------------ */

  const balanceCard = (
    <View style={styles.balanceCard}>
      <Text style={styles.balanceLabel}>{T.walletBalance}</Text>
      <Text style={styles.balanceValue}>{wallet ? formatMoney(available) : '–'}</Text>
      <Text style={styles.balanceHint}>{T.walletBalanceHint}</Text>

      <View style={styles.statsRow}>
        <Stat label={T.totalCommission} value={wallet && wallet.earned} />
        <View style={styles.statDivider} />
        <Stat label={T.redeemed} value={wallet && wallet.redeemed} />
        <View style={styles.statDivider} />
        <Stat label={T.pendingAmount} value={wallet && wallet.pending} />
      </View>
    </View>
  )

  const header = (
    <View>
      {balanceCard}

      <Button
        title={`💸 ${T.redeemButton}`}
        onPress={openPopup}
        disabled={!canRedeem}
        style={styles.redeemBtn}
      />
      {pendingRequest ? (
        <Text style={styles.infoNote}>
          ⏳{' '}
          {T.pendingRequestInfo(formatMoney(pendingRequest.amount), formatDate(pendingRequest.created))}
        </Text>
      ) : wallet && !canRedeem ? (
        <Text style={styles.infoNote}>{T.noBalance}</Text>
      ) : null}

      <Text style={styles.sectionTitle}>{T.redeemHistory}</Text>
      <DateFilterButton value={date} onChange={setDate} style={styles.dateBtn} />
      <View style={styles.chips}>
        {STATUS_FILTERS.map(f => {
          const active = f.key === status
          return (
            <TouchableOpacity
              key={f.key || 'all'}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setStatus(f.key)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
      {loading ? <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} /> : null}
    </View>
  )

  const renderItem = ({ item }) => {
    const c = STATUS_COLORS[item.status] || STATUS_COLORS.PENDING
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.cardAmount}>{formatMoney(item.amount)}</Text>
          <Text style={[styles.statusBadge, { backgroundColor: c.bg, color: c.text }]}>
            {T.redeemStatus[item.status] || item.status}
          </Text>
        </View>
        <Text style={styles.cardDate}>
          {T.requestedOn}: {formatDate(item.created, true)}
        </Text>
        {item.upi_id ? (
          <Text style={styles.cardUpi} selectable>
            {T.paidTo}: {item.upi_id}
          </Text>
        ) : null}
        {item.processed_at ? (
          <Text style={styles.cardDate}>
            {T.processedOn}: {formatDate(item.processed_at, true)}
          </Text>
        ) : null}
        {item.remarks ? (
          <Text style={styles.remarks}>
            {T.remarks}: {item.remarks}
          </Text>
        ) : null}
      </View>
    )
  }

  /* ------------------------------ screen ------------------------------ */

  let body
  if (!ready) {
    body = <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
  } else if (!hasWallet) {
    body = <Text style={styles.empty}>{T.onlyWalletUsers}</Text>
  } else {
    body = (
      <FlatList
        data={loading ? [] : requests}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.4}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListEmptyComponent={
          loading ? null : (
            <Text style={styles.empty}>{status || date ? T.noRedeemsFiltered : T.noRedeems}</Text>
          )
        }
        ListFooterComponent={
          loadingMore ? <ActivityIndicator color={PRIMARY} style={styles.moreLoader} /> : null
        }
      />
    )
  }

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={ready ? FOOTER_BG : PRIMARY} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{T.walletTitle}</Text>
        </View>

        <View style={styles.body}>{body}</View>

        {ready ? <Footer navigation={navigation} active="wallet" user={user} /> : null}
      </View>

      <Modal
        visible={popup}
        transparent
        animationType="fade"
        onRequestClose={() => !redeeming && setPopup(false)}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.overlayContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.popup}>
              <Text style={styles.popupTitle}>{T.redeemTitle}</Text>

              <View style={styles.popupBalance}>
                <DetailRow label={T.totalCommission} value={formatMoney(wallet && wallet.earned)} />
                <DetailRow label={T.redeemed} value={formatMoney(wallet && wallet.redeemed)} />
                <DetailRow label={T.walletBalance} value={formatMoney(available)} bold last />
              </View>

              <TextBox
                label={T.redeemAmount}
                prefix="₹"
                value={amountText}
                onChangeText={onAmountChange}
                keyboardType="decimal-pad"
                maxLength={10}
                editable={!redeeming}
                error={errors.amount}
                inputStyle={styles.amountInput}
                right={
                  <TouchableOpacity
                    onPress={() => onAmountChange(amountInput(available))}
                    disabled={redeeming}
                  >
                    <Text style={styles.maxBtn}>{T.useMax}</Text>
                  </TouchableOpacity>
                }
                style={styles.field}
              />
              {!errors.amount ? (
                <Text style={styles.fieldHint}>{T.maxAmountHint(formatMoney(available))}</Text>
              ) : null}

              <TextBox
                label={T.upiId}
                value={upi}
                onChangeText={t => {
                  setUpi(t.replace(/\s/g, ''))
                  setErrors(e => ({ ...e, upi: null }))
                }}
                placeholder={T.upiPlaceholder}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                maxLength={100}
                editable={!redeeming}
                error={errors.upi}
                style={styles.field}
              />

              <Text style={styles.popupNote}>{T.redeemNote}</Text>

              <Button title={T.redeemNow} onPress={confirmRedeem} loading={redeeming} style={styles.popupBtn} />
              <Button
                title={T.cancel}
                variant="outline"
                onPress={() => setPopup(false)}
                disabled={redeeming}
                style={styles.popupBtn}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  )
}

const Stat = ({ label, value }) => (
  <View style={styles.stat}>
    <Text style={styles.statValue}>{value == null ? '–' : formatMoney(value)}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
)

const DetailRow = ({ label, value, bold, last }) => (
  <View style={[styles.detailRow, last && styles.detailRowLast]}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={[styles.detailValue, bold && styles.detailBold]}>{value}</Text>
  </View>
)

export default Wallet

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
  body: {
    flex: 1,
    backgroundColor: BODY_BG,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  list: {
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2),
    paddingBottom: responsiveHeight(3),
  },

  // balance
  balanceCard: {
    backgroundColor: '#3B2A10',
    borderRadius: 18,
    paddingVertical: responsiveHeight(2.2),
    paddingHorizontal: responsiveWidth(4),
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  balanceLabel: {
    color: '#E9D3AE',
    fontSize: responsiveFontSize(1.6),
    fontWeight: '700',
  },
  balanceValue: {
    marginTop: 4,
    color: '#FFFFFF',
    fontSize: responsiveFontSize(4.4),
    fontWeight: '800',
  },
  balanceHint: {
    color: '#C9B48F',
    fontSize: responsiveFontSize(1.35),
  },
  statsRow: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    marginTop: responsiveHeight(2),
    paddingTop: responsiveHeight(1.5),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(1.8),
    fontWeight: '800',
  },
  statLabel: {
    marginTop: 2,
    color: '#C9B48F',
    fontSize: responsiveFontSize(1.2),
    textAlign: 'center',
  },
  redeemBtn: {
    marginTop: responsiveHeight(2),
  },
  infoNote: {
    marginTop: responsiveHeight(1),
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
    textAlign: 'center',
  },

  // history filters
  sectionTitle: {
    marginTop: responsiveHeight(3),
    marginBottom: responsiveHeight(1.2),
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
  },
  dateBtn: {
    marginBottom: responsiveHeight(1.2),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: responsiveHeight(0.5),
  },
  chip: {
    paddingHorizontal: responsiveWidth(3.2),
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
    fontSize: responsiveFontSize(1.5),
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  loader: {
    marginTop: responsiveHeight(6),
  },
  moreLoader: {
    marginVertical: responsiveHeight(2),
  },

  // history rows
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
    marginBottom: 4,
  },
  cardAmount: {
    flex: 1,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.2),
    fontWeight: '800',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 9,
    overflow: 'hidden',
    fontSize: responsiveFontSize(1.3),
    fontWeight: '800',
  },
  cardDate: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.35),
    marginTop: 2,
  },
  remarks: {
    marginTop: 4,
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.45),
  },
  empty: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
    marginTop: responsiveHeight(4),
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
  popupBalance: {
    marginTop: responsiveHeight(1.5),
    marginBottom: responsiveHeight(2),
    paddingHorizontal: responsiveWidth(3),
    borderRadius: 12,
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#F0E7DA',
  },
  field: {
    marginBottom: responsiveHeight(0.6),
  },
  fieldHint: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.35),
    marginBottom: responsiveHeight(1.4),
  },
  amountInput: {
    fontWeight: '800',
    color: PRIMARY,
  },
  maxBtn: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.55),
    fontWeight: '800',
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  cardUpi: {
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.4),
    fontWeight: '600',
    marginTop: 2,
  },
  popup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: responsiveWidth(5),
  },
  popupTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.3),
    fontWeight: '800',
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: responsiveHeight(0.9),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E7DA',
  },
  detailLabel: {
    flex: 1,
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.6),
  },
  detailValue: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.7),
    fontWeight: '600',
  },
  detailBold: {
    fontWeight: '800',
    color: PRIMARY,
  },
  popupNote: {
    marginTop: responsiveHeight(1.8),
    marginBottom: responsiveHeight(0.5),
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
    textAlign: 'center',
  },
  popupBtn: {
    marginTop: responsiveHeight(1.2),
  },
})
