import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native'
import React from 'react'
import { responsiveFontSize, responsiveHeight } from 'react-native-responsive-dimensions'

const PRIMARY = '#A87936'

/**
 * Reusable button.
 *
 * Props:
 *  title     - button text
 *  onPress   - tap handler
 *  variant   - 'primary' (filled, default) | 'outline' | 'light' (white, for dark backgrounds)
 *  loading   - shows a spinner and blocks taps
 *  disabled  - greys out and blocks taps
 *  style     - extra style for the button
 *  textStyle - extra style for the text
 */
const Button = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
}) => {
  const isDisabled = disabled || loading
  const v = VARIANTS[variant] || VARIANTS.primary

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={isDisabled}
      style={[styles.button, v.button, isDisabled && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={v.text.color} />
      ) : (
        <Text style={[styles.text, v.text, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  )
}

export default Button

const styles = StyleSheet.create({
  button: {
    width: '100%',
    minHeight: responsiveHeight(6.5),
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  text: {
    fontSize: responsiveFontSize(2),
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disabled: {
    opacity: 0.55,
  },
})

const VARIANTS = {
  primary: StyleSheet.create({
    button: {
      backgroundColor: PRIMARY,
      elevation: 4,
      shadowColor: '#3B2A10',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
    },
    text: { color: '#FFFFFF' },
  }),
  outline: StyleSheet.create({
    button: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: PRIMARY,
    },
    text: { color: PRIMARY },
  }),
  light: StyleSheet.create({
    button: { backgroundColor: '#FFFBF5' },
    text: { color: PRIMARY },
  }),
}
