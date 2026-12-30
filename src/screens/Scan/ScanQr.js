import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCodeScanner,
} from 'react-native-vision-camera'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import ScreenWrapper from '../../components/ScreenWrapper'
import Button from '../../components/Button'
import { formatDate } from '../../components/UserDashboard'
import useSession from '../../helpers/useSession'
import { canScan, scanCoupon } from '../../helpers/api'
import { T, dealerLabel } from '../../locales/strings'
import { formatMoney } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'
const FRAME = responsiveWidth(68)

/** Opens the Scan list: goes back to it if it's already in the stack, else replaces this screen. */
export const openScanList = navigation => {
  const params = { refreshAt: Date.now() }
  const inStack = navigation.getState().routes.some(r => r.name === 'Scan')
  if (inStack) navigation.navigate('Scan', params)
  else navigation.replace('Scan', params)
}

/**
 * Camera QR scanner for carpenters / architects. The coupon QR code holds the
 * coupon code; the server marks it USED and records the scan (gp_scan).
 */
const ScanQr = ({ navigation }) => {
  const { ready, token, user, handleError } = useSession(navigation, { refreshOnMount: false })
  const { hasPermission, requestPermission } = useCameraPermission()
  const [asked, setAsked] = useState(hasPermission)
  const device = useCameraDevice('back')
  const isFocused = useIsFocused()
  const [phase, setPhase] = useState('scanning') // scanning | checking | result
  const [result, setResult] = useState(null) // { kind: 'success'|'already'|'error', message, scan }
  const [torch, setTorch] = useState(false)
  const busy = useRef(false) // blocks repeat callbacks for the same QR code

  useEffect(() => {
    if (hasPermission) return
    requestPermission().finally(() => setAsked(true))
  }, [hasPermission, requestPermission])

  const submit = useCallback(
    async code => {
      setPhase('checking')
      try {
        const res = await scanCoupon(token, code)
        setResult({ kind: 'success', message: res.message, scan: res.scan })
      } catch (e) {
        if (e.sessionExpired) {
          handleError(e)
          return
        }
        const already = e.code === 'ALREADY_SCANNED'
        setResult({
          kind: already ? 'already' : 'error',
          message: e.message,
          scan: already && e.data ? e.data.scan : null,
        })
      }
      setPhase('result')
    },
    [token, handleError],
  )

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: codes => {
      const value = codes.length ? codes[0].value : null
      if (!value || busy.current) return
      busy.current = true
      try {
        Vibration.vibrate(60) // feedback only - never let it block the scan
      } catch (e) {}
      submit(value)
    },
  })

  const scanAgain = () => {
    setResult(null)
    setPhase('scanning')
    busy.current = false
  }

  const allowed = ready && canScan(user)
  const cameraActive = allowed && hasPermission && !!device && isFocused && phase === 'scanning'

  const renderBody = () => {
    if (!ready) return <ActivityIndicator color="#FFFFFF" size="large" style={styles.loader} />

    if (!allowed) {
      return <Message text={T.scanFailed} sub={T.onlyScanners} />
    }

    if (phase === 'result' && result) {
      return <Result result={result} onScanAgain={scanAgain} onViewScans={() => openScanList(navigation)} />
    }

    if (!hasPermission) {
      return asked ? (
        <Message
          text={T.cameraPermissionTitle}
          sub={T.cameraScanPermission}
          action={{ title: T.openSettings, onPress: () => Linking.openSettings() }}
        />
      ) : (
        <ActivityIndicator color="#FFFFFF" size="large" style={styles.loader} />
      )
    }

    if (!device) return <Message text={T.scanFailed} sub={T.noCamera} />

    return (
      <View style={styles.cameraWrap}>
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={cameraActive}
          codeScanner={codeScanner}
          torch={torch ? 'on' : 'off'}
        />
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.frame}>
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
          </View>
          <Text style={styles.hint}>{T.pointCamera}</Text>
        </View>
        {phase === 'checking' ? (
          <View style={styles.checking}>
            <ActivityIndicator color="#FFFFFF" size="large" />
            <Text style={styles.checkingText}>{T.checkingCoupon}</Text>
          </View>
        ) : null}
      </View>
    )
  }

  const showTorch = allowed && hasPermission && device && device.hasTorch && phase === 'scanning'

  return (
    <ScreenWrapper topColor="#000000" bottomColor="#000000" backgroundColor="#000000">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.iconBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={T.back}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{T.scanQrTitle}</Text>
          {showTorch ? (
            <TouchableOpacity
              onPress={() => setTorch(t => !t)}
              style={[styles.iconBtn, torch && styles.iconBtnOn]}
              accessibilityLabel={T.torch}
            >
              <Text style={styles.torchText}>🔦</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {renderBody()}
      </View>
    </ScreenWrapper>
  )
}

export default ScanQr

const Message = ({ text, sub, action }) => (
  <View style={styles.messageWrap}>
    <View style={styles.messageCard}>
      <Text style={styles.messageIcon}>📷</Text>
      <Text style={styles.messageTitle}>{text}</Text>
      <Text style={styles.messageSub}>{sub}</Text>
      {action ? <Button title={action.title} onPress={action.onPress} style={styles.messageBtn} /> : null}
    </View>
  </View>
)

const RESULT_LOOK = {
  success: { icon: '✅', color: '#1E7B34', bg: '#E6F4EA', title: T.scanSuccess },
  already: { icon: 'ℹ️', color: '#8A6100', bg: '#FFF3CD', title: T.alreadyScanned },
  error: { icon: '⚠️', color: '#B3261E', bg: '#FDE7E5', title: T.scanFailed },
}

const Result = ({ result, onScanAgain, onViewScans }) => {
  const look = RESULT_LOOK[result.kind]
  const scan = result.scan
  return (
    <ScrollView style={styles.resultScroll} contentContainerStyle={styles.resultContent}>
      <View style={styles.resultCard}>
        <View style={[styles.resultIcon, { backgroundColor: look.bg }]}>
          <Text style={styles.resultIconText}>{look.icon}</Text>
        </View>
        <Text style={[styles.resultTitle, { color: look.color }]}>{look.title}</Text>
        <Text style={styles.resultMessage}>{result.message}</Text>

        {scan ? (
          <>
            {result.kind === 'success' ? (
              <View style={styles.earned}>
                <Text style={styles.earnedLabel}>{T.youEarned}</Text>
                <Text style={styles.earnedAmount}>{formatMoney(scan.amount)}</Text>
              </View>
            ) : null}
            <View style={styles.details}>
              <Detail label={T.couponCode} value={scan.code} strong />
              <Detail label={T.couponType} value={scan.type} />
              <Detail label={T.amount} value={formatMoney(scan.amount)} />
              <Detail label={T.dealer} value={dealerLabel(scan.dealer)} />
              {scan.dealer && scan.dealer.city ? <Detail label={T.city} value={scan.dealer.city} /> : null}
              <Detail label={T.scannedOn} value={formatDate(scan.scanned_at, true)} last />
            </View>
          </>
        ) : null}

        <Button title={T.scanAnother} onPress={onScanAgain} style={styles.resultBtn} />
        <Button title={T.viewMyScans} onPress={onViewScans} variant="outline" style={styles.resultBtn} />
      </View>
    </ScrollView>
  )
}

const Detail = ({ label, value, strong, last }) => (
  <View style={[styles.detailRow, last && styles.detailRowLast]}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={[styles.detailValue, strong && styles.detailStrong]} selectable={strong}>
      {value}
    </Text>
  </View>
)

const CORNER = 28
const CORNER_W = 4

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(4),
    paddingVertical: responsiveHeight(1.5),
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnOn: {
    backgroundColor: PRIMARY,
  },
  backText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(3.6),
    lineHeight: responsiveFontSize(4),
    fontWeight: '600',
    marginTop: -3,
  },
  torchText: {
    fontSize: responsiveFontSize(2.2),
  },
  headerTitle: {
    flex: 1,
    marginLeft: responsiveWidth(3.5),
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.3),
    fontWeight: '800',
  },
  loader: {
    marginTop: responsiveHeight(20),
  },
  cameraWrap: {
    flex: 1,
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: FRAME,
    height: FRAME,
  },
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: '#FFFFFF',
  },
  tl: { top: 0, left: 0, borderTopWidth: CORNER_W, borderLeftWidth: CORNER_W, borderTopLeftRadius: 12 },
  tr: { top: 0, right: 0, borderTopWidth: CORNER_W, borderRightWidth: CORNER_W, borderTopRightRadius: 12 },
  bl: { bottom: 0, left: 0, borderBottomWidth: CORNER_W, borderLeftWidth: CORNER_W, borderBottomLeftRadius: 12 },
  br: { bottom: 0, right: 0, borderBottomWidth: CORNER_W, borderRightWidth: CORNER_W, borderBottomRightRadius: 12 },
  hint: {
    marginTop: responsiveHeight(3),
    paddingHorizontal: responsiveWidth(8),
    color: '#FFFFFF',
    fontSize: responsiveFontSize(1.8),
    fontWeight: '600',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 4,
  },
  checking: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkingText: {
    marginTop: responsiveHeight(1.5),
    color: '#FFFFFF',
    fontSize: responsiveFontSize(1.9),
    fontWeight: '700',
  },
  messageWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: responsiveWidth(6),
  },
  messageCard: {
    backgroundColor: BODY_BG,
    borderRadius: 20,
    padding: responsiveWidth(6),
    alignItems: 'center',
  },
  messageIcon: {
    fontSize: responsiveFontSize(5),
    marginBottom: responsiveHeight(1),
  },
  messageTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.2),
    fontWeight: '800',
    textAlign: 'center',
  },
  messageSub: {
    marginTop: responsiveHeight(1),
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
  },
  messageBtn: {
    marginTop: responsiveHeight(2.5),
  },
  resultScroll: {
    flex: 1,
    backgroundColor: BODY_BG,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  resultContent: {
    padding: responsiveWidth(5),
  },
  resultCard: {
    alignItems: 'center',
  },
  resultIcon: {
    width: responsiveWidth(22),
    height: responsiveWidth(22),
    borderRadius: responsiveWidth(11),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: responsiveHeight(1),
  },
  resultIconText: {
    fontSize: responsiveFontSize(5),
  },
  resultTitle: {
    marginTop: responsiveHeight(1.5),
    fontSize: responsiveFontSize(2.5),
    fontWeight: '800',
    textAlign: 'center',
  },
  resultMessage: {
    marginTop: responsiveHeight(0.8),
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.8),
    textAlign: 'center',
  },
  earned: {
    marginTop: responsiveHeight(2),
    alignItems: 'center',
  },
  earnedLabel: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.7),
    fontWeight: '600',
  },
  earnedAmount: {
    color: PRIMARY,
    fontSize: responsiveFontSize(4.5),
    fontWeight: '900',
  },
  details: {
    alignSelf: 'stretch',
    marginTop: responsiveHeight(2),
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: responsiveWidth(4),
    paddingVertical: responsiveHeight(0.5),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: responsiveHeight(1.1),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E7DA',
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.65),
  },
  detailValue: {
    flexShrink: 1,
    marginLeft: 10,
    textAlign: 'right',
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.7),
    fontWeight: '600',
  },
  detailStrong: {
    fontWeight: '800',
  },
  resultBtn: {
    marginTop: responsiveHeight(2),
  },
})
