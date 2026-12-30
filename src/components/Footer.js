import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import React from 'react'
import { responsiveFontSize, responsiveHeight } from 'react-native-responsive-dimensions'
import { ADMIN_DASHBOARD_ROUTE, USER_TYPES, dashboardRouteFor } from '../helpers/api'
import { T, bi } from '../locales/strings'

const PRIMARY = '#A87936'

export const FOOTER_BG = '#FFFFFF'

// Carpenter / Architect
const USER_TABS = [
  { key: 'dashboard', icon: '🏠' },
  { key: 'scan', icon: '📷', route: 'Scan' },
  { key: 'wallet', icon: '👛', route: 'Wallet' },
  { key: 'profile', icon: '👤', route: 'Profile' },
]

// Dealer: their coupons and who redeemed them.
const DEALER_TABS = [
  { key: 'dashboard', icon: '🏠' },
  { key: 'coupon', icon: '🎟️', route: 'DealerCoupons' },
  { key: 'redeem', icon: '🧾', route: 'DealerRedeem' },
  { key: 'profile', icon: '👤', route: 'Profile' },
]

const ADMIN_TABS = [
  { key: 'dashboard', icon: '🏠' },
  { key: 'coupons', icon: '🎟️', route: 'AdminCoupons' },
  { key: 'requests', icon: '📋', route: 'AdminRequests' },
  { key: 'profile', icon: '👤', route: 'AdminProfile' },
]

/**
 * Bottom tab bar for logged-in Carpenter / Architect / Dealer screens.
 * Each label shows Hindi above English.
 *
 * Props:
 *  navigation - from the screen
 *  active     - 'dashboard' | 'scan' | 'wallet' | 'profile'
 *                (dealer: 'dashboard' | 'coupon' | 'redeem' | 'profile')
 *  user       - logged-in user (its user_type picks the tabs and the dashboard)
 */
const Footer = ({ navigation, active, user }) => (
  <TabBar
    tabs={user && user.user_type === USER_TYPES.DEALER ? DEALER_TABS : USER_TABS}
    navigation={navigation}
    active={active}
    dashboardRoute={dashboardRouteFor(user)}
  />
)

/** Admin tab bar. active: 'dashboard' | 'coupons' | 'requests' | 'profile' */
export const AdminFooter = ({ navigation, active }) => (
  <TabBar
    tabs={ADMIN_TABS}
    navigation={navigation}
    active={active}
    dashboardRoute={ADMIN_DASHBOARD_ROUTE}
  />
)

/**
 * The stack is kept as [Dashboard] or [Dashboard, current tab], so the
 * Android back button on any tab returns to the dashboard.
 */
const TabBar = ({ tabs, navigation, active, dashboardRoute }) => {
  const onPress = tab => {
    if (tab.key === active) return

    if (tab.key === 'dashboard') {
      if (dashboardRoute) navigation.navigate(dashboardRoute)
      return
    }
    if (active === 'dashboard') {
      navigation.navigate(tab.route)
    } else {
      navigation.replace(tab.route)
    }
  }

  return (
    <View style={styles.bar}>
      {tabs.map(tab => {
        const isActive = tab.key === active
        const text = T.tabs[tab.key]
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tab}
            activeOpacity={0.7}
            onPress={() => onPress(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={bi(text.hi, text.en)}
          >
            <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
              <Text style={[styles.icon, !isActive && styles.iconInactive]}>{tab.icon}</Text>
            </View>
            <Text style={[styles.labelHi, isActive && styles.labelActive]} numberOfLines={1}>
              {text.hi}
            </Text>
            <Text style={[styles.labelEn, isActive && styles.labelActive]} numberOfLines={1}>
              {text.en}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

export default Footer

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: FOOTER_BG,
    borderTopWidth: 1,
    borderTopColor: '#EFE6D8',
    paddingTop: responsiveHeight(0.8),
    paddingBottom: responsiveHeight(0.6),
    elevation: 12,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    paddingHorizontal: 16,
    paddingVertical: 3,
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: '#F1E3CF',
  },
  icon: {
    fontSize: responsiveFontSize(2.3),
  },
  iconInactive: {
    opacity: 0.55,
  },
  labelHi: {
    marginTop: 2,
    fontSize: responsiveFontSize(1.45),
    color: '#8C7B68',
    fontWeight: '600',
  },
  labelEn: {
    fontSize: responsiveFontSize(1.3),
    color: '#8C7B68',
    fontWeight: '600',
  },
  labelActive: {
    color: PRIMARY,
    fontWeight: '800',
  },
})
