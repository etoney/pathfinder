import { Cinzel_700Bold, Cinzel_800ExtraBold } from '@expo-google-fonts/cinzel';
import { Saira_400Regular, Saira_500Medium, Saira_600SemiBold } from '@expo-google-fonts/saira';
import { SairaCondensed_500Medium, SairaCondensed_600SemiBold, SairaCondensed_700Bold } from '@expo-google-fonts/saira-condensed';
import { useFonts } from 'expo-font';
import { Tabs, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LaunchScreen } from '../components/LaunchScreen';
import { TabBar } from '../components/TabBar';
import { AppStateProvider } from '../state/AppState';
import { installCrashLog, saveError } from '../state/crashLog';
import { colors } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
installCrashLog();

/** Shown instead of closing the app when a screen throws; the error is also saved for Settings. */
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
