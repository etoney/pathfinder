import { Cinzel_700Bold, Cinzel_800ExtraBold } from '@expo-google-fonts/cinzel';
import { Saira_400Regular, Saira_500Medium, Saira_600SemiBold } from '@expo-google-fonts/saira';
import { SairaCondensed_500Medium, SairaCondensed_600SemiBold, SairaCondensed_700Bold } from '@expo-google-fonts/saira-condensed';
import { useFonts } from 'expo-font';
import { Tabs } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LaunchScreen } from '../components/LaunchScreen';
import { TabBar } from '../components/TabBar';
import { AppStateProvider } from '../state/AppState';
import { colors } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({
    Cinzel_700Bold, Cinzel_800ExtraBold,
    Saira_400Regular, Saira_500Medium, Saira_600SemiBold,
    SairaCondensed_500Medium, SairaCondensed_600SemiBold, SairaCondensed_700Bold,
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <Tabs
            backBehavior="history"
            tabBar={(props) => <TabBar {...(props as unknown as React.ComponentProps<typeof TabBar>)} />}
            screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
          >
            <Tabs.Screen name="index" />
            <Tabs.Screen name="scales" />
            <Tabs.Screen name="chords" />
            <Tabs.Screen name="progressions" />
            <Tabs.Screen name="more" />
          </Tabs>
          <LaunchScreen />
        </View>
      </AppStateProvider>
    </SafeAreaProvider>
  );
}
