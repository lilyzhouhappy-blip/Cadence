import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Animated, BackHandler, Dimensions, StyleSheet, View } from 'react-native';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { colors } from './src/theme';
import { AppProvider, useApp } from './src/store/AppContext';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { TabBar } from './src/components/TabBar';
import type { Nav, Route, TabKey } from './src/navigation';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { GeneratingScreen } from './src/screens/GeneratingScreen';
import { PlayerScreen } from './src/screens/PlayerScreen';
import { CustomizeScreen } from './src/screens/CustomizeScreen';
import { OutlineScreen } from './src/screens/OutlineScreen';
import { NotesScreen } from './src/screens/NotesScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { LegalScreen } from './src/screens/LegalScreen';
import { configureAudioSession } from './src/services/speech';

SplashScreen.preventAutoHideAsync().catch(() => {});

const SCREEN_HEIGHT = Dimensions.get('window').height;

/** Slide-up + fade-in when an overlay mounts. */
function OverlayWrapper({ children, hidden }: { children: React.ReactNode; hidden: boolean }) {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT * 0.06)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 280, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 240, useNativeDriver: true }),
    ]).start();
  }, [slideAnim, fadeAnim]);

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'auto'}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={hidden}
      style={[
        StyleSheet.absoluteFill,
        styles.container,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function routeKey(r: Route, i: number): string {
  return `${i}-${r.name}-${'courseId' in r ? r.courseId : ''}`;
}

function AppContent({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { hydrated, onboarded, completeOnboarding } = useApp();
  const [tab, setTab] = useState<TabKey>('home');
  const [stack, setStack] = useState<Route[]>([]);

  const ready = fontsLoaded && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    configureAudioSession();
  }, []);

  const nav: Nav = useMemo(
    () => ({
      push: (route) => setStack((s) => [...s, route]),
      replace: (route) => setStack((s) => [...s.slice(0, -1), route]),
      back: () => setStack((s) => s.slice(0, -1)),
      openPlayer: (courseId, sectionIndex, lineIndex) =>
        setStack((s) => {
          const idx = s.findIndex((r) => r.name === 'player' && r.courseId === courseId);
          const route: Route = { name: 'player', courseId, sectionIndex, lineIndex, autoplay: true, ts: Date.now() };
          if (idx >= 0) return [...s.slice(0, idx), route];
          return [...s.filter((r) => r.name !== 'player'), route];
        }),
      goTab: (t) => {
        setStack([]);
        setTab(t);
      },
    }),
    [],
  );

  // Android hardware back pops overlays first.
  const stackRef = useRef(stack);
  stackRef.current = stack;
  const onHardwareBack = useCallback(() => {
    if (stackRef.current.length > 0) {
      setStack((s) => s.slice(0, -1));
      return true;
    }
    if (tab !== 'home') {
      setTab('home');
      return true;
    }
    return false;
  }, [tab]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
    return () => sub.remove();
  }, [onHardwareBack]);

  if (!ready) {
    return <View style={styles.container} />;
  }

  if (!onboarded) {
    return (
      <View style={styles.container}>
        <OnboardingScreen onComplete={completeOnboarding} onOpenLegal={(doc) => nav.push({ name: 'legal', doc })} />
        {stack.map((r, i) =>
          r.name === 'legal' ? (
            <OverlayWrapper key={routeKey(r, i)} hidden={false}>
              <LegalScreen doc={r.doc} nav={nav} />
            </OverlayWrapper>
          ) : null,
        )}
        <StatusBar style="dark" />
      </View>
    );
  }

  const renderRoute = (r: Route) => {
    switch (r.name) {
      case 'customize':
        return <CustomizeScreen topic={r.topic} nav={nav} />;
      case 'generating':
        return <GeneratingScreen topic={r.topic} prefs={r.prefs} nav={nav} />;
      case 'player':
        return (
          <PlayerScreen
            courseId={r.courseId}
            startSection={r.sectionIndex}
            startLine={r.lineIndex}
            autoplay={r.autoplay}
            ts={r.ts}
            nav={nav}
          />
        );
      case 'outline':
        return <OutlineScreen courseId={r.courseId} nav={nav} />;
      case 'notes':
        return <NotesScreen courseId={r.courseId} nav={nav} />;
      case 'legal':
        return <LegalScreen doc={r.doc} nav={nav} />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.container}>
        {tab === 'home' && <HomeScreen nav={nav} />}
        {tab === 'library' && <LibraryScreen nav={nav} />}
        {tab === 'profile' && <ProfileScreen nav={nav} />}
        <TabBar active={tab} onChange={setTab} />
      </View>
      {stack.map((r, i) => (
        <OverlayWrapper key={routeKey(r, i)} hidden={i < stack.length - 1}>
          {renderRoute(r)}
        </OverlayWrapper>
      ))}
      <StatusBar style="dark" />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSans: InstrumentSans_400Regular,
    InstrumentSansMedium: InstrumentSans_500Medium,
    InstrumentSansSemiBold: InstrumentSans_600SemiBold,
    InstrumentSansBold: InstrumentSans_700Bold,
  });

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          {/* If fonts fail to load we still start with system fonts. */}
          <AppContent fontsLoaded={fontsLoaded || Boolean(fontError)} />
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
