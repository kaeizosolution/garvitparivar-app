import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import React, { useCallback, useEffect, useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import ScreenWrapper from '../../components/ScreenWrapper'
import { AdminFooter, FOOTER_BG } from '../../components/Footer'
import Avatar from '../../components/Avatar'
import { useAdminSession } from '../../helpers/useSession'
import { getAdminDashboard } from '../../helpers/api'
import { formatMoney, formatNumber } from '../../helpers/format'
import { T, USER_TYPE_TEXT, typeLabel } from '../../locales/strings'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'

const MEDALS = ['🥇', '🥈', '🥉']

const AdminDashboard = ({ navigation }) => {
  const { ready, token, user: admin, handleError } = useAdminSession(navigation)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    if (!token) return
    try {
      const res = await getAdminDashboard(token)
      setData(res)
      setFailed(false)
    } catch (e) {
      setFailed(true)
      handleError(e)
    } finally {
      setLoading(false)
    }
  }, [token, handleError])

  useEffect(() => {
    load()
  }, [load])

  const onRefresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  if (!ready) {
    return (
      <ScreenWrapper topColor={PRIMARY} bottomColor={PRIMARY} backgroundColor={PRIMARY}>
        <View style={[styles.container, styles.center]}>
          <ActivityIndicator color="#FFFFFF" size="large" />
        </View>
      </ScreenWrapper>
    )
  }

  const stats = (data && data.stats) || {}
  const leaderboard = (data && data.leaderboard) || []
  const byType = stats.users_by_type || {}
  const goToUsers = () => navigation.navigate('AdminUsers')

  const blocks = [
    {
      key: 'users',
      icon: '👥',
      text: T.stats.totalUsers,
      value: formatNumber(stats.total_users),
      sub: Object.keys(USER_TYPE_TEXT)
        .map(type => `${USER_TYPE_TEXT[type].en} ${formatNumber(byType[type])}`)
        .join(' · '),
      onPress: goToUsers,
    },
    { key: 'scans', icon: '📷', text: T.stats.todayScans, value: formatNumber(stats.today_scans) },
    {
      key: 'commission',
      icon: '💰',
      text: T.stats.totalCommission,
      value: formatMoney(stats.total_commission),
    },
    {
      key: 'requests',
      icon: '✅',
      text: T.stats.approvedRequests,
      value: formatNumber(stats.approved_requests),
      onPress: () => navigation.navigate('AdminRequests'),
    },
  ]

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={FOOTER_BG} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.ring, styles.ringTopRight]} />
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.navigate('AdminProfile')} activeOpacity={0.8}>
              <Avatar uri={admin.photo_url} name={admin.name} fallbackIcon="🛡️" size={responsiveWidth(13)} />
            </TouchableOpacity>
            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>{T.adminDashboard}</Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {admin.name || admin.email}
                {admin.role ? ` · ${admin.role}` : ''}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[PRIMARY]} />
          }
        >
          {loading ? (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          ) : (
            <>
              {failed && !data ? <Text style={styles.failed}>{T.loadFailed}</Text> : null}

              {/* Stats blocks */}
              <View style={styles.grid}>
                {blocks.map(b => {
                  const Wrapper = b.onPress ? TouchableOpacity : View
                  return (
                    <Wrapper
                      key={b.key}
                      style={styles.stat}
                      {...(b.onPress ? { onPress: b.onPress, activeOpacity: 0.8 } : {})}
                    >
                      <View style={styles.statIcon}>
                        <Text style={styles.statIconText}>{b.icon}</Text>
                      </View>
                      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                        {b.value}
                      </Text>
                      <Text style={styles.statLabel} numberOfLines={1}>
                        {b.text.hi}
                      </Text>
                      <Text style={styles.statLabelEn} numberOfLines={1}>
                        {b.text.en}
                      </Text>
                      {b.sub ? (
                        <Text style={styles.statSub} numberOfLines={2}>
                          {b.sub}
                        </Text>
                      ) : null}
                    </Wrapper>
                  )
                })}
              </View>

              {/* Leaderboard */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>🏆 {T.leaderboard}</Text>
                </View>

                {leaderboard.length ? (
                  leaderboard.map((row, i) => (
                    <View
                      key={row.id}
                      style={[styles.leaderRow, i === leaderboard.length - 1 && styles.rowLast]}
                    >
                      <View style={styles.rank}>
                        {row.rank <= 3 ? (
                          <Text style={styles.medal}>{MEDALS[row.rank - 1]}</Text>
                        ) : (
                          <Text style={styles.rankText}>{row.rank}</Text>
                        )}
                      </View>
                      <Avatar uri={row.photo_url} name={row.name} fallbackIcon="👤" size={responsiveWidth(10)} />
                      <View style={styles.leaderInfo}>
                        <Text style={styles.leaderName} numberOfLines={1}>
                          {row.name || `+91 ${row.mobile}`}
                        </Text>
                        <Text style={styles.leaderSub} numberOfLines={1}>
                          {typeLabel(row.user_type)} · {T.scansCount(formatNumber(row.scans))}
                        </Text>
                      </View>
                      <Text style={styles.leaderAmount}>{formatMoney(row.commission)}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.empty}>{T.leaderboardEmpty}</Text>
                )}

                <TouchableOpacity style={styles.viewAll} onPress={goToUsers} activeOpacity={0.8}>
                  <Text style={styles.viewAllText}>{T.viewAllUsers}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>

        <AdminFooter navigation={navigation} active="dashboard" />
      </View>
    </ScreenWrapper>
  )
}

export default AdminDashboard

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    overflow: 'hidden',
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2.5),
    paddingBottom: responsiveHeight(3),
  },
  ring: {
    position: 'absolute',
    width: responsiveWidth(60),
    height: responsiveWidth(60),
    borderRadius: responsiveWidth(30),
    borderWidth: responsiveWidth(7),
    borderColor: 'rgba(255,255,255,0.07)',
  },
  ringTopRight: {
    top: -responsiveWidth(25),
    right: -responsiveWidth(20),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    fontSize: responsiveFontSize(1.7),
    marginTop: 2,
  },
  body: {
    flex: 1,
    backgroundColor: BODY_BG,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  bodyContent: {
    padding: responsiveWidth(5),
    paddingBottom: responsiveHeight(3),
  },
  loader: {
    marginTop: responsiveHeight(10),
  },
  failed: {
    color: '#B3261E',
    fontSize: responsiveFontSize(1.7),
    textAlign: 'center',
    marginBottom: responsiveHeight(2),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  stat: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: responsiveWidth(4),
    marginBottom: responsiveHeight(1.8),
    elevation: 2,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  statIcon: {
    width: responsiveWidth(10),
    height: responsiveWidth(10),
    borderRadius: responsiveWidth(5),
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: responsiveHeight(1),
  },
  statIconText: {
    fontSize: responsiveFontSize(2.3),
  },
  statValue: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.9),
    fontWeight: '800',
  },
  statLabel: {
    marginTop: 2,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.65),
    fontWeight: '700',
  },
  statLabelEn: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.5),
    fontWeight: '600',
  },
  statSub: {
    marginTop: responsiveHeight(0.6),
    color: PRIMARY,
    fontSize: responsiveFontSize(1.3),
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: responsiveWidth(4.5),
    marginBottom: responsiveHeight(2),
    elevation: 2,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  cardHeader: {
    marginBottom: responsiveHeight(1),
  },
  cardTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: responsiveHeight(1.2),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E7DA',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rank: {
    width: responsiveWidth(8),
    alignItems: 'center',
    marginRight: responsiveWidth(2),
  },
  medal: {
    fontSize: responsiveFontSize(2.6),
  },
  rankText: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.9),
    fontWeight: '800',
  },
  leaderInfo: {
    flex: 1,
    marginLeft: responsiveWidth(3),
  },
  leaderName: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.8),
    fontWeight: '700',
  },
  leaderSub: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
    marginTop: 1,
  },
  leaderAmount: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.8),
    fontWeight: '800',
    marginLeft: responsiveWidth(2),
  },
  empty: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.7),
    textAlign: 'center',
    paddingVertical: responsiveHeight(2),
  },
  viewAll: {
    marginTop: responsiveHeight(1.5),
    paddingVertical: responsiveHeight(1.4),
    borderRadius: 12,
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
  },
  viewAllText: {
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.75),
    fontWeight: '800',
  },
})
