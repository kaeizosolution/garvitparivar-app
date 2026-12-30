import {
  Alert,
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
import { isTypeMismatch, sendOtp, verifyOtp } from '../helpers/api'
import { T } from '../locales/strings'

const PRIMARY = '#A87936'
const RESEND_SECONDS = 30 // matches otp_resend_seconds in backend config/user.php

/**
 * Full-screen mobile + OTP login popup.
 *
 * Props:
 *  visible   - show/hide
 *  profile   - { key: 'CARPENTER'|'ARCHITECT'|'DEALER' (gp_users.user_type), icon, hindi, english }
 *  onClose   - called when the user closes the popup
 *  onSuccess - called with (token, user, isNew) after the OTP is verified
 *  onSwitchType - called with the registered user type when the mobile number
 *                 is already registered as another type and the user chooses
 *                 to log in as that type instead
 */
const OtpLoginModal = ({ visible, profile, onClose, onSuccess, onSwitchType }) => {
  const [step, setStep] = useState('mobile') // 'mobile' | 'otp'
  const [mobile, setMobile] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendIn, setResendIn] = useState(0)
  const otpRef = useRef(null)

  // Fresh form every time the popup opens.
  useEffect(() => {
    if (visible) {
      setStep('mobile')
      setMobile('')
      setOtp('')
      setError('')
      setInfo('')
      setLoading(false)
      setResendIn(0)
    }
  }, [visible])

  // Switched to another login type (see showTypeMismatch): back to the mobile
  // step, keeping the number already typed.
  const profileKey = profile ? profile.key : null
  useEffect(() => {
    setStep('mobile')
    setOtp('')
    setError('')
    setInfo('')
    setResendIn(0)
  }, [profileKey])

  // One mobile number = one user type. Explain and offer the right login.
  const showTypeMismatch = e => {
    const { registered_type: type } = e.data || {}
    const buttons = [{ text: T.cancel, style: 'cancel' }]
    if (type && onSwitchType) {
      buttons.push({ text: T.loginAs(type), onPress: () => onSwitchType(type) })
    }
    Alert.alert(T.alreadyRegistered, e.message, buttons)
  }

  // Resend countdown.
  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  const onSendOtp = async () => {
    if (!/^[6-9][0-9]{9}$/.test(mobile)) {
      setError(T.invalidMobile)
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await sendOtp(profile.key, mobile)
      setInfo(res.message)
      setOtp('')
      setStep('otp')
      setResendIn(RESEND_SECONDS)
      setTimeout(() => otpRef.current && otpRef.current.focus(), 300)
    } catch (e) {
      if (isTypeMismatch(e)) {
        showTypeMismatch(e)
      } else {
        setError(e.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const onVerifyOtp = async () => {
    if (otp.length < 4) {
      setError(T.pleaseEnterOtp)
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await verifyOtp(profile.key, mobile, otp)
      onSuccess(res.token, res.user, String(res.is_new) === '1')
    } catch (e) {
      if (isTypeMismatch(e)) {
        showTypeMismatch(e)
      } else {
        setError(e.message)
      }
      setLoading(false)
    }
  }

  const changeNumber = () => {
    setStep('mobile')
    setOtp('')
    setError('')
    setInfo('')
  }

  if (!profile) return null

  const maskedMobile = `+91 ${mobile.slice(0, 2)}XXXXXX${mobile.slice(-2)}`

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
            <Text style={styles.iconText}>{profile.icon}</Text>
          </View>
          <Text style={styles.title}>{T.loginTitle(profile.hindi, profile.english)}</Text>
        </View>

        <ScrollView
          style={styles.sheet}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
        >
          {step === 'mobile' ? (
            <>
              <Text style={styles.sheetTitle}>{T.enterMobileTitle}</Text>
              <Text style={[styles.sheetHint, styles.gap]}>{T.enterMobileHint}</Text>

              <TextBox
                label={T.mobileNumber}
                prefix="+91"
                placeholder={T.mobilePlaceholder}
                keyboardType="number-pad"
                maxLength={10}
                value={mobile}
                onChangeText={t => {
                  setMobile(t.replace(/\D/g, ''))
                  setError('')
                }}
                error={error}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={onSendOtp}
              />

              <Button title={T.sendOtp} onPress={onSendOtp} loading={loading} />
            </>
          ) : (
            <>
              <Text style={styles.sheetTitle}>{T.verifyOtpTitle}</Text>
              <View style={styles.sentRow}>
                <Text style={styles.sheetHint}>{T.otpSentTo(maskedMobile)}  </Text>
                <TouchableOpacity onPress={changeNumber} disabled={loading}>
                  <Text style={styles.link}>{T.change}</Text>
                </TouchableOpacity>
              </View>

              {info ? <Text style={styles.info}>{info}</Text> : null}
              <View style={styles.gap} />

              <TextBox
                ref={otpRef}
                label={T.enterOtp}
                placeholder="• • • •"
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={t => {
                  setOtp(t.replace(/\D/g, ''))
                  setError('')
                }}
                error={error}
                inputStyle={styles.otpInput}
                returnKeyType="done"
                onSubmitEditing={onVerifyOtp}
              />

              <Button title={T.verifyLogin} onPress={onVerifyOtp} loading={loading} />

              <View style={styles.resendRow}>
                {resendIn > 0 ? (
                  <Text style={styles.sheetHint}>{T.resendIn(resendIn)}</Text>
                ) : (
                  <TouchableOpacity onPress={onSendOtp} disabled={loading}>
                    <Text style={styles.link}>{T.resendOtp}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  )
}

export default OtpLoginModal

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
  sentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  info: {
    marginTop: responsiveHeight(1.5),
    padding: responsiveWidth(3),
    borderRadius: 10,
    backgroundColor: '#F1E3CF',
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.7),
  },
  link: {
    color: PRIMARY,
    fontSize: responsiveFontSize(1.8),
    fontWeight: '700',
  },
  otpInput: {
    fontSize: responsiveFontSize(2.6),
    letterSpacing: 8,
    fontWeight: '700',
  },
  resendRow: {
    alignItems: 'center',
    marginTop: responsiveHeight(2.5),
  },
})
