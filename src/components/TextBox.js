import { StyleSheet, Text, TextInput, View } from 'react-native'
import React, { forwardRef, useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'

const PRIMARY = '#A87936'

/**
 * Reusable text input.
 *
 * Props:
 *  label       - optional text shown above the box
 *  prefix      - optional fixed text inside the box on the left (e.g. "+91")
 *  right       - optional element inside the box on the right (e.g. a Show/Hide button)
 *  error       - optional error message shown below the box (red border)
 *  style       - extra style for the outer wrapper
 *  inputStyle  - extra style for the TextInput itself
 *  ...rest     - any TextInput prop (value, onChangeText, placeholder,
 *                keyboardType, maxLength, secureTextEntry, editable, ...)
 */
const TextBox = forwardRef(
  ({ label, prefix, right, error, style, inputStyle, onFocus, onBlur, editable = true, ...rest }, ref) => {
    const [focused, setFocused] = useState(false)

    const borderColor = error ? '#D93025' : focused ? PRIMARY : '#D9CBB6'

    return (
      <View style={[styles.wrapper, style]}>
        {label ? <Text style={styles.label}>{label}</Text> : null}

        <View
          style={[
            styles.box,
            { borderColor },
            focused && styles.boxFocused,
            !editable && styles.boxDisabled,
          ]}
        >
          {prefix ? (
            <View style={styles.prefix}>
              <Text style={styles.prefixText}>{prefix}</Text>
            </View>
          ) : null}

          <TextInput
            ref={ref}
            style={[styles.input, inputStyle]}
            placeholderTextColor="#A8998A"
            editable={editable}
            onFocus={e => {
              setFocused(true)
              onFocus && onFocus(e)
            }}
            onBlur={e => {
              setFocused(false)
              onBlur && onBlur(e)
            }}
            {...rest}
          />
          {right ? <View style={styles.right}>{right}</View> : null}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    )
  },
)

export default TextBox

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    marginBottom: responsiveHeight(2),
  },
  label: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.8),
    fontWeight: '600',
    marginBottom: responsiveHeight(0.8),
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: responsiveHeight(6.5),
    borderWidth: 1.5,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  boxFocused: {
    backgroundColor: '#FFFBF5',
  },
  boxDisabled: {
    backgroundColor: '#F2EDE6',
  },
  prefix: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: responsiveWidth(3.5),
    backgroundColor: '#F1E3CF',
    borderRightWidth: 1,
    borderRightColor: '#D9CBB6',
  },
  prefixText: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.9),
    fontWeight: '700',
  },
  input: {
    flex: 1,
    paddingHorizontal: responsiveWidth(4),
    paddingVertical: responsiveHeight(1.2),
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2),
  },
  right: {
    paddingHorizontal: responsiveWidth(3.5),
    justifyContent: 'center',
  },
  error: {
    color: '#D93025',
    fontSize: responsiveFontSize(1.6),
    marginTop: responsiveHeight(0.6),
  },
})
