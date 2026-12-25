/** Room for more than a phone: the web version in a computer or tablet window. The phone app never is. */
import { Platform, useWindowDimensions } from 'react-native';

const PAGE_PAD = 16;
const GAP = 8;
/** Widest that pages with a neck or a grid get, and pages that are one column of fields. */
const WIDE = 1120;
const COLUMN = 720;

export function useRoomy() {
  const { width, height } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 760 && height >= 480;
}

/** Goes on a page's content: centred and not too wide on a big window, nothing on a phone. */
export function usePageWidth(kind: 'wide' | 'column' = 'wide') {
  return useRoomy() ? { width: '100%' as const, maxWidth: kind === 'wide' ? WIDE : COLUMN, alignSelf: 'center' as const } : null;
}

/** Width between the page's side margins. */
export function useContentWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width, useRoomy() ? WIDE : 600) - PAGE_PAD * 2;
}

/** Width of one card when `count` of them share `width`. */
export const cardWidth = (width: number, count: number) => Math.floor((width - GAP * (count - 1)) / count);
