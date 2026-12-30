import React, { useCallback, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import UserDashboard from '../../components/UserDashboard'
import StatBlocks from '../../components/StatBlocks'
import useSession from '../../helpers/useSession'
import { T } from '../../locales/strings'
import { USER_TYPES, getDealerDashboard } from '../../helpers/api'
import { formatMoney, formatNumber } from '../../helpers/format'

/** Dealer dashboard: coupon (scanned / not scanned) and redeem stats. */
const DealerDashboard = ({ navigation }) => {
  // UserDashboard has its own session; this one only supplies the token for stats.
  const { token } = useSession(navigation, { refreshOnMount: false })
  const [stats, setStats] = useState(null)

  const loadStats = useCallback(async () => {
    if (!token) return
    try {
      setStats(await getDealerDashboard(token))
    } catch (e) {
      // Blocks keep showing "–"; the screen itself still works.
    }
  }, [token])

  useFocusEffect(
    useCallback(() => {
      loadStats()
    }, [loadStats]),
  )

  // status pre-selects the Coupon tab's filter.
  const openCoupons = status => () => navigation.navigate('DealerCoupons', { status, at: Date.now() })
  const openRedeem = () => navigation.navigate('DealerRedeem')

  const s = stats || {}
  const blocks = [
    {
      icon: '🎟️',
      text: T.dealerStats.totalCoupons,
      value: stats ? formatNumber(s.total_coupons) : '–',
      sub: stats ? T.valueSub(formatMoney(s.total_value)) : '',
      onPress: openCoupons(''),
    },
    {
      icon: '✅',
      text: T.dealerStats.scanned,
      value: stats ? formatNumber(s.scanned) : '–',
      sub: stats ? T.todayEarnedSub(formatNumber(s.today_scans)) : '',
      onPress: openCoupons('scanned'),
    },
    {
      icon: '⏳',
      text: T.dealerStats.notScanned,
      value: stats ? formatNumber(s.not_scanned) : '–',
      sub: stats ? T.valueSub(formatMoney(s.not_scanned_value)) : '',
      onPress: openCoupons('not_scanned'),
    },
    {
      icon: '🧾',
      text: T.dealerStats.redeemedAmount,
      value: stats ? formatMoney(s.redeemed_amount) : '–',
      sub: stats ? T.redeemersSub(formatNumber(s.redeemers)) : '',
      onPress: openRedeem,
      highlight: true,
    },
  ]

  return (
    <UserDashboard
      navigation={navigation}
      icon="🏢"
      title={T.dashboardTitle(USER_TYPES.DEALER)}
      onRefresh={loadStats}
    >
      <StatBlocks title={T.dealerStatsTitle} blocks={blocks} />
    </UserDashboard>
  )
}

export default DealerDashboard
