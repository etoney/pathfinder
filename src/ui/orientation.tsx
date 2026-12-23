/** The app is upright, except that pages with a neck (Scales, Dictionary) may turn sideways to show all of it. */
import { usePathname } from 'expo-router';
import { OrientationLock, lockAsync } from 'expo-screen-orientation';
import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';

const NECK_PAGES = ['/scales', '/dictionary'];
const lock = (to: OrientationLock) => { lockAsync(to).catch(() => { /* browsers can't lock */ }); };

/** Render once, inside the router. */
export function OrientationGate() {
  const path = usePathname();
  const turns = NECK_PAGES.includes(path);
  useEffect(() => lock(turns ? OrientationLock.DEFAULT : OrientationLock.PORTRAIT_UP), [turns, path]);
  return null;
}

export function useLandscape() {
  const { width, height } = useWindowDimensions();
  return width > height;
}

/** For the Full neck button: works even when the phone's own rotation lock is on. */
export const turnSideways = () => lock(OrientationLock.LANDSCAPE);
/** Stays upright until another page opens, so closing the full neck isn't undone by how the phone is held. */
export const turnUpright = () => lock(OrientationLock.PORTRAIT_UP);
