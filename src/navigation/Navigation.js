import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer } from '@react-navigation/native'
import Splash from '../screens/Splash/Splash'
import Login from '../screens/Auth/Login'
import CarpenterDashboard from '../screens/Carpenter/CarpenterDashboard'
import ArchitectDashboard from '../screens/Architect/ArchitectDashboard'
import DealerDashboard from '../screens/Dealer/DealerDashboard'
import DealerCoupons from '../screens/Dealer/DealerCoupons'
import DealerRedeem from '../screens/Dealer/DealerRedeem'
import Profile from '../screens/Profile/Profile'
import Scan from '../screens/Scan/Scan'
import ScanQr from '../screens/Scan/ScanQr'
import Wallet from '../screens/Wallet/Wallet'
import AdminDashboard from '../screens/Admin/AdminDashboard'
import AdminUsers from '../screens/Admin/AdminUsers'
import AdminCoupons from '../screens/Admin/AdminCoupons'
import AdminGenerateCoupons from '../screens/Admin/AdminGenerateCoupons'
import AdminRequests from '../screens/Admin/AdminRequests'
import AdminProfile from '../screens/Admin/AdminProfile'

// Created once, outside the component, so the navigator isn't rebuilt on re-render.
const Stack = createNativeStackNavigator()

// Footer tab screens switch instantly, like tabs.
const TAB = { animation: 'none' }

const Navigation = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={Splash} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="CarpenterDashboard" component={CarpenterDashboard} options={TAB} />
        <Stack.Screen name="ArchitectDashboard" component={ArchitectDashboard} options={TAB} />
        <Stack.Screen name="DealerDashboard" component={DealerDashboard} options={TAB} />
        <Stack.Screen name="Scan" component={Scan} options={TAB} />
        <Stack.Screen name="Wallet" component={Wallet} options={TAB} />
        <Stack.Screen name="Profile" component={Profile} options={TAB} />
        <Stack.Screen name="DealerCoupons" component={DealerCoupons} options={TAB} />
        <Stack.Screen name="DealerRedeem" component={DealerRedeem} options={TAB} />
        <Stack.Screen name="ScanQr" component={ScanQr} />

        {/* Admin */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} options={TAB} />
        <Stack.Screen name="AdminCoupons" component={AdminCoupons} options={TAB} />
        <Stack.Screen name="AdminRequests" component={AdminRequests} options={TAB} />
        <Stack.Screen name="AdminProfile" component={AdminProfile} options={TAB} />
        <Stack.Screen name="AdminUsers" component={AdminUsers} />
        <Stack.Screen name="AdminGenerateCoupons" component={AdminGenerateCoupons} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export default Navigation
