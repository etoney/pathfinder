import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as ScreenOrientation from 'expo-screen-orientation';
import path from 'path';
import { Dimensions, StyleSheet } from 'react-native';
import { roomyNeck } from '../components/Fretboard';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-font', () => ({ useFonts: () => [true, null], isLoaded: () => true, loadAsync: jest.fn() }));
jest.mock('expo-audio', () => ({ createAudioPlayer: () => ({ play() {}, pause() {}, remove() {}, loop: false, currentTime: 0 }), setAudioModeAsync: async () => {} }));
jest.mock('expo-file-system', () => ({ File: class { uri = 'file:///x'; write() {} }, Paths: { cache: '/cache' } }));
jest.mock('expo-screen-orientation', () => ({ lockAsync: jest.fn(async () => {}), OrientationLock: { DEFAULT: 0, ALL: 1, PORTRAIT_UP: 3, LANDSCAPE: 5 } }));
jest.mock('../audio/samples', () => ({ SR: 32000, recordedNote: () => null, loadRecordings: async () => {} }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: jest.fn() }));
jest.mock('../ui/layout', () => {
  const { Platform } = require('react-native');
  Object.defineProperty(Platform, 'isPad', { get: () => true });
  return jest.requireActual('../ui/layout');
});

const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });
const resize = (width: number, height: number) => act(async () => {
  const size = { width, height, scale: 2, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
});
const open = async (tab: string) => {
  await act(async () => { fireEvent.press(screen.getByTestId(`tab-${tab}`)); });
  await wait(500);
};

it('keeps the pages, tabs and rotation on an iPad, whatever the window', async () => {
  jest.useFakeTimers();
  await renderRouter(path.resolve(__dirname, '../app'), { initialUrl: '/' });
  await wait(2000);
  /* iPad mini and iPad upright, sideways, then half of a split screen. */
  for (const [w, h] of [[744, 1133], [820, 1180], [1180, 820], [590, 820]]) {
    await resize(w, h);
    for (const [tab, text] of [['scales', 'Chords in this key'], ['chords', 'Modify chord'], ['tap', 'Tap the neck'], ['charts', 'Add chords from']]) {
      await open(tab);
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
      /* Sideways is a normal page here, never the phone's full neck. */
      expect(screen.queryByLabelText('Close the full neck')).toBeNull();
      expect(screen.queryByText('⤢  Full neck')).toBeNull();
    }
  }
  const locks = (ScreenOrientation.lockAsync as jest.Mock).mock.calls.map((c) => c[0]);
  expect(new Set(locks)).toEqual(new Set([ScreenOrientation.OrientationLock.ALL]));

  /* The big layout has the tabs together in the middle; the narrow one spreads them like a phone. */
  const tabMax = () => StyleSheet.flatten(screen.getByTestId('tab-scales').props.style).maxWidth;
  expect(tabMax()).toBeUndefined();
  await resize(820, 1180);
  expect(tabMax()).toBe(140);

  /* Home: the tiles are never put in wrapping rows, which iPads squeezed into one row of unreadable columns in build 28. */
  await act(async () => { fireEvent.press(screen.getAllByLabelText('Home')[0]); });
  await wait(500);
  for (const [w, h] of [[744, 1133], [1180, 820]]) {
    await resize(w, h);
    let view = screen.getByText('Build, play and share your chord charts').parent;
    for (; view; view = view.parent) expect(StyleSheet.flatten(view.props.style)?.flexWrap).toBeUndefined();
  }

  await act(async () => { fireEvent.press(screen.getAllByLabelText('Settings')[0]); });
  await wait(500);
  expect(screen.getByText('Left-handed mode')).toBeTruthy();
  expect(screen.queryByText('Haptics')).toBeNull();
}, 120000);

/* Page widths of an iPad mini, 11-inch and 13-inch, upright and sideways. Build 28 squeezed upright frets narrower than the string rows. */
it.each([[710, true], [786, true], [990, true], [1099, false], [1086, false], [1086, true]])('keeps frets wider than the string spacing at %i points', (width, tall) => {
  const { fretW, rowH } = roomyNeck(width, tall);
  expect(fretW / rowH).toBeGreaterThan(1.4);
  expect(rowH).toBeGreaterThanOrEqual(35);
});
