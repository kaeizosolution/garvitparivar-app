import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import React from 'react'
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions'

const PRIMARY = '#A87936'

/**
 * Card with a 2x2 grid of tappable stat blocks (user dashboards).
 *
 * Props:
 *  title  - card title
 *  blocks - [{ icon, text: { hi, en }, value, sub?, onPress?, highlight? }]
 *           value: already formatted ('–' while loading); highlight: dark block
 */
const StatBlocks = ({ title, blocks }) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{title}</Text>
    <View style={styles.blocks}>
      {blocks.map(b => (
        <TouchableOpacity
          key={b.text.en}
          style={[styles.block, b.highlight && styles.blockHighlight]}
          onPress={b.onPress}
          disabled={!b.onPress}
          activeOpacity={0.8}
        >
          <View style={styles.blockTop}>
            <View style={[styles.blockIcon, b.highlight && styles.blockIconHighlight]}>
              <Text style={styles.blockIconText}>{b.icon}</Text>
            </View>
            <Text
              style={[styles.blockValue, b.highlight && styles.textLight]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {b.value}
            </Text>
          </View>
          <Text style={[styles.blockLabel, b.highlight && styles.textLight]} numberOfLines={1}>
            {b.text.hi}
          </Text>
          <Text style={[styles.blockLabelEn, b.highlight && styles.textLightSoft]} numberOfLines={1}>
            {b.text.en}
          </Text>
          {b.sub ? (
            <Text style={[styles.blockSub, b.highlight && styles.textLightSoft]} numberOfLines={1}>
              {b.sub}
            </Text>
          ) : null}
        </TouchableOpacity>
      ))}
    </View>
  </View>
)

export default StatBlocks

const styles = StyleSheet.create({
  // same card look as UserDashboard
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: responsiveWidth(4.5),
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
  blocks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  block: {
    width: '48%',
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#F0E7DA',
    borderRadius: 14,
    padding: responsiveWidth(3),
    marginBottom: responsiveHeight(1.5),
  },
  blockHighlight: {
    backgroundColor: '#3B2A10',
    borderColor: '#3B2A10',
  },
  blockTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: responsiveHeight(1),
  },
  blockIcon: {
    width: responsiveWidth(9),
    height: responsiveWidth(9),
    borderRadius: responsiveWidth(4.5),
    backgroundColor: '#F1E3CF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockIconHighlight: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  blockIconText: {
    fontSize: responsiveFontSize(2),
  },
  blockValue: {
    flex: 1,
    marginLeft: responsiveWidth(2),
    color: '#2B1D0E',
    fontSize: responsiveFontSize(2.4),
    fontWeight: '800',
    textAlign: 'right',
  },
  blockLabel: {
    color: '#2B1D0E',
    fontSize: responsiveFontSize(1.6),
    fontWeight: '700',
  },
  blockLabelEn: {
    color: '#7A6A58',
    fontSize: responsiveFontSize(1.45),
    fontWeight: '600',
  },
  blockSub: {
    marginTop: 4,
    color: PRIMARY,
    fontSize: responsiveFontSize(1.3),
    fontWeight: '700',
  },
  textLight: {
    color: '#FFFFFF',
  },
  textLightSoft: {
    color: '#E9D3AE',
  },
})
