import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import React, { useState } from 'react'
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { responsiveFontSize, responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions'
import { formatDate } from './UserDashboard'
import { fromYmd, toYmd } from '../helpers/format'
import { T } from '../locales/strings'

const PRIMARY = '#A87936'

/**
 * Compact date filter: "📅 Any date" or "📅 25 Nov 2026 ✕".
 *
 * Props:
 *  value    - 'YYYY-MM-DD' or '' (no filter)
 *  onChange - called with 'YYYY-MM-DD' or '' when cleared
 *  style    - extra style for the button
 */
const DateFilterButton = ({ value, onChange, style }) => {
  const [iosOpen, setIosOpen] = useState(false)
  const [iosDate, setIosDate] = useState(new Date())

  const current = value ? fromYmd(value) : new Date()

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        maximumDate: new Date(),
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChange(toYmd(date))
        },
      })
    } else {
      setIosDate(current)
      setIosOpen(true)
    }
  }

  return (
    <>
      <TouchableOpacity
        style={[styles.button, value && styles.buttonActive, style]}
        onPress={open}
        activeOpacity={0.8}
        accessibilityRole="button"
      >
        <Text style={[styles.text, value && styles.textActive]} numberOfLines={1}>
          📅 {value ? formatDate(value) : T.anyDate}
        </Text>
        {value ? (
          <TouchableOpacity
            onPress={() => onChange('')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={T.clear}
          >
            <Text style={styles.clear}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>

      {Platform.OS === 'ios' ? (
        <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <DateTimePicker
                value={iosDate}
                mode="date"
                display="inline"
                maximumDate={new Date()}
                accentColor={PRIMARY}
                onChange={(e, d) => d && setIosDate(d)}
              />
              <TouchableOpacity
                style={styles.done}
                onPress={() => {
                  setIosOpen(false)
                  onChange(toYmd(iosDate))
                }}
              >
                <Text style={styles.doneText}>{T.done}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  )
}

export default DateFilterButton

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: responsiveHeight(6.5),
    borderWidth: 1.5,
    borderColor: '#D9CBB6',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: responsiveWidth(3),
  },
  buttonActive: {
    borderColor: PRIMARY,
    backgroundColor: '#FFFBF5',
  },
  text: {
    flexShrink: 1,
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.6),
    fontWeight: '600',
  },
  textActive: {
    color: '#2B1D0E',
    fontWeight: '700',
  },
  clear: {
    marginLeft: 8,
    color: PRIMARY,
    fontSize: responsiveFontSize(1.9),
    fontWeight: '800',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: responsiveWidth(5),
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: responsiveWidth(3),
  },
  done: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  doneText: {
    color: PRIMARY,
    fontSize: responsiveFontSize(2),
    fontWeight: '800',
  },
})
