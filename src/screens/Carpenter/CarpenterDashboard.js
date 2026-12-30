import React from 'react'
import ScanWalletDashboard from '../../components/ScanWalletDashboard'
import { USER_TYPES } from '../../helpers/api'

// Same features as ArchitectDashboard: QR scan, scan + wallet stats.
const CarpenterDashboard = ({ navigation }) => (
  <ScanWalletDashboard navigation={navigation} userType={USER_TYPES.CARPENTER} icon="🔨" />
)

export default CarpenterDashboard
