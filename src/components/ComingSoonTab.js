import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import React from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import ScreenWrapper from './ScreenWrapper'
import Footer, { FOOTER_BG } from './Footer'
import useSession from '../helpers/useSession'
import { T } from '../locales/strings'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'

/**
 * Temporary layout for footer tabs that aren't built yet (Scan, Wallet, admin Coupons / Requests).
 * Props: navigation, active (footer tab key), title, icon, message
 *        useSessionHook - useSession (default) or useAdminSession
 *        FooterComponent - Footer (default) or AdminFooter
 */
const ComingSoonTab = ({
  navigation,
  active,
  title,
  icon,
  message,
  useSessionHook = useSession,
  FooterComponent = Footer,
}) => {
  const { ready, user } = useSessionHook(navigation, { refreshOnMount: false })

  return (
    <ScreenWrapper
      topColor={PRIMARY}
      bottomColor={ready ? FOOTER_BG : PRIMARY}
      backgroundColor={PRIMARY}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{title}</Text>
        </View>

        <View style={styles.body}>
          {ready ? (
            <View style={styles.center}>
              <View style={styles.iconCircle}>
                <Text style={styles.icon}>{icon}</Text>
              </View>
              <Text style={styles.title}>{T.comingSoonTitle}</Text>
              <Text style={styles.message}>{message}</Text>
            </View>
          ) : (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          )}
        </View>

        {ready ? <FooterComponent navigation={navigation} active={active} user={user} /> : null}
      </View>
    </ScreenWrapper>
  )
}

export default ComingSoonTab

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
  },
  header: {
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2.5),
    paddingBottom: responsiveHeight(3),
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
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(10),
  },
  loader: {
    alignSelf: 'center',
  },
  iconCircle: {
    width: responsiveWidth(24),
    height: responsiveWidth(24),
    borderRadius: responsiveWidth(12),
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: responsiveHeight(2),
  },
  icon: {
    fontSize: responsiveFontSize(5),
  },
  title: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.6),
    fontWeight: '800',
    marginBottom: responsiveHeight(1),
  },
  message: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.85),
    textAlign: 'center',
  },
})
