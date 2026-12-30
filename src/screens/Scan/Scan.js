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
import DateFilterButton from '../../components/DateFilterButton'
import { formatDate } from '../../components/UserDashboard'
import useSession from '../../helpers/useSession'
import { COUPON_TYPES, canScan, getScans } from '../../helpers/api'
import { T, dealerLabel } from '../../locales/strings'
import { formatMoney, formatNumber } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'

const TYPE_FILTERS = [{ key: '', label: T.all }, ...COUPON_TYPES.map(t => ({ key: t, label: t }))]

/** Scan tab: the user's scanned coupons with date / type filters and totals. */
const Scan = ({ navigation, route }) => {
  const { ready, token, user, handleError } = useSession(navigation, { refreshOnMount: false })
  const [date, setDate] = useState('')
  const [type, setType] = useState('')
  const [scans, setScans] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const requestId = useRef(0)

  const fetchPage = useCallback(
    async pageNo => {
      if (!token) return
      const id = ++requestId.current
      try {
        const res = await getScans(token, { date, type, page: pageNo })
        if (id !== requestId.current) return // a newer filter replaced this one
        setScans(prev => (pageNo === 1 ? res.scans : [...prev, ...res.scans]))
        setPage(pageNo)
        setTotal(Number(res.total) || 0)
        setTotalAmount(Number(res.total_amount) || 0)
        setHasMore(!!res.has_more)
      } catch (e) {
        if (id === requestId.current) handleError(e)
      }
    },
    [token, date, type, handleError],
  )

  // First page on filter change and after a new scan (ScanQr passes refreshAt).
  const refreshAt = route.params && route.params.refreshAt
  useEffect(() => {
    if (!token) return
    setLoading(true)
    fetchPage(1).finally(() => setLoading(false))
  }, [token, fetchPage, refreshAt])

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

  const scanner = ready && canScan(user)
  const filtered = !!(date || type)

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardIcon}>
        <Text style={styles.cardIconText}>🎟️</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.code} selectable>
          {item.code}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.typeBadge}>{item.type}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            🏪 {dealerLabel(item.dealer)}
          </Text>
        </View>
        <Text style={styles.date}>
          {T.scannedOn}: {formatDate(item.scanned_at, true)}
        </Text>
      </View>
      <Text style={styles.amount}>+{formatMoney(item.amount)}</Text>
    </View>
  )

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={ready ? FOOTER_BG : PRIMARY} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{T.scanTitle}</Text>
          {scanner ? (
            <TouchableOpacity
              style={styles.scanBtn}
              onPress={() => navigation.navigate('ScanQr')}
              activeOpacity={0.8}
            >
              <Text style={styles.scanBtnText}>📷 {T.scanNow}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.body}>
          <View style={styles.filters}>
            <View style={styles.summary}>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>{T.totalScans}</Text>
                <Text style={styles.summaryValue}>{loading ? '–' : formatNumber(total)}</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>{T.totalEarned}</Text>
                <Text style={[styles.summaryValue, styles.summaryMoney]}>
                  {loading ? '–' : formatMoney(totalAmount)}
                </Text>
              </View>
            </View>

            <DateFilterButton value={date} onChange={setDate} style={styles.dateBtn} />
            <View style={styles.chips}>
              {TYPE_FILTERS.map(f => {
                const active = f.key === type
                return (
                  <TouchableOpacity
                    key={f.key || 'all'}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setType(f.key)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          {!ready || loading ? (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          ) : (
            <FlatList
              data={scans}
              keyExtractor={item => String(item.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              onEndReached={onEndReached}
              onEndReachedThreshold={0.4}
              refreshing={refreshing}
              onRefresh={onRefresh}
              ListEmptyComponent={
                <Text style={styles.empty}>{filtered ? T.noScansFiltered : T.noScans}</Text>
              }
              ListFooterComponent={
                loadingMore ? <ActivityIndicator color={PRIMARY} style={styles.moreLoader} /> : null
              }
            />
          )}
        </View>

        {ready ? <Footer navigation={navigation} active="scan" user={user} /> : null}
      </View>
    </ScreenWrapper>
  )
}

export default Scan

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2),
    paddingBottom: responsiveHeight(2.5),
  },
  headerTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
  },
  scanBtn: {
    backgroundColor: '#FFFBF5',
    borderRadius: 20,
    paddingHorizontal: responsiveWidth(3.5),
    paddingVertical: responsiveHeight(1),
  },
  scanBtnText: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.6),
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
  summary: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: responsiveHeight(1.4),
    marginBottom: responsiveHeight(1.5),
    elevation: 1,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  summaryBox: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: '#F0E7DA',
  },
  summaryLabel: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.4),
    fontWeight: '600',
  },
  summaryValue: {
    marginTop: 2,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.6),
    fontWeight: '800',
  },
  summaryMoney: {
    color: PRIMARY,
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
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconText: {
    fontSize: responsiveFontSize(2.3),
  },
  cardInfo: {
    flex: 1,
    marginLeft: responsiveWidth(3),
  },
  code: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.8),
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(0.5),
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 7,
    backgroundColor: '#F1E3CF',
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.3),
    fontWeight: '800',
    marginRight: 6,
  },
  sub: {
    flexShrink: 1,
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
  },
  date: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.3),
    marginTop: 3,
  },
  amount: {
    marginLeft: responsiveWidth(2),
    color: '#1E7B34',
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
  },
  empty: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
    marginTop: responsiveHeight(5),
    paddingHorizontal: responsiveWidth(6),
  },
})
