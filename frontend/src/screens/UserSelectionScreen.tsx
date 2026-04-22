// UserSelection Screen
// Shows User1 and User2 cards for a selected date.
// Highlights users who already have an entry.

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { useAppStore } from '../store/appStore';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'UserSelection'>;
  route: RouteProp<RootStackParamList, 'UserSelection'>;
};

// Nicely format a YYYY-MM-DD string into "Monday, January 15"
const formatDisplayDate = (dateStr: string): string => {
  const dt = new Date(dateStr + 'T00:00:00');
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
};

export default function UserSelectionScreen({ navigation, route }: Props) {
  const { date } = route.params;
  const { users, calendarData } = useAppStore();

  // Entries that exist for this specific date
  const dayData = calendarData[date] ?? [];

  const handleUserSelect = (userId: number, userName: string) => {
    console.log(`👤 Selected: ${userName} for ${date}`);
    navigation.navigate('UserDetail', { date, userId, userName });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* Date display */}
      <View style={styles.dateBlock}>
        <Text style={styles.dateText}>{formatDisplayDate(date)}</Text>
        <Text style={styles.subtitle}>CHOOSE USER</Text>
      </View>

      {/* User cards */}
      <View style={styles.cards}>
        {users.map((user, index) => {
          const entry = dayData.find((d) => d.userName === user.name);
          const hasEntry = !!entry;
          const isUser1 = user.name === 'User1';

          return (
            <TouchableOpacity
              key={user.id}
              style={[styles.card, hasEntry && styles.cardActive]}
              onPress={() => handleUserSelect(user.id, user.name)}
              activeOpacity={0.7}
            >
              {/* Left accent bar */}
              <View
                style={[
                  styles.cardAccent,
                  isUser1 ? styles.accentRed : styles.accentGray,
                ]}
              />

              {/* Avatar */}
              <View style={[styles.avatar, isUser1 ? styles.avatarRed : styles.avatarGray]}>
                <Text style={[styles.avatarText, isUser1 ? styles.avatarTextRed : styles.avatarTextGray]}>
                  {isUser1 ? 'U1' : 'U2'}
                </Text>
              </View>

              {/* User info */}
              <View style={styles.cardBody}>
                <Text style={styles.cardName}>{user.name}</Text>
                {hasEntry ? (
                  <View style={styles.entryBadge}>
                    <Text style={styles.entryBadgeText}>
                      {entry.hours}h logged
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.noEntry}>No entry</Text>
                )}
              </View>

              {/* Chevron */}
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          );
        })}

        {/* Fallback while users load */}
        {users.length === 0 && (
          <Text style={styles.loadingText}>Loading users…</Text>
        )}
      </View>

      {/* Instruction note */}
      <Text style={styles.hint}>
        Tap a user to view or edit their productivity entry for this day.
      </Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 24,
  },

  dateBlock: {
    marginBottom: 40,
    paddingTop: 8,
  },
  dateText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '200',
    letterSpacing: 1,
    marginBottom: 6,
  },
  subtitle: {
    color: '#333',
    fontSize: 9,
    letterSpacing: 4,
  },

  cards: {
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090909',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#141414',
    paddingRight: 20,
    paddingVertical: 20,
  },
  cardActive: {
    borderColor: '#1f0000',
    backgroundColor: '#0b0000',
  },

  // Left colour accent
  cardAccent: {
    width: 3,
    alignSelf: 'stretch',
    marginRight: 16,
  },
  accentRed: { backgroundColor: '#8B0000' },
  accentGray: { backgroundColor: '#2a2a2a' },

  // Avatar circle
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarRed: { backgroundColor: '#1a0000' },
  avatarGray: { backgroundColor: '#111' },
  avatarText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  avatarTextRed: { color: '#8B0000' },
  avatarTextGray: { color: '#444' },

  cardBody: { flex: 1 },
  cardName: {
    color: '#ddd',
    fontSize: 17,
    fontWeight: '300',
    letterSpacing: 2,
    marginBottom: 5,
  },

  entryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#1a0000',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  entryBadgeText: {
    color: '#8B0000',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  noEntry: {
    color: '#2a2a2a',
    fontSize: 12,
    letterSpacing: 1,
  },

  chevron: {
    color: '#2a2a2a',
    fontSize: 26,
    fontWeight: '200',
    marginLeft: 8,
  },

  loadingText: {
    color: '#2a2a2a',
    fontSize: 12,
    letterSpacing: 3,
    textAlign: 'center',
    marginTop: 40,
  },

  hint: {
    color: '#222',
    fontSize: 11,
    letterSpacing: 0.5,
    textAlign: 'center',
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
    lineHeight: 18,
  },
});
