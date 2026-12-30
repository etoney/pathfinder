/* One weight at a time: the packages' main files bundle every weight. */
import { Cinzel_700Bold } from '@expo-google-fonts/cinzel/700Bold';
import { Cinzel_800ExtraBold } from '@expo-google-fonts/cinzel/800ExtraBold';
import { Saira_400Regular } from '@expo-google-fonts/saira/400Regular';
import { Saira_500Medium } from '@expo-google-fonts/saira/500Medium';
import { Saira_600SemiBold } from '@expo-google-fonts/saira/600SemiBold';
import { SairaCondensed_500Medium } from '@expo-google-fonts/saira-condensed/500Medium';
import { SairaCondensed_600SemiBold } from '@expo-google-fonts/saira-condensed/600SemiBold';
import { SairaCondensed_700Bold } from '@expo-google-fonts/saira-condensed/700Bold';
import { useFonts } from 'expo-font';
import { Tabs, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LaunchScreen } from '../components/LaunchScreen';
import { SiteBar } from '../components/SiteBar';
import { TabBar } from '../components/TabBar';
import { ToastBar } from '../components/ToastBar';
import { AppStateProvider } from '../state/AppState';
import { PlayerProvider } from '../state/Player';
import { installCrashLog, saveError } from '../state/crashLog';
import { OrientationGate } from '../ui/orientation';
import { colors } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
installCrashLog();

/** Shown instead of closing the app when a screen throws; the error is also saved for Settings. */
/**
 * Fade-through between pages: the old page fades out first, then the new one fades in
 * while settling from 96% to full size.
 */
const fadeThrough = ({ current }: { current: { progress: Animated.AnimatedInterpolation<number> } }) => ({
  sceneStyle: {
    opacity: current.progress.interpolate({ inputRange: [-1, -0.45, 0, 0.45, 1], outputRange: [0, 0, 1, 0, 0] }),
    transform: [{ scale: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.96, 1, 0.96] }) }],
  },
});

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => { saveError(error, false); }, [error]);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 24, paddingTop: 80, gap: 14 }}>
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: '600' }}>Something went wrong</Text>
      <Text style={{ color: colors.muted, fontSize: 15 }}>Please send a screenshot of this screen to Castle Danger.</Text>
      <Text selectable style={{ color: colors.neonSoft, fontSize: 13 }}>{error.message}{'\n\n'}{(error.stack ?? '').split('\n').slice(0, 8).join('\n')}</Text>
      <Pressable onPress={retry} style={{ minHeight: 44, borderRadius: 10, backgroundColor: colors.neon, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 16 }}>Try again</Text>
      </Pressable>
    </ScrollView>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Cinzel_700Bold, Cinzel_800ExtraBold,
    Saira_400Regular, Saira_500Medium, Saira_600SemiBold,
    SairaCondensed_500Medium, SairaCondensed_600SemiBold, SairaCondensed_700Bold,
  });

  const [tabBarHeight, setTabBarHeight] = useState(0);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaProvider>
      <AppStateProvider>
      <PlayerProvider>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <SiteBar />
          <Tabs
            backBehavior="history"
            tabBar={(props) => <TabBar {...props} onHeight={setTabBarHeight} />}
            screenOptions={{
              headerShown: false,
              sceneStyle: { backgroundColor: colors.bg },
              animation: 'fade',
              transitionSpec: { animation: 'timing', config: { duration: 320, easing: Easing.out(Easing.cubic) } },
              sceneStyleInterpolator: fadeThrough,
            }}
          >
            <Tabs.Screen name="index" />
            <Tabs.Screen name="scales" />
            <Tabs.Screen name="chords" />
            <Tabs.Screen name="tap" />
            <Tabs.Screen name="charts" />
            <Tabs.Screen name="more" />
          </Tabs>
          <ToastBar tabBarHeight={tabBarHeight} />
          <OrientationGate />
          <LaunchScreen />
        </View>
      </PlayerProvider>
      </AppStateProvider>
    </SafeAreaProvider>
  );
}
