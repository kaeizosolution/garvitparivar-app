import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import React, { useCallback, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import UserDashboard from './UserDashboard'
import StatBlocks from './StatBlocks'
import useSession from '../helpers/useSession'
import { T } from '../locales/strings'
import { getUserDashboard } from '../helpers/api'
import { formatMoney, formatNumber } from '../helpers/format'

const PRIMARY = '#A87936'

/**
 * Dashboard for accounts that scan coupons and have a wallet (Carpenter and
 * Architect - the same features): "Scan Coupon QR" card and the scan / wallet
 * stats blocks.
 *
 * Props:
 *  navigation - from the screen
 *  userType   - USER_TYPES.CARPENTER | USER_TYPES.ARCHITECT (dashboard title)
 *  icon       - emoji shown when the user has no photo
 */
const ScanWalletDashboard = ({ navigation, userType, icon }) => {
  // UserDashboard has its own session; this one only supplies the token for stats.
  const { token } = useSession(navigation, { refreshOnMount: false })
  const [stats, setStats] = useState(null)

  const loadStats = useCallback(async () => {
    if (!token) return
    try {
      setStats(await getUserDashboard(token))
    } catch (e) {
      // Blocks keep showing "–"; the screen itself still works.
    }
  }, [token])

  // Reload whenever the dashboard comes back into view (e.g. after a scan or redeem).
  useFocusEffect(
    useCallback(() => {
      loadStats()
    }, [loadStats]),
  )

  const openScanner = () => navigation.navigate('ScanQr')
  const openScans = () => navigation.navigate('Scan')
  const openWallet = () => navigation.navigate('Wallet')

  const s = stats || {}
  const blocks = [
    {
      icon: '📷',
      text: T.userStats.totalScans,
      value: stats ? formatNumber(s.total_scans) : '–',
      sub: T.viewAllSub,
      onPress: openScans,
    },
    {
      icon: '📅',
      text: T.userStats.todayScans,
      value: stats ? formatNumber(s.today_scans) : '–',
      sub: stats ? T.todayEarnedSub(formatMoney(s.today_earned)) : '',
      onPress: openScans,
    },
    {
      icon: '👛',
      text: T.userStats.walletBalance,
      value: stats ? formatMoney(s.available) : '–',
      sub: stats && Number(s.pending) > 0 ? T.inProcessSub(formatMoney(s.pending)) : T.redeemNow,
      onPress: openWallet,
      highlight: true,
    },
    {
      icon: '💰',
      text: T.userStats.totalEarned,
      value: stats ? formatMoney(s.earned) : '–',
      sub: stats ? T.redeemedSub(formatMoney(s.redeemed)) : '',
      onPress: openWallet,
    },
  ]

  return (
    <UserDashboard
      navigation={navigation}
      icon={icon}
      title={T.dashboardTitle(userType)}
      onRefresh={loadStats}
    >
      <TouchableOpacity
        style={styles.scanCard}
        onPress={openScanner}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={T.scanQrButton}
      >
        <View style={styles.scanIcon}>
          <Text style={styles.scanIconText}>📷</Text>
        </View>
        <View style={styles.scanTextWrap}>
          <Text style={styles.scanTitle}>{T.scanQrButton}</Text>
          <Text style={styles.scanSub}>{T.scanQrButtonHint}</Text>
        </View>
        <Text style={styles.scanArrow}>›</Text>
      </TouchableOpacity>

      <StatBlocks title={T.myStats} blocks={blocks} />
    </UserDashboard>
  )
}

export default ScanWalletDashboard

const styles = StyleSheet.create({
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY,
    borderRadius: 16,
    padding: responsiveWidth(4.5),
    marginBottom: responsiveHeight(2),
    elevation: 4,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  scanIcon: {
    width: responsiveWidth(14),
    height: responsiveWidth(14),
    borderRadius: responsiveWidth(7),
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanIconText: {
    fontSize: responsiveFontSize(3),
  },
  scanTextWrap: {
    flex: 1,
    marginLeft: responsiveWidth(3.5),
  },
  scanTitle: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.1),
    fontWeight: '800',
  },
  scanSub: {
    marginTop: 2,
    color: '#FFF4E0',
    fontSize: responsiveFontSize(1.55),
  },
  scanArrow: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(4),
    fontWeight: '600',
    marginLeft: 8,
  },
})
