import { Animated, Easing, Image, StatusBar, StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useRef } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import { LOGO } from '../../assets/Icon'
import {
  ADMIN_DASHBOARD_ROUTE,
  dashboardRouteFor,
  getAdminSession,
  getSession,
} from '../../helpers/api'
import { T } from '../../locales/strings'

const PRIMARY = '#A87936'
const LOGO_RATIO = 154 / 316 // height / width of garvit-logo.png

const Splash = ({ navigation }) => {
  const cardOpacity = useRef(new Animated.Value(0)).current
  const cardScale = useRef(new Animated.Value(0.85)).current
  const footerOpacity = useRef(new Animated.Value(0)).current
  const dots = [
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
  ]

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(cardOpacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.spring(cardScale, {
          toValue: 1,
          friction: 5,
          tension: 60,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(footerOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start()

    const dotLoop = Animated.loop(
      Animated.stagger(
        200,
        dots.map(dot =>
          Animated.sequence([
            Animated.timing(dot, {
              toValue: 1,
              duration: 400,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(dot, {
              toValue: 0.3,
              duration: 400,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
        ),
      ),
    )
    dotLoop.start()

    // After 5 seconds: logged-in users go to their dashboard, others to Login.
    // replace() so the back button can't return to the splash.
    const sessionPromise = Promise.all([getSession(), getAdminSession()])
    const timer = setTimeout(async () => {
      const [session, adminSession] = await sessionPromise
      // Sessions saved before the gp_users change have no user_type -> Login.
      const route = adminSession
        ? ADMIN_DASHBOARD_ROUTE
        : session && dashboardRouteFor(session.user)
      navigation.replace(route || 'Login')
    }, 5000)

    return () => {
      clearTimeout(timer)
      dotLoop.stop()
    }
    // Animated values come from useRef and never change, so they aren't dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation])

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={PRIMARY} barStyle="light-content" />

      {/* Decorative background rings */}
      <View style={[styles.ring, styles.ringTopRight]} />
      <View style={[styles.ring, styles.ringBottomLeft]} />
      <View style={[styles.ringSmall, styles.ringSmallTopLeft]} />

      <Animated.View
        style={[
          styles.card,
          { opacity: cardOpacity, transform: [{ scale: cardScale }] },
        ]}
      >
        <Image source={LOGO} style={styles.logo} resizeMode="contain" />
      </Animated.View>

      <Animated.View style={[styles.footer, { opacity: footerOpacity }]}>
        <View style={styles.dotsRow}>
          {dots.map((dot, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                { opacity: dot, transform: [{ scale: dot }] },
              ]}
            />
          ))}
        </View>
        <Text style={styles.footerText}>{T.appName}</Text>
      </Animated.View>
    </View>
  )
}

export default Splash

const CARD_WIDTH = responsiveWidth(78)
const LOGO_WIDTH = CARD_WIDTH - responsiveWidth(12)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ring: {
    position: 'absolute',
    width: responsiveWidth(90),
    height: responsiveWidth(90),
    borderRadius: responsiveWidth(45),
    borderWidth: responsiveWidth(10),
    borderColor: 'rgba(255,255,255,0.07)',
  },
  ringTopRight: {
    top: -responsiveWidth(35),
    right: -responsiveWidth(35),
  },
  ringBottomLeft: {
    bottom: -responsiveWidth(40),
    left: -responsiveWidth(40),
  },
  ringSmall: {
    position: 'absolute',
    width: responsiveWidth(28),
    height: responsiveWidth(28),
    borderRadius: responsiveWidth(14),
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  ringSmallTopLeft: {
    top: responsiveHeight(14),
    left: -responsiveWidth(8),
  },
  card: {
    width: CARD_WIDTH,
    paddingVertical: responsiveHeight(4),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    elevation: 12,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  logo: {
    width: LOGO_WIDTH,
    height: LOGO_WIDTH * LOGO_RATIO,
  },
  footer: {
    position: 'absolute',
    bottom: responsiveHeight(6),
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    marginBottom: responsiveHeight(1.5),
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginHorizontal: 5,
    backgroundColor: '#FFFFFF',
  },
  footerText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: responsiveFontSize(1.7),
    letterSpacing: 2,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
})
