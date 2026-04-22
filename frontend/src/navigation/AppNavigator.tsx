// Root navigation stack
// Three screens: Calendar → UserSelection → UserDetail

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import CalendarScreen from '../screens/CalendarScreen';
import UserSelectionScreen from '../screens/UserSelectionScreen';
import UserDetailScreen from '../screens/UserDetailScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Calendar"
        screenOptions={{
          headerStyle: { backgroundColor: '#000000' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: {
            fontWeight: '300',
            letterSpacing: 3,
            fontSize: 13,
          },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: '#000000' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen
          name="Calendar"
          component={CalendarScreen}
          options={{ title: 'PRODUCTIVITY' }}
        />
        <Stack.Screen
          name="UserSelection"
          component={UserSelectionScreen}
          options={({ route }) => ({ title: route.params.date })}
        />
        <Stack.Screen
          name="UserDetail"
          component={UserDetailScreen}
          options={({ route }) => ({
            title: route.params.userName.toUpperCase(),
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
