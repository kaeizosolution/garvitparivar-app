import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import React, { useMemo, useState } from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'
import { SafeAreaView } from 'react-native-safe-area-context'
import { T } from '../locales/strings'

const PRIMARY = '#A87936'

/**
 * Dropdown that matches TextBox. Opens a searchable list.
 *
 * Props:
 *  label, placeholder, error, style
 *  options  - [{ value, label }]
 *  value    - selected value (or null)
 *  onChange - called with the selected option's value
 *  disabled - e.g. state list before a country is chosen
 *  loading  - shows a spinner instead of the arrow
 */
const SelectBox = ({
  label,
  placeholder = T.select,
  options = [],
  value,
  onChange,
  disabled = false,
  loading = false,
  error,
  style,
}) => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const selected = options.find(o => String(o.value) === String(value))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter(o => o.label.toLowerCase().includes(q)) : options
  }, [options, query])

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  const isDisabled = disabled || loading

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <TouchableOpacity
        activeOpacity={0.8}
        disabled={isDisabled}
        onPress={() => setOpen(true)}
        style={[styles.box, error && styles.boxError, isDisabled && styles.boxDisabled]}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text style={[styles.value, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        {loading ? (
          <ActivityIndicator size="small" color={PRIMARY} />
        ) : (
          <Text style={styles.arrow}>▾</Text>
        )}
      </TouchableOpacity>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{label || placeholder}</Text>
            <TouchableOpacity onPress={close} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.search}
            placeholder={T.search}
            placeholderTextColor="#A8998A"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />

          <FlatList
            data={filtered}
            keyExtractor={item => String(item.value)}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={30}
            ListEmptyComponent={<Text style={styles.empty}>{T.noResults}</Text>}
            renderItem={({ item }) => {
              const isSel = String(item.value) === String(value)
              return (
                <TouchableOpacity
                  style={[styles.option, isSel && styles.optionSelected]}
                  onPress={() => {
                    onChange(item.value)
                    close()
                  }}
                >
                  <Text style={[styles.optionText, isSel && styles.optionTextSelected]}>
                    {item.label}
                  </Text>
                  {isSel ? <Text style={styles.check}>✓</Text> : null}
                </TouchableOpacity>
              )
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  )
}

export default SelectBox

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
    borderColor: '#D9CBB6',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: responsiveWidth(4),
  },
  boxError: {
    borderColor: '#D93025',
  },
  boxDisabled: {
    backgroundColor: '#F2EDE6',
  },
  value: {
    flex: 1,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2),
  },
  placeholder: {
    color: '#A8998A',
  },
  arrow: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(2),
    marginLeft: 8,
  },
  error: {
    color: '#D93025',
    fontSize: responsiveFontSize(1.6),
    marginTop: responsiveHeight(0.6),
  },
  modal: {
    flex: 1,
    backgroundColor: '#FFFBF5',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: responsiveWidth(5),
    paddingVertical: responsiveHeight(2),
    backgroundColor: PRIMARY,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.3),
    fontWeight: '800',
  },
  close: {
    color: '#FFFFFF',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '700',
  },
  search: {
    margin: responsiveWidth(4),
    borderWidth: 1.5,
    borderColor: '#D9CBB6',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: responsiveWidth(4),
    paddingVertical: responsiveHeight(1.2),
    fontSize: responsiveFontSize(2),
    color: '#2B1D0E',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(5),
    paddingVertical: responsiveHeight(1.8),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E7DA',
  },
  optionSelected: {
    backgroundColor: '#F1E3CF',
  },
  optionText: {
    flex: 1,
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.95),
  },
  optionTextSelected: {
    fontWeight: '800',
    color: PRIMARY,
  },
  check: {
    color: PRIMARY,
    fontSize: responsiveFontSize(2.2),
    fontWeight: '800',
  },
  empty: {
    textAlign: 'center',
    color: '#7A6A58',
    marginTop: responsiveHeight(4),
    fontSize: responsiveFontSize(1.9),
  },
})
