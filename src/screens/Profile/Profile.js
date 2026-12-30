import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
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
import { launchCamera, launchImageLibrary } from 'react-native-image-picker'
import ScreenWrapper from '../../components/ScreenWrapper'
import Footer, { FOOTER_BG } from '../../components/Footer'
import Avatar from '../../components/Avatar'
import TextBox from '../../components/TextBox'
import SelectBox from '../../components/SelectBox'
import Button from '../../components/Button'
import useSession from '../../helpers/useSession'
import {
  dashboardRouteFor,
  getCountries,
  getStates,
  updateProfile,
  uploadPhoto,
} from '../../helpers/api'
import { T, typeLabel } from '../../locales/strings'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const PICKER_OPTIONS = {
  mediaType: 'photo',
  maxWidth: 800,
  maxHeight: 800,
  quality: 0.8,
  saveToPhotos: false,
}

// Only these photo types are allowed (same list as the backend config/user.php).
const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'gif']

const isAllowedPhoto = asset => {
  const mime = String(asset.type || '').toLowerCase()
  const name = String(asset.fileName || asset.uri || '').toLowerCase().split('?')[0]
  const ext = name.includes('.') ? name.split('.').pop() : ''
  if (mime && !ALLOWED_MIME.includes(mime)) return false
  if (ext && !ALLOWED_EXT.includes(ext)) return false
  return !!(mime || ext)
}

/** Android asks for camera permission at runtime; iOS uses Info.plist. */
const ensureCameraPermission = async () => {
  if (Platform.OS !== 'android') return true
  try {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
      title: T.cameraPermissionTitle,
      message: T.cameraPermissionMsg,
      buttonPositive: T.allow,
      buttonNegative: T.cancel,
    })
    return result === PermissionsAndroid.RESULTS.GRANTED
  } catch (e) {
    return false
  }
}

/**
 * Profile (footer tab). Also opened right after a NEW user's first login
 * with route.params.firstLogin = true; saving then continues to the dashboard.
 */
const Profile = ({ navigation, route }) => {
  const firstLogin = !!(route.params && route.params.firstLogin)
  const { ready, user, token, setUser, signOut, handleError } = useSession(navigation)

  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [countries, setCountries] = useState([])
  const [states, setStates] = useState([])
  const [loadingCountries, setLoadingCountries] = useState(true)
  const [loadingStates, setLoadingStates] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [localPhoto, setLocalPhoto] = useState(null)
  const [photoSheet, setPhotoSheet] = useState(false)

  // Fill the form once, from the saved user.
  useEffect(() => {
    if (ready && !form) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        address: user.address || '',
        city: user.city || '',
        zipcode: user.zipcode || '',
        country_id: user.country_id || null,
        state_id: user.state_id || null,
      })
    }
  }, [ready, form, user])

  // Countries (once).
  useEffect(() => {
    let alive = true
    getCountries()
      .then(list => alive && setCountries(list))
      .catch(e => alive && handleError(e))
      .finally(() => alive && setLoadingCountries(false))
    return () => {
      alive = false
    }
  }, [handleError])

  // No country yet -> preselect India.
  const countryId = form ? form.country_id : null
  const formReady = !!form
  useEffect(() => {
    if (formReady && !countryId && countries.length) {
      const india = countries.find(c => String(c.code).toUpperCase() === 'IN')
      if (india) setForm(f => ({ ...f, country_id: india.country_id }))
    }
  }, [formReady, countryId, countries])

  // States of the selected country.
  useEffect(() => {
    if (!countryId) {
      setStates([])
      return
    }
    let alive = true
    setLoadingStates(true)
    getStates(countryId)
      .then(list => alive && setStates(list))
      .catch(e => alive && handleError(e))
      .finally(() => alive && setLoadingStates(false))
    return () => {
      alive = false
    }
  }, [countryId, handleError])

  const countryOptions = useMemo(
    () => countries.map(c => ({ value: c.country_id, label: c.name })),
    [countries],
  )
  const stateOptions = useMemo(
    () => states.map(s => ({ value: s.state_id, label: s.name })),
    [states],
  )
  const selectedCountry = countries.find(c => String(c.country_id) === String(countryId))
  const isIndia = !!selectedCountry && String(selectedCountry.code).toUpperCase() === 'IN'

  const setField = (key, value) => {
    setForm(f => ({ ...f, [key]: value }))
    if (errors[key]) setErrors(e => ({ ...e, [key]: null }))
  }

  /* ------------------------------ photo ------------------------------ */

  // source: 'camera' | 'gallery'
  const choosePhoto = async source => {
    setPhotoSheet(false)
    // Let the sheet close before the camera/gallery screen opens (Android).
    await new Promise(r => setTimeout(r, 350))

    if (source === 'camera' && !(await ensureCameraPermission())) {
      Toast.show(T.cameraPermission, Toast.LONG)
      return
    }

    let res
    try {
      res =
        source === 'camera'
          ? await launchCamera(PICKER_OPTIONS)
          : await launchImageLibrary({ ...PICKER_OPTIONS, selectionLimit: 1, restrictMimeTypes: ALLOWED_MIME })
    } catch (e) {
      Toast.show(T.cameraError, Toast.SHORT)
      return
    }
    if (!res || res.didCancel) return
    if (res.errorCode) {
      const msg =
        res.errorCode === 'camera_unavailable'
          ? T.cameraUnavailable
          : res.errorCode === 'permission'
          ? T.cameraPermission
          : T.cameraError
      Toast.show(msg, Toast.LONG)
      return
    }
    const asset = res.assets && res.assets[0]
    if (!asset) return
    if (!isAllowedPhoto(asset)) {
      Toast.show(T.invalidPhotoType, Toast.LONG)
      return
    }

    setLocalPhoto(asset.uri) // show it right away while uploading
    setUploading(true)
    try {
      const r = await uploadPhoto(token, asset)
      await setUser(r.user)
      Toast.show(r.message, Toast.SHORT)
    } catch (e) {
      setLocalPhoto(null)
      handleError(e)
    } finally {
      setUploading(false)
    }
  }

  const onChangePhoto = () => setPhotoSheet(true)

  /* ------------------------------ save ------------------------------- */

  const validate = () => {
    const e = {}
    if (form.name.trim().length < 2) e.name = T.nameRequired
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) {
      e.email = T.invalidEmail
    }
    const zip = form.zipcode.trim()
    if (zip && isIndia && !/^[1-9][0-9]{5}$/.test(zip)) e.zipcode = T.invalidPin
    if (zip && !isIndia && !/^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/.test(zip)) {
      e.zipcode = T.invalidZip
    }
    return e
  }

  const onSave = async () => {
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) {
      Toast.show(T.fixFields, Toast.SHORT)
      return
    }
    setSaving(true)
    try {
      const res = await updateProfile(token, {
        name: form.name.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        zipcode: form.zipcode.trim(),
        country_id: form.country_id,
        state_id: form.state_id,
      })
      await setUser(res.user)
      Toast.show(res.message, Toast.SHORT)
      if (firstLogin) {
        navigation.reset({ index: 0, routes: [{ name: dashboardRouteFor(res.user) }] })
        return
      }
    } catch (err) {
      handleError(err)
    }
    setSaving(false)
  }

  const onLogout = () => {
    Alert.alert(T.logout, T.logoutConfirm, [
      { text: T.cancel, style: 'cancel' },
      { text: T.logout, style: 'destructive', onPress: signOut },
    ])
  }

  if (!ready || !form) {
    return (
      <ScreenWrapper topColor={PRIMARY} bottomColor={PRIMARY} backgroundColor={PRIMARY}>
        <View style={[styles.container, styles.center]}>
          <ActivityIndicator color="#FFFFFF" size="large" />
        </View>
      </ScreenWrapper>
    )
  }

  const avatarSize = responsiveWidth(26)

  return (
    <ScreenWrapper topColor={PRIMARY} bottomColor={FOOTER_BG} backgroundColor={PRIMARY}>
      <View style={styles.container}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header with photo */}
            <View style={styles.header}>
              <View style={[styles.ring, styles.ringTopRight]} />
              <Text style={styles.headerTitle}>
                {firstLogin ? T.completeYourProfile : T.myProfile}
              </Text>

              <TouchableOpacity
                onPress={onChangePhoto}
                disabled={uploading}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={T.changePhoto}
              >
                <Avatar
                  uri={localPhoto || user.photo_url}
                  name={user.name}
                  size={avatarSize}
                  style={styles.avatar}
                />
                {uploading ? (
                  <View style={[styles.avatarOverlay, { borderRadius: avatarSize / 2 }]}>
                    <ActivityIndicator color="#FFFFFF" />
                  </View>
                ) : null}
                <View style={styles.cameraBadge}>
                  <Text style={styles.cameraIcon}>📷</Text>
                </View>
              </TouchableOpacity>

              <Text style={styles.name}>{user.name || T.yourName}</Text>
              <Text style={styles.sub}>
                {typeLabel(user)} · +91 {user.mobile}
              </Text>
              {firstLogin ? (
                <Text style={styles.firstLoginHint}>{T.firstLoginHint}</Text>
              ) : null}
            </View>

            <View style={styles.body}>
              {/* Personal */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{T.personalDetails}</Text>
                <TextBox
                  label={T.fullName}
                  placeholder={T.enterFullName}
                  value={form.name}
                  maxLength={100}
                  onChangeText={v => setField('name', v)}
                  error={errors.name}
                />
                <TextBox label={T.mobile} prefix="+91" value={user.mobile} editable={false} />
                <TextBox
                  label={T.email}
                  placeholder={T.enterEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={form.email}
                  maxLength={100}
                  onChangeText={v => setField('email', v)}
                  error={errors.email}
                />
              </View>

              {/* Address */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{T.address}</Text>
                <TextBox
                  label={T.address}
                  placeholder={T.addressPlaceholder}
                  value={form.address}
                  maxLength={255}
                  multiline
                  numberOfLines={3}
                  inputStyle={styles.multiline}
                  onChangeText={v => setField('address', v)}
                />
                <SelectBox
                  label={T.country}
                  placeholder={T.selectCountry}
                  options={countryOptions}
                  value={form.country_id}
                  loading={loadingCountries}
                  onChange={v => {
                    setForm(f => ({ ...f, country_id: v, state_id: null }))
                  }}
                />
                <SelectBox
                  label={T.state}
                  placeholder={form.country_id ? T.selectState : T.selectCountryFirst}
                  options={stateOptions}
                  value={form.state_id}
                  loading={loadingStates}
                  disabled={!form.country_id}
                  onChange={v => setField('state_id', v)}
                />
                <TextBox
                  label={T.city}
                  placeholder={T.enterCity}
                  value={form.city}
                  maxLength={100}
                  onChangeText={v => setField('city', v)}
                />
                <TextBox
                  label={isIndia ? T.pinCode : T.zipCode}
                  placeholder={isIndia ? T.pinPlaceholder : T.zipCode}
                  keyboardType={isIndia ? 'number-pad' : 'default'}
                  autoCapitalize="characters"
                  maxLength={isIndia ? 6 : 10}
                  value={form.zipcode}
                  onChangeText={v => setField('zipcode', isIndia ? v.replace(/\D/g, '') : v)}
                  error={errors.zipcode}
                />
              </View>

              <Button
                title={firstLogin ? T.saveContinue : T.saveProfile}
                onPress={onSave}
                loading={saving}
              />

              <Button
                title={T.logout}
                variant="outline"
                onPress={onLogout}
                style={styles.logoutBtn}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <Footer navigation={navigation} active="profile" user={user} />

        {/* Photo source chooser */}
        <Modal
          visible={photoSheet}
          transparent
          animationType="fade"
          onRequestClose={() => setPhotoSheet(false)}
        >
          <TouchableOpacity
            style={styles.sheetBackdrop}
            activeOpacity={1}
            onPress={() => setPhotoSheet(false)}
          >
            <TouchableOpacity activeOpacity={1} style={styles.sheet}>
              <Text style={styles.sheetTitle}>{T.profilePhoto}</Text>
              <Text style={styles.sheetMsg}>{T.choosePhotoMsg}</Text>

              <TouchableOpacity style={styles.sheetOption} onPress={() => choosePhoto('camera')}>
                <Text style={styles.sheetIcon}>📷</Text>
                <Text style={styles.sheetOptionText}>{T.takePhoto}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sheetOption} onPress={() => choosePhoto('gallery')}>
                <Text style={styles.sheetIcon}>🖼️</Text>
                <Text style={styles.sheetOptionText}>{T.chooseGallery}</Text>
              </TouchableOpacity>
              <Text style={styles.sheetNote}>JPG · JPEG · GIF · PNG</Text>

              <Button title={T.cancel} variant="outline" onPress={() => setPhotoSheet(false)} />
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </View>
    </ScreenWrapper>
  )
}

export default Profile

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: PRIMARY,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    overflow: 'hidden',
    paddingTop: responsiveHeight(2),
    paddingBottom: responsiveHeight(3.5),
    paddingHorizontal: responsiveWidth(5),
  },
  ring: {
    position: 'absolute',
    width: responsiveWidth(70),
    height: responsiveWidth(70),
    borderRadius: responsiveWidth(35),
    borderWidth: responsiveWidth(8),
    borderColor: 'rgba(255,255,255,0.07)',
  },
  ringTopRight: {
    top: -responsiveWidth(30),
    right: -responsiveWidth(25),
  },
  headerTitle: {
    alignSelf: 'flex-start',
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
    marginBottom: responsiveHeight(2),
  },
  avatar: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: responsiveWidth(9),
    height: responsiveWidth(9),
    borderRadius: responsiveWidth(4.5),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  cameraIcon: {
    fontSize: responsiveFontSize(1.9),
  },
  name: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.5),
    fontWeight: '800',
    marginTop: responsiveHeight(1.5),
  },
  sub: {
    color: '#FFF4E0',
    fontSize: responsiveFontSize(1.75),
    marginTop: 2,
  },
  firstLoginHint: {
    marginTop: responsiveHeight(1.5),
    color: '#2B1D0E',
    backgroundColor: '#FFF3CD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    fontSize: responsiveFontSize(1.65),
    fontWeight: '600',
    overflow: 'hidden',
  },
  body: {
    flexGrow: 1,
    backgroundColor: BODY_BG,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: responsiveWidth(5),
    paddingBottom: responsiveHeight(4),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: responsiveWidth(4.5),
    paddingBottom: responsiveWidth(2),
    marginBottom: responsiveHeight(2),
    elevation: 2,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  cardTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
    marginBottom: responsiveHeight(1.5),
  },
  multiline: {
    minHeight: responsiveHeight(10),
    textAlignVertical: 'top',
  },
  logoutBtn: {
    marginTop: responsiveHeight(1.5),
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#FFFBF5',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: responsiveWidth(5),
    paddingBottom: responsiveHeight(4),
  },
  sheetTitle: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.3),
    fontWeight: '800',
  },
  sheetMsg: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.7),
    marginTop: 4,
    marginBottom: responsiveHeight(2),
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE6D8',
    borderRadius: 14,
    paddingVertical: responsiveHeight(1.8),
    paddingHorizontal: responsiveWidth(4),
    marginBottom: responsiveHeight(1.2),
  },
  sheetIcon: {
    fontSize: responsiveFontSize(2.6),
    marginRight: responsiveWidth(3.5),
  },
  sheetOptionText: {
    flex: 1,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.95),
    fontWeight: '700',
  },
  sheetNote: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.5),
    textAlign: 'center',
    marginBottom: responsiveHeight(1.5),
  },
})
