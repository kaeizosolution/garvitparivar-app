import { Image, StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useState } from 'react'

/**
 * Round profile photo. Falls back to the first letter of the name, or an icon.
 *
 * Props: uri, name, fallbackIcon, size (px), style
 */
const Avatar = ({ uri, name, fallbackIcon = '👤', size = 48, style }) => {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [uri])

  const box = { width: size, height: size, borderRadius: size / 2 }
  const initial = name ? name.trim().charAt(0).toUpperCase() : ''

  return (
    <View style={[styles.circle, box, style]}>
      {uri && !failed ? (
        <Image source={{ uri }} style={box} onError={() => setFailed(true)} />
      ) : initial ? (
        <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initial}</Text>
      ) : (
        <Text style={{ fontSize: size * 0.45 }}>{fallbackIcon}</Text>
      )}
    </View>
  )
}

export default Avatar

const styles = StyleSheet.create({
  circle: {
    backgroundColor: '#FFFBF5',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initial: {
    color: '#A87936',
    fontWeight: '800',
  },
})
