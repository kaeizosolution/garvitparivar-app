import React from 'react'
import ScanWalletDashboard from '../../components/ScanWalletDashboard'
import { USER_TYPES } from '../../helpers/api'

// Same features as CarpenterDashboard: QR scan, scan + wallet stats.
const ArchitectDashboard = ({ navigation }) => (
  <ScanWalletDashboard navigation={navigation} userType={USER_TYPES.ARCHITECT} icon="📐" />
)

export default ArchitectDashboard
