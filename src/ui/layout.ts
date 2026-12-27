/** Room for more than a phone: an iPad, or the web version in a computer or tablet window. A phone never has it. */
import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PAGE_PAD = 16;
const GAP = 8;
/** Widest that pages with a neck or a grid get, and pages that are one column of fields. */
const WIDE = 1120;
const COLUMN = 720;

/** The app on an iPad. Its window can be any size: iPads show apps side by side and let people resize them. */
export const isPad = Platform.OS === 'ios' && Platform.isPad;

/** Height of the iPad's status bar, with the clock and, in a window, the window buttons. */
const PAD_STATUS_BAR = 32;

/** Room to leave at the top of a page. iPads can report none although the status bar is there (build 28 did). */
export function useTopInset() {
  const { top } = useSafeAreaInsets();
  return isPad ? Math.max(top, PAD_STATUS_BAR) : top;
}

/** Narrowest window that gets the big layouts. An iPad mini held upright is 744 wide. */
const ROOMY_WIDTH = 700;

export function useRoomy() {
  const { width, height } = useWindowDimensions();
  return (isPad || Platform.OS === 'web') && width >= ROOMY_WIDTH && height >= 480;
}

/** Roomy with height to spare, like an iPad held upright: things can also be bigger. */
export function useTall() {
  const { height } = useWindowDimensions();
  return useRoomy() && height >= 1000;
}

/** Goes on a page's content: centred and not too wide on a big window, nothing on a phone. */
export function usePageWidth(kind: 'wide' | 'column' = 'wide') {
  return useRoomy() ? { width: '100%' as const, maxWidth: kind === 'wide' ? WIDE : COLUMN, alignSelf: 'center' as const } : null;
}

/** Width between the page's side margins. */
export function useContentWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width, useRoomy() ? WIDE : isPad ? ROOMY_WIDTH : 600) - PAGE_PAD * 2;
}

/** Width of one card when `count` of them share `width`. */
export const cardWidth = (width: number, count: number) => Math.floor((width - GAP * (count - 1)) / count);
