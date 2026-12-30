import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import React from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import ScreenWrapper from '../../components/ScreenWrapper'
import { AdminFooter, FOOTER_BG } from '../../components/Footer'
import Avatar from '../../components/Avatar'
import Button from '../../components/Button'
import { formatDate } from '../../components/UserDashboard'
import { useAdminSession } from '../../helpers/useSession'
import { T } from '../../locales/strings'

const PRIMARY = '#A87936'
const BODY_BG = '#F7F1E8'

/** Logged-in admin's details + logout. Details are managed in the website admin panel. */
const AdminProfile = ({ navigation }) => {
  const { ready, user: admin, signOut } = useAdminSession(navigation)

  const onLogout = () =>
    Alert.alert(T.logout, T.logoutConfirm, [
      { text: T.cancel, style: 'cancel' },
      { text: T.logout, style: 'destructive', onPress: signOut },
    ])

  return (
    <ScreenWrapper
      topColor={PRIMARY}
      bottomColor={ready ? FOOTER_BG : PRIMARY}
      backgroundColor={PRIMARY}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{T.myProfile}</Text>
        </View>

        <View style={styles.body}>
          {ready ? (
            <ScrollView contentContainerStyle={styles.bodyContent}>
              <View style={styles.profileTop}>
                <Avatar uri={admin.photo_url} name={admin.name} fallbackIcon="🛡️" size={responsiveWidth(24)} />
                <Text style={styles.name}>{admin.name || admin.email}</Text>
                {admin.role ? <Text style={styles.role}>{admin.role}</Text> : null}
              </View>

              <View style={styles.card}>
                <Row label={T.name} value={admin.name} />
                <Row label={T.email} value={admin.email} />
                <Row label={T.mobile} value={admin.mobile} />
                <Row label={T.role} value={admin.role} />
                <Row label={T.memberSince} value={formatDate(admin.created)} last />
              </View>

              <Button title={T.logout} variant="outline" onPress={onLogout} />
            </ScrollView>
          ) : (
            <ActivityIndicator color={PRIMARY} size="large" style={styles.loader} />
          )}
        </View>

        {ready ? <AdminFooter navigation={navigation} active="profile" /> : null}
      </View>
    </ScreenWrapper>
  )
}

const Row = ({ label, value, last }) => (
  <View style={[styles.row, last && styles.rowLast]}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{value || '--'}</Text>
  </View>
)

export default AdminProfile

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
  },
  bodyContent: {
    padding: responsiveWidth(5),
    paddingBottom: responsiveHeight(3),
  },
  loader: {
    marginTop: responsiveHeight(10),
  },
  profileTop: {
    alignItems: 'center',
    marginBottom: responsiveHeight(2.5),
  },
  name: {
    marginTop: responsiveHeight(1.5),
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
  },
  role: {
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#F1E3CF',
    color: '#5C4A33',
    fontSize: responsiveFontSize(1.5),
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: responsiveWidth(4.5),
    marginBottom: responsiveHeight(2.5),
    elevation: 2,
    shadowColor: '#3B2A10',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: responsiveHeight(1.1),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E7DA',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.75),
  },
  rowValue: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.75),
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 10,
  },
})
