import {
  ActivityIndicator,
  FlatList,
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
import DateFilterButton from '../../components/DateFilterButton'
import { formatDate } from '../../components/UserDashboard'
import useSession from '../../helpers/useSession'
import { COUPON_TYPES, USER_TYPES, getDealerCoupons } from '../../helpers/api'
import { T, typeLabel } from '../../locales/strings'
import { formatMoney, formatNumber } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'
const SEARCH_DELAY_MS = 400

const STATUS_FILTERS = [
  { key: '', label: T.all },
  { key: 'not_scanned', label: T.notScanned },
  { key: 'scanned', label: T.scanned },
]

const TYPE_FILTERS = [{ key: '', label: T.all }, ...COUPON_TYPES.map(t => ({ key: t, label: t }))]

/**
 * Dealer "Coupon" tab: the dealer's own coupons, newest first, with scanned /
 * not scanned status and who scanned it. Filters: code, date, status, type.
 * route.params.status (from the dashboard blocks) pre-selects the status filter.
 */
const DealerCoupons = ({ navigation, route }) => {
  const { ready, token, user, handleError } = useSession(navigation, { refreshOnMount: false })
  const isDealer = ready && user && user.user_type === USER_TYPES.DEALER

  const params = route.params || {}
  const [status, setStatus] = useState(params.status || '')
  const [type, setType] = useState('')
  const [date, setDate] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('') // debounced search
  const [coupons, setCoupons] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const requestId = useRef(0)

  // Opened again from a dashboard block while already in the stack.
  useEffect(() => {
    if (params.at) setStatus(params.status || '')
  }, [params.at, params.status])

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS)
    return () => clearTimeout(t)
  }, [search])

  const fetchPage = useCallback(
    async pageNo => {
      const id = ++requestId.current
      try {
        const res = await getDealerCoupons(token, { status, type, date, search: query, page: pageNo })
        if (id !== requestId.current) return // a newer filter replaced this one
        setCoupons(prev => (pageNo === 1 ? res.coupons : [...prev, ...res.coupons]))
        setPage(pageNo)
        setTotal(Number(res.total) || 0)
        setTotalAmount(Number(res.total_amount) || 0)
        setHasMore(!!res.has_more)
      } catch (e) {
        if (id === requestId.current) handleError(e)
      }
    },
    [token, status, type, date, query, handleError],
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

  const renderItem = ({ item }) => {
    const by = item.scanned_by
    return (
      <View style={styles.card}>
        <View style={[styles.cardIcon, item.is_scanned ? styles.iconScanned : styles.iconOpen]}>
          <Text style={styles.cardIconText}>{item.is_scanned ? '✅' : '🎟️'}</Text>
        </View>
        <View style={styles.cardInfo}>
          {/* Full width, no line limit: the whole code must always be readable. */}
          <Text style={styles.code} selectable>
            {item.code}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.typeBadge}>{item.type}</Text>
            <Text style={styles.amount}>{formatMoney(item.amount)}</Text>
            <Text style={[styles.status, item.is_scanned ? styles.statusScanned : styles.statusOpen]}>
              {item.is_scanned ? T.scanned : T.notScanned}
            </Text>
          </View>
          {item.is_scanned && by ? (
            <Text style={styles.sub} numberOfLines={2}>
              👤 {by.name || by.mobile} ({typeLabel(by.user_type)})
              {item.scanned_at ? ` · ${formatDate(item.scanned_at, true)}` : ''}
            </Text>
          ) : null}
          <Text style={styles.date}>
            {T.generatedOn}: {formatDate(item.created)}
          </Text>
        </View>
      </View>
    )
  }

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
            placeholder={T.searchCode}
            value={search}
            onChangeText={t => setSearch(t.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.search}
          />
          <DateFilterButton value={date} onChange={setDate} style={styles.dateBtn} />
          {chips(STATUS_FILTERS, status, setStatus)}
          {chips(TYPE_FILTERS, type, setType)}
          {!loading ? (
            <Text style={styles.resultLine}>
              {T.couponsSummary(formatNumber(total), formatMoney(totalAmount))}
            </Text>
          ) : null}
        </View>
        {loading ? (
          <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
        ) : (
          <FlatList
            data={coupons}
            keyExtractor={item => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onEndReached={onEndReached}
            onEndReachedThreshold={0.4}
            refreshing={refreshing}
            onRefresh={onRefresh}
            ListEmptyComponent={<Text style={styles.empty}>{T.noDealerCoupons}</Text>}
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
          <Text style={styles.headerTitle}>{T.dealerCouponsTitle}</Text>
        </View>
        <View style={styles.body}>{body}</View>
        {ready ? <Footer navigation={navigation} active="coupon" user={user} /> : null}
      </View>
    </ScreenWrapper>
  )
}

export default DealerCoupons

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
  cardIcon: {
    width: responsiveWidth(11),
    height: responsiveWidth(11),
    borderRadius: responsiveWidth(5.5),
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOpen: {
    backgroundColor: '#F1E3CF',
  },
  iconScanned: {
    backgroundColor: '#E6F4EA',
  },
  cardIconText: {
    fontSize: responsiveFontSize(2.2),
  },
  cardInfo: {
    flex: 1,
    marginLeft: responsiveWidth(3),
  },
  code: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.85),
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(0.6),
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#F1E3CF',
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.35),
    fontWeight: '800',
    marginRight: 8,
  },
  amount: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.8),
    fontWeight: '800',
  },
  status: {
    marginLeft: 'auto',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    overflow: 'hidden',
    fontSize: responsiveFontSize(1.2),
    fontWeight: '800',
  },
  statusOpen: {
    backgroundColor: '#FFF1D6',
    color: '#9A6A00',
  },
  statusScanned: {
    backgroundColor: '#E6F4EA',
    color: '#1E7B34',
  },
  sub: {
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.45),
    marginTop: 4,
  },
  date: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.3),
    marginTop: 3,
  },
  empty: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
    marginTop: responsiveHeight(6),
    paddingHorizontal: responsiveWidth(6),
  },
})
