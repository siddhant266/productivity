// App.tsx — root of the React Native app
// Renders the navigation container with dark status bar.

import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <>
      <StatusBar style="light" backgroundColor="#000000" />
      <AppNavigator />
    </>
  );
}
