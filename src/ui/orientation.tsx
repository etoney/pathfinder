/** On a phone the app is upright, except that pages with a neck (Scales, Tap) may turn sideways to show all of it. An iPad turns freely. */
import { router, usePathname } from 'expo-router';
import { OrientationLock, lockAsync } from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { isPad, useRoomy } from './layout';

const web = Platform.OS === 'web';
const NECK_PAGES = ['/scales', '/tap'];
const lock = (to: OrientationLock) => { if (!web) lockAsync(to).catch(() => {}); };

/** Render once, inside the router. */
export function OrientationGate() {
  const path = usePathname();
  const turns = NECK_PAGES.includes(path);
  /* ALL also lifts the upright start set in app.json. */
  useEffect(() => lock(isPad ? OrientationLock.ALL : turns ? OrientationLock.DEFAULT : OrientationLock.PORTRAIT_UP), [turns, path]);
  return null;
}

/** A phone held sideways. An iPad never counts: its pages fit both ways. In a browser a wide window alone doesn't count: a computer has room for the whole page. */
export function useLandscape() {
  const { width, height } = useWindowDimensions();
  const roomy = useRoomy();
  return !isPad && width > height && (!web || (!roomy && height < 480));
}

/** The full neck is on show and takes the whole screen. */
export function useFullNeck() {
  const path = usePathname();
  return useLandscape() && NECK_PAGES.includes(path);
}

/** For the Full neck button: works even when the phone's own rotation lock is on. Browsers can't turn the phone. */
export const canTurn = !web;
export const turnSideways = () => lock(OrientationLock.LANDSCAPE);
/** Stays upright until another page opens, so closing the full neck isn't undone by how the phone is held. */
export const turnUpright = () => (web ? router.navigate('/') : lock(OrientationLock.PORTRAIT_UP));
