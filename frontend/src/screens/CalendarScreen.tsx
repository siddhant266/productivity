// Calendar Screen — main entry point of the app.
// Shows a monthly calendar. Dates with entries are highlighted.
// Tapping a date navigates to UserSelectionScreen.

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useAppStore } from '../store/appStore';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Calendar'>;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getToday = (): string => new Date().toISOString().slice(0, 10);

/** Build a flat array for the calendar grid including leading nulls. */
const buildCalendarGrid = (year: number, month: number): (number | null)[] => {
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid: (number | null)[] = [];

  for (let i = 0; i < firstDayOfWeek; i++) grid.push(null);
  for (let d = 1; d <= daysInMonth; d++) grid.push(d);
  while (grid.length % 7 !== 0) grid.push(null); // complete last row

  return grid;
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// ─── Component ────────────────────────────────────────────────────────────────

export default function CalendarScreen({ navigation }: Props) {
  const {
    calendarData,
    fetchCalendarData,
    fetchUsers,
    isLoading,
    error,
    setError,
  } = useAppStore();

  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
  const grid = buildCalendarGrid(year, month);
  const today = getToday();

  // Load users + calendar highlights whenever the month changes
  const loadData = useCallback(async () => {
    console.log(`📅 CalendarScreen: loading ${monthStr}`);
    await Promise.all([fetchUsers(), fetchCalendarData(monthStr)]);
  }, [monthStr]);

  useEffect(() => { loadData(); }, [loadData]);

  // Refresh when navigating back to this screen
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  // Show errors as alerts
  useEffect(() => {
    if (error) {
      Alert.alert('Connection Error', error, [
        { text: 'Retry', onPress: loadData },
        { text: 'Dismiss', onPress: () => setError(null) },
      ]);
    }
  }, [error]);

  const handleDayPress = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    console.log(`📅 Day tapped: ${dateStr}`);
    navigation.navigate('UserSelection', { date: dateStr });
  };

  const changeMonth = (delta: number) => {
    setCurrentDate((d) => {
      const nd = new Date(d);
      nd.setMonth(nd.getMonth() + delta);
      return nd;
    });
  };

  /** Returns the calendar data entries for a given day number. */
  const getDayData = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return calendarData[dateStr] ?? [];
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Month navigation header ─────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => changeMonth(-1)}
          style={styles.navBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={styles.navArrow}>‹</Text>
        </TouchableOpacity>

        <View style={styles.monthBlock}>
          <Text style={styles.monthText}>{MONTHS[month].toUpperCase()}</Text>
          <Text style={styles.yearText}>{year}</Text>
        </View>

        <TouchableOpacity
          onPress={() => changeMonth(1)}
          style={styles.navBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={styles.navArrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Sync indicator */}
      {isLoading && (
        <View style={styles.syncRow}>
          <ActivityIndicator color="#8B0000" size="small" />
          <Text style={styles.syncText}>SYNCING</Text>
        </View>
      )}

      {/* ── Day of week labels ──────────────────────────────────────────── */}
      <View style={styles.dayLabelsRow}>
        {DAY_LABELS.map((d) => (
          <Text key={d} style={styles.dayLabel}>{d}</Text>
        ))}
      </View>

      {/* Thin divider */}
      <View style={styles.divider} />

      {/* ── Calendar grid ───────────────────────────────────────────────── */}
      <View style={styles.grid}>
        {grid.map((day, idx) => {
          if (day === null) {
            return <View key={`empty-${idx}`} style={styles.cell} />;
          }

          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isToday = dateStr === today;
          const dayData = getDayData(day);
          const hasUser1 = dayData.some((d) => d.userName === 'User1');
          const hasUser2 = dayData.some((d) => d.userName === 'User2');
          const hasBoth = hasUser1 && hasUser2;
          const hasAny = hasUser1 || hasUser2;

          return (
            <TouchableOpacity
              key={`day-${day}`}
              style={[
                styles.cell,
                isToday && styles.cellToday,
                hasBoth && styles.cellBothFilled,
              ]}
              onPress={() => handleDayPress(day)}
              activeOpacity={0.65}
            >
              <Text
                style={[
                  styles.dayNumber,
                  isToday && styles.dayNumberToday,
                  !hasAny && !isToday && styles.dayNumberDim,
                ]}
              >
                {day}
              </Text>

              {/* User dot indicators */}
              <View style={styles.dotRow}>
                <View style={[styles.dot, hasUser1 ? styles.dotRed : styles.dotInvisible]} />
                <View style={[styles.dot, hasUser2 ? styles.dotGray : styles.dotInvisible]} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Legend ──────────────────────────────────────────────────────── */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, styles.dotRed]} />
          <Text style={styles.legendLabel}>User1</Text>
        </View>
        <View style={styles.legendDivider} />
        <View style={styles.legendItem}>
          <View style={[styles.dot, styles.dotGray]} />
          <Text style={styles.legendLabel}>User2</Text>
        </View>
      </View>
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    padding: 20,
    paddingBottom: 48,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
    paddingTop: 8,
  },
  navBtn: {
    padding: 8,
  },
  navArrow: {
    color: '#555',
    fontSize: 32,
    fontWeight: '200',
    lineHeight: 32,
  },
  monthBlock: {
    alignItems: 'center',
  },
  monthText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '200',
    letterSpacing: 6,
  },
  yearText: {
    color: '#444',
    fontSize: 11,
    letterSpacing: 3,
    marginTop: 4,
  },

  // Sync row
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  syncText: {
    color: '#333',
    fontSize: 9,
    letterSpacing: 3,
  },

  // Day labels
  dayLabelsRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dayLabel: {
    flex: 1,
    textAlign: 'center',
    color: '#333',
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: '600',
  },

  divider: {
    height: 1,
    backgroundColor: '#111',
    marginBottom: 8,
  },

  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    padding: 2,
  },
  cellToday: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
  },
  cellBothFilled: {
    backgroundColor: '#0a0000',
  },
  dayNumber: {
    color: '#888',
    fontSize: 15,
    fontWeight: '300',
  },
  dayNumberToday: {
    color: '#fff',
    fontWeight: '500',
  },
  dayNumberDim: {
    color: '#2a2a2a',
  },

  // Dots
  dotRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 4,
    height: 5,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dotRed: { backgroundColor: '#8B0000' },
  dotGray: { backgroundColor: '#444' },
  dotInvisible: { backgroundColor: 'transparent' },

  // Legend
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  legendLabel: {
    color: '#444',
    fontSize: 10,
    letterSpacing: 2,
  },
  legendDivider: {
    width: 1,
    height: 12,
    backgroundColor: '#1a1a1a',
  },
});
