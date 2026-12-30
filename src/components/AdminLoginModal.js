import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import TextBox from './TextBox'
import Button from './Button'
import { adminLogin } from '../helpers/api'
import { T } from '../locales/strings'

const PRIMARY = '#A87936'

const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const isMobile = v => /^(\+?91)?0?[0-9]{10}$/.test(v.replace(/[\s-]/g, ''))

/**
 * Full-screen admin login popup (same look as the OTP login popup).
 * Admin logs in with gp_admin email OR mobile number + password.
 *
 * Props:
 *  visible   - show/hide
 *  onClose   - called when the user closes the popup
 *  onSuccess - called with (token, admin) after a successful login
 */
const AdminLoginModal = ({ visible, onClose, onSuccess }) => {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const passwordRef = useRef(null)

  // Fresh form every time the popup opens.
  useEffect(() => {
    if (visible) {
      setLogin('')
      setPassword('')
      setShowPassword(false)
      setErrors({})
      setLoading(false)
    }
  }, [visible])

  const onSubmit = async () => {
    const id = login.trim()
    const next = {}
    if (!isEmail(id) && !isMobile(id)) next.login = T.enterEmailOrMobile
    if (!password) next.password = T.enterPassword
    setErrors(next)
    if (Object.keys(next).length) return

    setLoading(true)
    try {
      const res = await adminLogin(id, password)
      onSuccess(res.token, res.admin)
    } catch (e) {
      setErrors({ password: e.message })
      setLoading(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={() => !loading && onClose()}
      statusBarTranslucent={false}
    >
      <StatusBar backgroundColor={PRIMARY} barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.ring, styles.ringTopRight]} />

        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={onClose}
            disabled={loading}
            style={styles.closeBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>🛡️</Text>
          </View>
          <Text style={styles.title}>{T.adminLoginTitle}</Text>
        </View>

        <ScrollView
          style={styles.sheet}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sheetTitle}>{T.adminLoginHeading}</Text>
          <Text style={[styles.sheetHint, styles.gap]}>{T.adminLoginHint}</Text>

          <TextBox
            label={T.emailOrMobile}
            placeholder={T.emailOrMobilePlaceholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            maxLength={100}
            value={login}
            onChangeText={t => {
              setLogin(t)
              setErrors(e => ({ ...e, login: '' }))
            }}
            error={errors.login}
            autoFocus
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current && passwordRef.current.focus()}
            blurOnSubmit={false}
          />

          <TextBox
            ref={passwordRef}
            label={T.password}
            placeholder={T.passwordPlaceholder}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="password"
            textContentType="password"
            maxLength={100}
            value={password}
            onChangeText={t => {
              setPassword(t)
              setErrors(e => ({ ...e, password: '' }))
            }}
            error={errors.password}
            returnKeyType="done"
            onSubmitEditing={onSubmit}
            right={
              <TouchableOpacity
                onPress={() => setShowPassword(s => !s)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.link}>{showPassword ? T.hidePassword : T.showPassword}</Text>
              </TouchableOpacity>
            }
          />

          <Button title={T.login} onPress={onSubmit} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  )
}

export default AdminLoginModal

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
    overflow: 'hidden',
  },
  ring: {
    position: 'absolute',
    width: responsiveWidth(80),
    height: responsiveWidth(80),
    borderRadius: responsiveWidth(40),
    borderWidth: responsiveWidth(9),
    borderColor: 'rgba(255,255,255,0.07)',
  },
  ringTopRight: {
    top: -responsiveWidth(30),
    right: -responsiveWidth(30),
  },
  topBar: {
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2),
    alignItems: 'flex-start',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.2),
    fontWeight: '700',
  },
  header: {
    alignItems: 'center',
    paddingVertical: responsiveHeight(3),
  },
  iconCircle: {
    width: responsiveWidth(18),
    height: responsiveWidth(18),
    borderRadius: responsiveWidth(9),
    backgroundColor: '#FFFBF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: responsiveHeight(1.5),
  },
  iconText: {
    fontSize: responsiveFontSize(4),
  },
  title: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.5),
    fontWeight: '800',
    textAlign: 'center',
    paddingHorizontal: responsiveWidth(5),
  },
  sheet: {
    flex: 1,
    backgroundColor: '#FFFBF5',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  sheetContent: {
    paddingHorizontal: responsiveWidth(6),
    paddingTop: responsiveHeight(4),
    paddingBottom: responsiveHeight(4),
  },
  sheetTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
    marginBottom: responsiveHeight(0.8),
  },
  sheetHint: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.75),
  },
  gap: {
    marginBottom: responsiveHeight(3),
  },
  link: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.6),
    fontWeight: '700',
  },
})
