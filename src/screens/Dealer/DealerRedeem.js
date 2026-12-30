import {
  ActivityIndicator,
  FlatList,
  Modal,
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
import ScreenWrapper from '../../components/ScreenWrapper'
import Footer, { FOOTER_BG } from '../../components/Footer'
import TextBox from '../../components/TextBox'
import { formatDate } from '../../components/UserDashboard'
import useSession from '../../helpers/useSession'
import {
  SCAN_USER_TYPES,
  USER_TYPES,
  getDealerRedeemerScans,
  getDealerRedeemers,
} from '../../helpers/api'
import { T, typeLabel } from '../../locales/strings'
import { formatMoney, formatNumber } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'
const SEARCH_DELAY_MS = 400

const TYPE_FILTERS = [
  { key: '', label: T.all },
  ...SCAN_USER_TYPES.map(t => ({ key: t, label: typeLabel(t) })),
]

/**
 * Dealer "Redeem" tab: carpenters / architects who redeemed (scanned) the
 * dealer's coupons, with coupon count and total amount. Tapping one opens a
 * popup with that person's redeem transactions.
 */
const DealerRedeem = ({ navigation }) => {
  const { ready, token, user, handleError } = useSession(navigation, { refreshOnMount: false })
  const isDealer = ready && user && user.user_type === USER_TYPES.DEALER

  const [userType, setUserType] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('') // debounced search
  const [redeemers, setRedeemers] = useState([])
  const [summary, setSummary] = useState({ total: 0, scans: 0, amount: 0 })
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const requestId = useRef(0)

  // Transactions popup
  const [selected, setSelected] = useState(null)
  const [scans, setScans] = useState([])
  const [scansPage, setScansPage] = useState(1)
  const [scansMore, setScansMore] = useState(false)
  const [scansLoading, setScansLoading] = useState(false)
  const [scansLoadingMore, setScansLoadingMore] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS)
    return () => clearTimeout(t)
  }, [search])

  const fetchPage = useCallback(
    async pageNo => {
      const id = ++requestId.current
      try {
        const res = await getDealerRedeemers(token, { search: query, userType, page: pageNo })
        if (id !== requestId.current) return // a newer filter replaced this one
        setRedeemers(prev => (pageNo === 1 ? res.redeemers : [...prev, ...res.redeemers]))
        setPage(pageNo)
        setSummary({
          total: Number(res.total) || 0,
          scans: Number(res.total_scans) || 0,
          amount: Number(res.total_amount) || 0,
        })
        setHasMore(!!res.has_more)
      } catch (e) {
        if (id === requestId.current) handleError(e)
      }
    },
    [token, query, userType, handleError],
  )

  useEffect(() => {
    if (!isDealer) return
    setLoading(true)
    fetchPage(1).finally(() => setLoading(false))
  }, [isDealer, fetchPage])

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

  /* ------------------------------ popup ------------------------------ */

  const loadScans = async (person, pageNo) => {
    try {
      const res = await getDealerRedeemerScans(token, person.id, pageNo)
      setScans(prev => (pageNo === 1 ? res.scans : [...prev, ...res.scans]))
      setScansPage(pageNo)
      setScansMore(!!res.has_more)
    } catch (e) {
      handleError(e)
    }
  }

  const openPerson = async person => {
    setSelected(person)
    setScans([])
    setScansLoading(true)
    await loadScans(person, 1)
    setScansLoading(false)
  }

  const onScansEnd = async () => {
    if (!selected || !scansMore || scansLoading || scansLoadingMore) return
    setScansLoadingMore(true)
    await loadScans(selected, scansPage + 1)
    setScansLoadingMore(false)
  }

  /* ------------------------------ render ------------------------------ */

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => openPerson(item)} activeOpacity={0.8}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.user_type === USER_TYPES.ARCHITECT ? '📐' : '🔨'}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={[styles.name, !item.name && styles.noName]} numberOfLines={1}>
          {item.name || T.noName}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {typeLabel(item.user_type)} · {item.mobile}
          {item.city ? ` · ${item.city}` : ''}
        </Text>
        <Text style={styles.date}>
          {T.lastScan}: {formatDate(item.last_scan, true)}
        </Text>
      </View>
      <View style={styles.totals}>
        <Text style={styles.amount}>{formatMoney(item.amount)}</Text>
        <Text style={styles.count}>{T.couponsCount(formatNumber(item.coupons))}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  )

  const renderScan = ({ item }) => (
    <View style={styles.txRow}>
      <View style={styles.txInfo}>
        <Text style={styles.txCode} selectable>
          {item.code}
        </Text>
        <Text style={styles.txDate}>
          <Text style={styles.txType}>{item.type}</Text> · {formatDate(item.scanned_at, true)}
        </Text>
      </View>
      <Text style={styles.txAmount}>{formatMoney(item.amount)}</Text>
    </View>
  )

  const filtered = !!(userType || query)

  let body
  if (!ready) {
    body = <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
  } else if (!isDealer) {
    body = <Text style={styles.empty}>{T.onlyDealers}</Text>
  } else {
    body = (
      <>
        <View style={styles.filters}>
          <TextBox
            placeholder={T.searchRedeemers}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            returnKeyType="search"
            style={styles.search}
          />
          <View style={styles.chips}>
            {TYPE_FILTERS.map(f => {
              const active = f.key === userType
              return (
                <TouchableOpacity
                  key={f.key || 'all'}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setUserType(f.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
          {!loading ? (
            <View style={styles.summary}>
              <Text style={styles.summaryText}>
                {T.redeemersSummary(
                  formatNumber(summary.total),
                  formatNumber(summary.scans),
                  formatMoney(summary.amount),
                )}
              </Text>
            </View>
          ) : null}
        </View>
        {loading ? (
          <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
        ) : (
          <FlatList
            data={redeemers}
            keyExtractor={item => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onEndReached={onEndReached}
            onEndReachedThreshold={0.4}
            refreshing={refreshing}
            onRefresh={onRefresh}
            ListEmptyComponent={
              <Text style={styles.empty}>{filtered ? T.noRedeemersFiltered : T.noRedeemers}</Text>
            }
            ListFooterComponent={
              loadingMore ? <ActivityIndicator color={PRIMARY} style={styles.moreLoader} /> : null
            }
          />
        )}
      </>
    )
  }

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={ready ? FOOTER_BG : PRIMARY} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{T.dealerRedeemTitle}</Text>
        </View>
        <View style={styles.body}>{body}</View>
        {ready ? <Footer navigation={navigation} active="redeem" user={user} /> : null}
      </View>

      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.overlay}>
          {selected ? (
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <View style={styles.sheetTitleWrap}>
                  <Text style={styles.sheetTitle}>{T.redeemTransactions}</Text>
                  <Text style={styles.sheetName} numberOfLines={1}>
                    {selected.name || T.noName} · {selected.mobile}
                  </Text>
                  <Text style={styles.sheetSub}>{typeLabel(selected.user_type)}</Text>
                </View>
                <TouchableOpacity onPress={() => setSelected(null)} style={styles.closeX}>
                  <Text style={styles.closeXText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.sheetTotals}>
                <View style={styles.sheetTotal}>
                  <Text style={styles.sheetTotalValue}>{formatNumber(selected.coupons)}</Text>
                  <Text style={styles.sheetTotalLabel}>{T.totalScans}</Text>
                </View>
                <View style={styles.sheetDivider} />
                <View style={styles.sheetTotal}>
                  <Text style={[styles.sheetTotalValue, styles.sheetMoney]}>
                    {formatMoney(selected.amount)}
                  </Text>
                  <Text style={styles.sheetTotalLabel}>{T.amount}</Text>
                </View>
              </View>

              {scansLoading ? (
                <ActivityIndicator color={PRIMARY} size="large" style={styles.sheetLoader} />
              ) : (
                <FlatList
                  data={scans}
                  keyExtractor={item => String(item.id)}
                  renderItem={renderScan}
                  style={styles.sheetList}
                  onEndReached={onScansEnd}
                  onEndReachedThreshold={0.4}
                  ListEmptyComponent={<Text style={styles.empty}>{T.noScans}</Text>}
                  ListFooterComponent={
                    scansLoadingMore ? <ActivityIndicator color={PRIMARY} style={styles.moreLoader} /> : null
                  }
                />
              )}
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenWrapper>
  )
}

export default DealerRedeem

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
  filters: {
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2),
  },
  search: {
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
  summary: {
    backgroundColor: '#3B2A10',
    borderRadius: 12,
    paddingVertical: responsiveHeight(1),
    paddingHorizontal: responsiveWidth(3),
    marginBottom: responsiveHeight(1.2),
  },
  summaryText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(1.5),
    fontWeight: '700',
    textAlign: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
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
  avatar: {
    width: responsiveWidth(11),
    height: responsiveWidth(11),
    borderRadius: responsiveWidth(5.5),
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: responsiveFontSize(2.2),
  },
  cardInfo: {
    flex: 1,
    marginLeft: responsiveWidth(3),
  },
  name: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.85),
    fontWeight: '800',
  },
  noName: {
    color: '#A8998A',
    fontStyle: 'italic',
    fontWeight: '600',
  },
  sub: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.4),
    marginTop: 2,
  },
  date: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.3),
    marginTop: 2,
  },
  totals: {
    alignItems: 'flex-end',
    marginLeft: responsiveWidth(2),
  },
  amount: {
    color: '#1E7B34',
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
  },
  count: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.3),
    fontWeight: '600',
    marginTop: 2,
  },
  chevron: {
    color: '#C9B48F',
    fontSize: responsiveFontSize(3),
    marginLeft: responsiveWidth(2),
  },
  empty: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
    marginTop: responsiveHeight(5),
    paddingHorizontal: responsiveWidth(6),
  },

  // transactions popup (bottom sheet)
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
    minHeight: '50%',
    backgroundColor: BODY_BG,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: responsiveHeight(2),
    paddingHorizontal: responsiveWidth(5),
    paddingBottom: responsiveHeight(2),
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sheetTitleWrap: {
    flex: 1,
  },
  sheetTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.2),
    fontWeight: '800',
  },
  sheetName: {
    marginTop: 4,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.75),
    fontWeight: '700',
  },
  sheetSub: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
  },
  closeX: {
    padding: 6,
  },
  closeXText: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '700',
  },
  sheetTotals: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: responsiveHeight(1.2),
    marginVertical: responsiveHeight(1.5),
  },
  sheetTotal: {
    flex: 1,
    alignItems: 'center',
  },
  sheetDivider: {
    width: 1,
    backgroundColor: '#F0E7DA',
  },
  sheetTotalValue: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
  },
  sheetMoney: {
    color: '#1E7B34',
  },
  sheetTotalLabel: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.35),
    fontWeight: '600',
  },
  sheetLoader: {
    marginVertical: responsiveHeight(5),
  },
  sheetList: {
    flexGrow: 0,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: responsiveHeight(1.1),
    paddingHorizontal: responsiveWidth(3.5),
    marginBottom: responsiveHeight(1),
  },
  txInfo: {
    flex: 1,
  },
  txCode: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.75),
    fontWeight: '800',
  },
  txDate: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.3),
    marginTop: 2,
  },
  txType: {
    color: '#5C4A33',
    fontWeight: '800',
  },
  txAmount: {
    marginLeft: responsiveWidth(2),
    color: '#1E7B34',
    fontSize: responsiveFontSize(1.9),
    fontWeight: '800',
  },
})
