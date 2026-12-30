import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import React, { useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import Toast from 'react-native-simple-toast'
import ScreenWrapper from './ScreenWrapper'
import Footer, { FOOTER_BG } from './Footer'
import Avatar from './Avatar'
import useSession from '../helpers/useSession'
import { T, typeLabel } from '../locales/strings'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'

export const formatDate = (value, withTime) => {
  if (!value) return '--'
  const d = new Date(String(value).replace(' ', 'T'))
  if (isNaN(d)) return '--'
  const opts = withTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' }
  return d.toLocaleString('en-IN', opts)
}

/**
 * Shared layout for the Carpenter / Architect / Dealer dashboards:
 * header, welcome card, role-specific content (children), account summary, footer tabs.
 * The profile form lives on the Profile screen (Profile tab).
 *
 * Props:
 *  navigation - from the screen
 *  icon       - emoji shown when the user has no photo
 *  title      - e.g. "Carpenter Dashboard"
 *  children   - role-specific content shown under the welcome card
 *  onRefresh  - optional async extra reload on pull-to-refresh (e.g. stats)
 */
const UserDashboard = ({ navigation, icon, title, children, onRefresh: onExtraRefresh }) => {
  const { ready, user, refresh } = useSession(navigation)
  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([refresh(), onExtraRefresh ? onExtraRefresh() : null])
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

  const profileIncomplete = !user.name
  const goToProfile = () => navigation.navigate('Profile')

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={FOOTER_BG} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.ring, styles.ringTopRight]} />
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={goToProfile} activeOpacity={0.8}>
              <Avatar uri={user.photo_url} name={user.name} fallbackIcon={icon} size={responsiveWidth(13)} />
            </TouchableOpacity>
            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>{title}</Text>
              <Text style={styles.headerSub}>+91 {user.mobile}</Text>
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
          {/* Welcome */}
          <View style={styles.card}>
            <Text style={styles.welcome}>{T.welcome(user.name)}</Text>
            <Text style={styles.muted}>{T.accountLine(user, user.mobile)}</Text>
            {profileIncomplete ? (
              <TouchableOpacity style={styles.warnBadge} onPress={goToProfile}>
                <Text style={styles.warnText}>{T.completeProfile}</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {children}

          {/* Account */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{T.account}</Text>
            <Row label={T.accountType} value={typeLabel(user)} />
            <Row label={T.mobile} value={`+91 ${user.mobile}`} />
            <Row label={T.memberSince} value={formatDate(user.created)} />
            <Row label={T.lastLogin} value={formatDate(user.last_login, true)} last />
          </View>
        </ScrollView>

        <Footer navigation={navigation} active="dashboard" user={user} />
      </View>
    </ScreenWrapper>
  )
}

const Row = ({ label, value, last }) => (
  <View style={[styles.row, last && styles.rowLast]}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{value}</Text>
  </View>
)

/**
 * Grid of action tiles for the role-specific section of a dashboard.
 * tiles: [{ icon, text: { hi, en }, onPress? }] - Hindi shown above English.
 */
export const DashboardTiles = ({ title, tiles }) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{title}</Text>
    <View style={styles.tiles}>
      {tiles.map(tile => (
        <TouchableOpacity
          key={tile.text.en}
          style={styles.tile}
          activeOpacity={0.8}
          onPress={tile.onPress || (() => Toast.show(T.comingSoon, Toast.SHORT))}
        >
          <View style={styles.tileIcon}>
            <Text style={styles.tileIconText}>{tile.icon}</Text>
          </View>
          <Text style={styles.tileLabel} numberOfLines={2}>
            {tile.text.hi}
          </Text>
          <Text style={styles.tileLabelEn} numberOfLines={2}>
            {tile.text.en}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
)

export default UserDashboard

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
  welcome: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.3),
    fontWeight: '800',
    marginBottom: 4,
  },
  muted: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.75),
  },
  warnBadge: {
    alignSelf: 'flex-start',
    marginTop: responsiveHeight(1.2),
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FFF3CD',
  },
  warnText: {
    color: '#8A6100',
    fontSize: responsiveFontSize(1.6),
    fontWeight: '600',
  },
  cardTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
    marginBottom: responsiveHeight(1.5),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: responsiveHeight(1.1),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E7DA',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.75),
  },
  rowValue: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.75),
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 10,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  tile: {
    width: '48%',
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#F0E7DA',
    borderRadius: 14,
    paddingVertical: responsiveHeight(2),
    alignItems: 'center',
    marginBottom: responsiveHeight(1.5),
  },
  tileIcon: {
    width: responsiveWidth(12),
    height: responsiveWidth(12),
    borderRadius: responsiveWidth(6),
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: responsiveHeight(1),
  },
  tileIconText: {
    fontSize: responsiveFontSize(2.6),
  },
  tileLabel: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.75),
    fontWeight: '700',
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  tileLabelEn: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.55),
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 4,
  },
})
