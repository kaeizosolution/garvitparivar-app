import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import React, { useEffect, useMemo, useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import Toast from 'react-native-simple-toast'
import ScreenWrapper from '../../components/ScreenWrapper'
import SelectBox from '../../components/SelectBox'
import TextBox from '../../components/TextBox'
import Button from '../../components/Button'
import { useAdminSession } from '../../helpers/useSession'
import { COUPON_TYPES, generateCoupons, getAdminDealers } from '../../helpers/api'
import { T, dealerLabel } from '../../locales/strings'
import { formatMoney, formatNumber } from '../../helpers/format'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'
const MAX_PER_BATCH = 2000 // same limit as Coupon_model::MAX_PER_BATCH

const emptyRows = () => COUPON_TYPES.reduce((acc, type) => ({ ...acc, [type]: { qty: '', amount: '' } }), {})

const digitsOnly = v => v.replace(/[^0-9]/g, '')
// Up to 2 decimals, one dot.
const moneyOnly = v => {
  const clean = v.replace(/[^0-9.]/g, '')
  const [whole, ...rest] = clean.split('.')
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole
}

const yymmdd = () => {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${String(d.getFullYear()).slice(-2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

/** Generate coupons for a dealer: quantity + amount per board type (18MM / 12MM / 9MM / 6MM). */
const AdminGenerateCoupons = ({ navigation }) => {
  const { ready, token, handleError } = useAdminSession(navigation, { refreshOnMount: false })
  const [dealers, setDealers] = useState([])
  const [dealersLoading, setDealersLoading] = useState(true)
  const [dealerId, setDealerId] = useState(null)
  const [prefix, setPrefix] = useState('')
  const [rows, setRows] = useState(emptyRows)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!token) return
    getAdminDealers(token)
      .then(list => setDealers(list.filter(d => d.status === 1)))
      .catch(handleError)
      .finally(() => setDealersLoading(false))
  }, [token, handleError])

  const dealerOptions = useMemo(() => dealers.map(d => ({ value: d.id, label: dealerLabel(d) })), [dealers])

  const totals = useMemo(
    () =>
      COUPON_TYPES.reduce(
        (acc, type) => {
          const qty = Number(rows[type].qty) || 0
          const amount = Number(rows[type].amount) || 0
          return { count: acc.count + qty, value: acc.value + qty * amount }
        },
        { count: 0, value: 0 },
      ),
    [rows],
  )

  const setRow = (type, field, value) => {
    setRows(prev => ({ ...prev, [type]: { ...prev[type], [field]: value } }))
    if (errors[type]) setErrors(prev => ({ ...prev, [type]: null }))
  }

  const validate = () => {
    const e = {}
    if (!dealerId) e.dealer = T.dealerRequired
    if (!/^[A-Z0-9]{1,8}$/.test(prefix)) e.prefix = T.prefixRequired
    COUPON_TYPES.forEach(type => {
      const qty = Number(rows[type].qty) || 0
      const amount = Number(rows[type].amount) || 0
      if (qty > 0 && amount <= 0) e[type] = T.amountRequired(type)
    })
    setErrors(e)

    const first = Object.values(e).find(Boolean)
    if (first) return first
    if (totals.count < 1) return T.quantityRequired
    if (totals.count > MAX_PER_BATCH) return T.maxCoupons(formatNumber(MAX_PER_BATCH))
    return null
  }

  const submit = async () => {
    setSaving(true)
    try {
      const items = COUPON_TYPES.filter(type => Number(rows[type].qty) > 0).map(type => ({
        type,
        quantity: Number(rows[type].qty),
        amount: Number(rows[type].amount),
      }))
      const res = await generateCoupons(token, { dealerId, prefix, items })
      Toast.show(`${res.message}\n${T.generatedRange(res.first_code, res.last_code)}`, Toast.LONG)
      // Back to the list (kept in the stack), which reloads with the new coupons on top.
      navigation.navigate('AdminCoupons', { refreshAt: Date.now() })
    } catch (e) {
      handleError(e)
    } finally {
      setSaving(false)
    }
  }

  const onGenerate = () => {
    const error = validate()
    if (error) {
      Toast.show(error, Toast.SHORT)
      return
    }
    const dealer = dealers.find(d => d.id === dealerId)
    Alert.alert(T.generateCoupons, T.generateConfirm(formatNumber(totals.count), dealerLabel(dealer)), [
      { text: T.cancel, style: 'cancel' },
      { text: T.generate, onPress: submit },
    ])
  }

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={BODY_BG} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={T.back}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{T.generateCoupons}</Text>
        </View>

        <KeyboardAvoidingView
          style={styles.body}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {!ready ? (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          ) : (
            <>
              <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
                <SelectBox
                  label={T.dealer + ' *'}
                  placeholder={T.selectDealer}
                  options={dealerOptions}
                  value={dealerId}
                  onChange={v => {
                    setDealerId(v)
                    setErrors(prev => ({ ...prev, dealer: null }))
                  }}
                  loading={dealersLoading}
                  error={errors.dealer}
                />

                <TextBox
                  label={T.codePrefix + ' *'}
                  placeholder={T.codePrefixPlaceholder}
                  value={prefix}
                  onChangeText={v => {
                    setPrefix(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))
                    setErrors(prev => ({ ...prev, prefix: null }))
                  }}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={8}
                  error={errors.prefix}
                  style={styles.prefixBox}
                />
                <Text style={styles.preview}>
                  {T.codeFormat(`${prefix || 'MC'}${yymmdd()}00001`)}
                </Text>

                <View style={styles.table}>
                  <View style={[styles.tr, styles.thRow]}>
                    <Text style={[styles.th, styles.colType]}>{T.couponType}</Text>
                    <Text style={[styles.th, styles.colQty]}>{T.quantity}</Text>
                    <Text style={[styles.th, styles.colAmount]}>{T.amountEach}</Text>
                  </View>
                  {COUPON_TYPES.map((type, i) => (
                    <View key={type}>
                      <View style={[styles.tr, i === COUPON_TYPES.length - 1 && !errors[type] && styles.trLast]}>
                        <Text style={[styles.typeCell, styles.colType]}>{type}</Text>
                        <TextInput
                          style={[styles.cellInput, styles.colQty]}
                          value={rows[type].qty}
                          onChangeText={v => setRow(type, 'qty', digitsOnly(v).slice(0, 4))}
                          keyboardType="number-pad"
                          placeholder="0"
                          placeholderTextColor="#C9BBA8"
                          maxLength={4}
                        />
                        <TextInput
                          style={[styles.cellInput, styles.colAmount, errors[type] && styles.cellError]}
                          value={rows[type].amount}
                          onChangeText={v => setRow(type, 'amount', moneyOnly(v).slice(0, 9))}
                          keyboardType="decimal-pad"
                          placeholder="₹ 0"
                          placeholderTextColor="#C9BBA8"
                        />
                      </View>
                      {errors[type] ? <Text style={styles.rowError}>{errors[type]}</Text> : null}
                    </View>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.summary}>
                <View style={styles.summaryRow}>
                  <View>
                    <Text style={styles.summaryLabel}>{T.totalCoupons}</Text>
                    <Text style={styles.summaryCount}>{formatNumber(totals.count)}</Text>
                  </View>
                  <View style={styles.summaryRight}>
                    <Text style={styles.summaryLabel}>{T.totalValue}</Text>
                    <Text style={styles.summaryValue}>{formatMoney(totals.value)}</Text>
                  </View>
                </View>
                <Button
                  title={T.generateCoupons}
                  onPress={onGenerate}
                  loading={saving}
                  disabled={totals.count < 1}
                />
              </View>
            </>
          )}
        </KeyboardAvoidingView>
      </View>
    </ScreenWrapper>
  )
}

export default AdminGenerateCoupons

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(2),
    paddingBottom: responsiveHeight(2.5),
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(3.6),
    lineHeight: responsiveFontSize(4),
    fontWeight: '600',
    marginTop: -3,
  },
  headerTitle: {
    flex: 1,
    marginLeft: responsiveWidth(3.5),
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
  },
  body: {
    flex: 1,
    backgroundColor: BODY_BG,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  loader: {
    marginTop: responsiveHeight(8),
  },
  form: {
    padding: responsiveWidth(5),
    paddingBottom: responsiveHeight(3),
  },
  prefixBox: {
    marginBottom: responsiveHeight(0.6),
  },
  preview: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
    marginBottom: responsiveHeight(2.2),
  },
  table: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EFE6D8',
    overflow: 'hidden',
  },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(3),
    paddingVertical: responsiveHeight(1),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E7DA',
  },
  trLast: {
    borderBottomWidth: 0,
  },
  thRow: {
    backgroundColor: '#F1E3CF',
  },
  th: {
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.35),
    fontWeight: '800',
  },
  colType: {
    width: responsiveWidth(18),
  },
  colQty: {
    flex: 1,
    marginRight: responsiveWidth(2.5),
  },
  colAmount: {
    flex: 1.3,
  },
  typeCell: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
  },
  cellInput: {
    borderWidth: 1.5,
    borderColor: '#D9CBB6',
    borderRadius: 10,
    paddingHorizontal: responsiveWidth(3),
    paddingVertical: responsiveHeight(0.9),
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.95),
    backgroundColor: '#FFFFFF',
  },
  cellError: {
    borderColor: '#D93025',
  },
  rowError: {
    color: '#D93025',
    fontSize: responsiveFontSize(1.4),
    paddingHorizontal: responsiveWidth(3),
    paddingBottom: responsiveHeight(0.8),
  },
  summary: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: responsiveWidth(5),
    paddingTop: responsiveHeight(1.5),
    paddingBottom: responsiveHeight(2),
    borderTopWidth: 1,
    borderTopColor: '#EFE6D8',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: responsiveHeight(1.5),
  },
  summaryRight: {
    alignItems: 'flex-end',
  },
  summaryLabel: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
    fontWeight: '600',
  },
  summaryCount: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.8),
    fontWeight: '800',
  },
  summaryValue: {
    color: PRIMARY,
    fontSize: responsiveFontSize(2.8),
    fontWeight: '800',
  },
})
