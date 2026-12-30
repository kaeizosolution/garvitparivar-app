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
import TextBox from '../../components/TextBox'
import Avatar from '../../components/Avatar'
import { formatDate } from '../../components/UserDashboard'
import { useAdminSession } from '../../helpers/useSession'
import { USER_TYPES, getAdminUsers } from '../../helpers/api'
import { T, USER_TYPE_TEXT, bi, typeLabel } from '../../locales/strings'
import { formatNumber } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'
const SEARCH_DELAY_MS = 400

const FILTERS = [
  { key: '', label: T.all },
  ...Object.values(USER_TYPES).map(type => ({
    key: type,
    label: bi(USER_TYPE_TEXT[type].hi, USER_TYPE_TEXT[type].en),
  })),
]

/** Carpenter / Architect / Dealer list for admins (opened from the admin dashboard). */
const AdminUsers = ({ navigation }) => {
  const { ready, token, handleError } = useAdminSession(navigation, { refreshOnMount: false })
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('') // debounced search
  const [userType, setUserType] = useState('')
  const [users, setUsers] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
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
        const res = await getAdminUsers(token, { search: query, userType, page: pageNo })
        if (id !== requestId.current) return // a newer search/filter replaced this one
        setUsers(prev => (pageNo === 1 ? res.users : [...prev, ...res.users]))
        setPage(pageNo)
        setTotal(Number(res.total) || 0)
        setHasMore(!!res.has_more)
      } catch (e) {
        if (id === requestId.current) handleError(e)
      }
    },
    [token, query, userType, handleError],
  )

  // First page whenever the search or filter changes.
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

  const renderItem = ({ item }) => {
    const place = [item.city, item.state_name].filter(Boolean).join(', ')
    return (
      <View style={styles.userCard}>
        <Avatar uri={item.photo_url} name={item.name} fallbackIcon="👤" size={responsiveWidth(12)} />
        <View style={styles.userInfo}>
          <View style={styles.nameRow}>
            <Text style={[styles.userName, !item.name && styles.noName]} numberOfLines={1}>
              {item.name || T.noName}
            </Text>
            {item.status !== 1 ? <Text style={styles.inactive}>{T.inactive}</Text> : null}
          </View>
          <Text style={styles.userSub}>+91 {item.mobile}</Text>
          {place ? (
            <Text style={styles.userSub} numberOfLines={1}>
              📍 {place}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            <Text style={styles.typeBadge}>{typeLabel(item)}</Text>
            <Text style={styles.joined}>
              {T.joined}: {formatDate(item.created)}
            </Text>
          </View>
        </View>
      </View>
    )
  }

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={BODY_BG} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={T.back}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>{T.userList}</Text>
            {!loading ? <Text style={styles.headerSub}>{T.totalCount(formatNumber(total))}</Text> : null}
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.filters}>
            <TextBox
              placeholder={T.searchUsers}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              returnKeyType="search"
              style={styles.search}
            />
            <View style={styles.chips}>
              {FILTERS.map(f => {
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
          </View>

          {!ready || loading ? (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          ) : (
            <FlatList
              data={users}
              keyExtractor={item => String(item.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              onEndReached={onEndReached}
              onEndReachedThreshold={0.4}
              refreshing={refreshing}
              onRefresh={onRefresh}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={styles.empty}>{T.noUsers}</Text>}
              ListFooterComponent={
                loadingMore ? <ActivityIndicator color={PRIMARY} style={styles.moreLoader} /> : null
              }
            />
          )}
        </View>
      </View>
    </ScreenWrapper>
  )
}

export default AdminUsers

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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(3.6),
    lineHeight: responsiveFontSize(4),
    fontWeight: '600',
    marginTop: -3,
  },
  headerTextWrap: {
    flex: 1,
    marginLeft: responsiveWidth(3.5),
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
  userCard: {
    flexDirection: 'row',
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
  userInfo: {
    flex: 1,
    marginLeft: responsiveWidth(3),
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    flexShrink: 1,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.9),
    fontWeight: '800',
  },
  noName: {
    color: '#A8998A',
    fontStyle: 'italic',
    fontWeight: '600',
  },
  inactive: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: '#FDE7E5',
    color: '#B3261E',
    fontSize: responsiveFontSize(1.25),
    fontWeight: '700',
  },
  userSub: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.6),
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: responsiveHeight(0.7),
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#F1E3CF',
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.35),
    fontWeight: '700',
    marginRight: 8,
  },
  joined: {
    color: '#A8998A',
    fontSize: responsiveFontSize(1.35),
  },
  empty: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
    marginTop: responsiveHeight(6),
  },
})
