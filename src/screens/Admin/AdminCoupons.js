import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import QRCode from 'react-native-qrcode-svg'
import ScreenWrapper from '../../components/ScreenWrapper'
import SelectBox from '../../components/SelectBox'
import DateFilterButton from '../../components/DateFilterButton'
import { AdminFooter, FOOTER_BG } from '../../components/Footer'
import { formatDate } from '../../components/UserDashboard'
import { useAdminSession } from '../../helpers/useSession'
import { getAdminCoupons, getAdminDealers } from '../../helpers/api'
import { T, dealerLabel, typeLabel } from '../../locales/strings'
import { formatMoney, formatNumber } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'

const STATUS_FILTERS = [
  { key: '', label: T.all },
  { key: 'unused', label: T.unused },
  { key: 'used', label: T.used },
]

/**
 * Admin coupon list (footer tab): newest first, filters by dealer / date / used,
 * a QR code per coupon (holds the coupon code) and a Generate button.
 */
const AdminCoupons = ({ navigation, route }) => {
  const { ready, token, user, handleError } = useAdminSession(navigation, { refreshOnMount: false })
  const [dealers, setDealers] = useState([])
  const [dealersLoading, setDealersLoading] = useState(true)
  const [dealerId, setDealerId] = useState('')
  const [date, setDate] = useState('')
  const [status, setStatus] = useState('')
  const [coupons, setCoupons] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [preview, setPreview] = useState(null) // coupon shown in the big-QR popup
  const requestId = useRef(0)

  useEffect(() => {
    if (!token) return
    getAdminDealers(token)
      .then(setDealers)
      .catch(handleError)
      .finally(() => setDealersLoading(false))
  }, [token, handleError])

  const dealerOptions = useMemo(
    () => [{ value: '', label: T.allDealers }, ...dealers.map(d => ({ value: d.id, label: dealerLabel(d) }))],
    [dealers],
  )

  const fetchPage = useCallback(
    async pageNo => {
      if (!token) return
      const id = ++requestId.current
      try {
        const res = await getAdminCoupons(token, { dealerId, date, status, page: pageNo })
        if (id !== requestId.current) return // a newer filter replaced this one
        setCoupons(prev => (pageNo === 1 ? res.coupons : [...prev, ...res.coupons]))
        setPage(pageNo)
        setTotal(Number(res.total) || 0)
        setHasMore(!!res.has_more)
      } catch (e) {
        if (id === requestId.current) handleError(e)
      }
    },
    [token, dealerId, date, status, handleError],
  )

  // First page whenever a filter changes, and after new coupons are generated.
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

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.qrWrap}
        onPress={() => setPreview(item)}
        activeOpacity={0.8}
        accessibilityLabel={T.tapToEnlarge}
      >
        <QRCode value={item.code} size={responsiveWidth(19)} quietZone={4} />
      </TouchableOpacity>

      <View style={styles.cardInfo}>
        {/* Full width, no line limit: the whole code must always be readable. */}
        <Text style={styles.code} selectable>
          {item.code}
        </Text>

        <View style={styles.metaRow}>
          <Text style={styles.typeBadge}>{item.type}</Text>
          <Text style={styles.amount}>{formatMoney(item.amount)}</Text>
          <Text style={[styles.status, item.is_used ? styles.statusUsed : styles.statusUnused]}>
            {item.is_used ? T.used : T.unused}
          </Text>
        </View>

        <Text style={styles.sub} numberOfLines={1}>
          🏪 {dealerLabel(item.dealer)}
        </Text>
        {item.is_used && item.used_by ? (
          <Text style={styles.sub} numberOfLines={1}>
            ✅ {T.usedBy}: {item.used_by.name || item.used_by.mobile} ({typeLabel(item.used_by)})
            {item.used_at ? ` · ${formatDate(item.used_at)}` : ''}
          </Text>
        ) : null}
        <Text style={styles.date}>
          {T.generatedOn}: {formatDate(item.created, true)}
        </Text>
      </View>
    </View>
  )

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={ready ? FOOTER_BG : PRIMARY} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>{T.couponsTitle}</Text>
            {!loading ? <Text style={styles.headerSub}>{T.totalCount(formatNumber(total))}</Text> : null}
          </View>
          <TouchableOpacity
            style={styles.generateBtn}
            onPress={() => navigation.navigate('AdminGenerateCoupons')}
            activeOpacity={0.8}
            disabled={!ready}
          >
            <Text style={styles.generateText}>＋ {T.generate}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <View style={styles.filters}>
            <View style={styles.filterRow}>
              <SelectBox
                label={null}
                placeholder={T.allDealers}
                options={dealerOptions}
                value={dealerId}
                onChange={setDealerId}
                loading={dealersLoading}
                style={styles.dealerSelect}
              />
              <DateFilterButton value={date} onChange={setDate} style={styles.dateBtn} />
            </View>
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
          </View>

          {!ready || loading ? (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          ) : (
            <FlatList
              data={coupons}
              keyExtractor={item => String(item.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              onEndReached={onEndReached}
              onEndReachedThreshold={0.4}
              refreshing={refreshing}
              onRefresh={onRefresh}
              initialNumToRender={8}
              windowSize={7}
              ListEmptyComponent={<Text style={styles.empty}>{T.noCoupons}</Text>}
              ListFooterComponent={
                loadingMore ? <ActivityIndicator color={PRIMARY} style={styles.moreLoader} /> : null
              }
            />
          )}
        </View>

        {ready ? <AdminFooter navigation={navigation} active="coupons" user={user} /> : null}
      </View>

      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setPreview(null)}>
          {preview ? (
            <View style={styles.qrSheet}>
              <QRCode value={preview.code} size={responsiveWidth(62)} quietZone={10} />
              <Text style={styles.bigCode} selectable>
                {preview.code}
              </Text>
              <Text style={styles.bigMeta}>
                {preview.type} · {formatMoney(preview.amount)}
              </Text>
              <Text style={styles.bigDealer} numberOfLines={1}>
                🏪 {dealerLabel(preview.dealer)}
              </Text>
              <Text style={styles.scanHint}>{T.scanHint}</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setPreview(null)}>
                <Text style={styles.closeText}>{T.close}</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </TouchableOpacity>
      </Modal>
    </ScreenWrapper>
  )
}

export default AdminCoupons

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
  headerTextWrap: {
    flex: 1,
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
  generateBtn: {
    backgroundColor: '#FFFBF5',
    borderRadius: 20,
    paddingHorizontal: responsiveWidth(3.5),
    paddingVertical: responsiveHeight(1),
  },
  generateText: {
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
  filterRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: responsiveHeight(1.2),
  },
  dealerSelect: {
    flex: 1,
    width: undefined,
    marginBottom: 0,
  },
  dateBtn: {
    marginLeft: responsiveWidth(2),
    maxWidth: responsiveWidth(42),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: responsiveHeight(0.5),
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
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: responsiveWidth(3),
    marginBottom: responsiveHeight(1.3),
    elevation: 1,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  qrWrap: {
    alignSelf: 'center',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EFE6D8',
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
  status: {
    marginLeft: 'auto',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    fontSize: responsiveFontSize(1.2),
    fontWeight: '700',
  },
  statusUnused: {
    backgroundColor: '#E6F4EA',
    color: '#1E7B34',
  },
  statusUsed: {
    backgroundColor: '#ECE7E1',
    color: '#6B5E50',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(0.6),
    marginBottom: responsiveHeight(0.3),
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#F1E3CF',
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.4),
    fontWeight: '800',
    marginRight: 8,
  },
  amount: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.8),
    fontWeight: '800',
  },
  sub: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.5),
    marginTop: 2,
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
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: responsiveWidth(6),
  },
  qrSheet: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    alignItems: 'center',
    padding: responsiveWidth(6),
  },
  bigCode: {
    marginTop: responsiveHeight(2),
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.6),
    fontWeight: '800',
    textAlign: 'center',
  },
  bigMeta: {
    marginTop: 4,
    color: PRIMARY,
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
  },
  bigDealer: {
    marginTop: 4,
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.7),
  },
  scanHint: {
    marginTop: responsiveHeight(1.5),
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.5),
    textAlign: 'center',
  },
  closeBtn: {
    marginTop: responsiveHeight(2),
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: PRIMARY,
  },
  closeText: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.8),
    fontWeight: '700',
  },
})
