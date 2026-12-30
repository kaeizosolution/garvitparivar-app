import {
  Image,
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
import { LOGO } from '../../assets/Icon'
import OtpLoginModal from '../../components/OtpLoginModal'
import AdminLoginModal from '../../components/AdminLoginModal'
import ScreenWrapper from '../../components/ScreenWrapper'
import { T } from '../../locales/strings'
import {
  ADMIN_DASHBOARD_ROUTE,
  DASHBOARD_ROUTES,
  USER_TYPES,
  dashboardRouteFor,
  saveAdminSession,
  saveSession,
} from '../../helpers/api'

const PRIMARY = '#A87936'
const LOGO_RATIO = 154 / 316 // height / width of garvit-logo.png

const PROFILES = [
  { key: USER_TYPES.CARPENTER, icon: '🔨', hindi: 'कारपेंटर लॉगिन', english: 'Carpenter' },
  { key: USER_TYPES.ARCHITECT, icon: '📐', hindi: 'आर्किटेक्ट लॉगिन', english: 'Architect' },
  { key: USER_TYPES.DEALER, icon: '🏢', hindi: 'डीलर/फैक्ट्री लॉगिन', english: 'Dealer' },
  { key: 'ADMIN', icon: '🛡️', hindi: 'एडमिन लॉगिन', english: 'Admin' },
]

const Login = ({ navigation }) => {
  const [otpProfile, setOtpProfile] = useState(null)
  const [adminVisible, setAdminVisible] = useState(false)

  const onSelectProfile = profile => {
    if (DASHBOARD_ROUTES[profile.key]) {
      setOtpProfile(profile) // carpenter / architect / dealer -> mobile OTP popup
    } else {
      setAdminVisible(true) // admin -> email/mobile + password popup
    }
  }

  const onAdminLoginSuccess = async (token, admin) => {
    await saveAdminSession(token, admin)
    setAdminVisible(false)
    Toast.show(T.loginSuccess, Toast.SHORT)
    navigation.reset({ index: 0, routes: [{ name: ADMIN_DASHBOARD_ROUTE }] })
  }

  const onLoginSuccess = async (token, user, isNew) => {
    await saveSession(token, user)
    setOtpProfile(null)
    Toast.show(isNew ? T.accountCreated : T.loginSuccess, Toast.SHORT)
    // Reset so the back button can't return to the login screen.
    const dashboard = dashboardRouteFor(user)
    if (isNew) {
      // Newly registered: fill in the profile first (dashboard sits underneath).
      navigation.reset({
        index: 1,
        routes: [{ name: dashboard }, { name: 'Profile', params: { firstLogin: true } }],
      })
    } else {
      navigation.reset({ index: 0, routes: [{ name: dashboard }] })
    }
  }

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={PRIMARY} backgroundColor={PRIMARY}>
    <View style={styles.container}>
      {/* Decorative background rings (same as Splash) */}
      <View style={[styles.ring, styles.ringTopRight]} />
      <View style={[styles.ring, styles.ringBottomLeft]} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoCard}>
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          </View>
          <Text style={styles.tagline}>
            यमुनानगर की शान, मजबूती की असली पहचान
          </Text>
        </View>

        <View style={styles.profiles}>
          <Text style={styles.selectText}>
            कृपया अपनी प्रोफाइल चुनें / Select Profile
          </Text>

          {PROFILES.map(profile => (
            <TouchableOpacity
              key={profile.key}
              style={styles.profileCard}
              activeOpacity={0.8}
              onPress={() => onSelectProfile(profile)}
            >
              <View style={styles.iconCircle}>
                <Text style={styles.iconText}>{profile.icon}</Text>
              </View>
              <Text style={styles.profileText} numberOfLines={1}>
                {profile.hindi} ({profile.english})
              </Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <OtpLoginModal
        visible={!!otpProfile}
        profile={otpProfile}
        onClose={() => setOtpProfile(null)}
        onSuccess={onLoginSuccess}
        onSwitchType={type =>
          setOtpProfile(PROFILES.find(p => p.key === type) || null)
        }
      />

      <AdminLoginModal
        visible={adminVisible}
        onClose={() => setAdminVisible(false)}
        onSuccess={onAdminLoginSuccess}
      />
    </View>
    </ScreenWrapper>
  )
}

export default Login

const LOGO_CARD_WIDTH = responsiveWidth(70)
const LOGO_WIDTH = LOGO_CARD_WIDTH - responsiveWidth(10)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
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
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: responsiveWidth(6),
    paddingTop: responsiveHeight(7),
    paddingBottom: responsiveHeight(4),
  },
  header: {
    alignItems: 'center',
  },
  logoCard: {
    width: LOGO_CARD_WIDTH,
    paddingVertical: responsiveHeight(2.5),
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    elevation: 10,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  logo: {
    width: LOGO_WIDTH,
    height: LOGO_WIDTH * LOGO_RATIO,
  },
  tagline: {
    marginTop: responsiveHeight(2),
    color: '#FFF4E0',
    fontSize: responsiveFontSize(1.9),
    fontStyle: 'italic',
    textAlign: 'center',
  },
  profiles: {
    marginTop: responsiveHeight(4),
  },
  selectText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: responsiveFontSize(1.9),
    textAlign: 'center',
    marginBottom: responsiveHeight(2),
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBF5',
    borderRadius: 14,
    paddingVertical: responsiveHeight(1.8),
    paddingHorizontal: responsiveWidth(4),
    marginBottom: responsiveHeight(1.8),
    elevation: 4,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  iconCircle: {
    width: responsiveWidth(11),
    height: responsiveWidth(11),
    borderRadius: responsiveWidth(5.5),
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: responsiveWidth(3.5),
  },
  iconText: {
    fontSize: responsiveFontSize(2.4),
  },
  profileText: {
    flex: 1,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.9),
    fontWeight: '700',
  },
  chevron: {
    color: '#5C4A33',
    fontSize: responsiveFontSize(3.5),
    marginLeft: responsiveWidth(2),
    lineHeight: responsiveFontSize(3.8),
  },
})
