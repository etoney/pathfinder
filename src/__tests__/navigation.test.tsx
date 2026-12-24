import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import path from 'path';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-font', () => ({ useFonts: () => [true, null], isLoaded: () => true, loadAsync: jest.fn() }));
jest.mock('expo-audio', () => ({ createAudioPlayer: () => ({ play() {}, pause() {}, remove() {}, loop: false, currentTime: 0 }), setAudioModeAsync: async () => {} }));
jest.mock('expo-file-system', () => ({ File: class { uri = 'file:///x'; write() {} }, Paths: { cache: '/cache' } }));
jest.mock('expo-screen-orientation', () => ({ lockAsync: async () => {}, OrientationLock: {} }));
jest.mock('../audio/samples', () => ({ SR: 32000, recordedNote: () => null, loadRecordings: async () => {} }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: jest.fn() }));

/* Switching between every tab several times must not throw (TestFlight build 2 crashed doing this). */
it('switches between all pages without errors', async () => {
  jest.useFakeTimers();
  await renderRouter(path.resolve(__dirname, '../app'), { initialUrl: '/' });
  await act(async () => { jest.advanceTimersByTime(2000); });
  for (let round = 0; round < 3; round++) {
    for (const [tab, text] of [['scales', 'Chords in this key'], ['chords', 'Chord type'], ['dictionary', 'Name a chord on the neck'], ['more', 'Left-handed mode'], ['index', 'Current key']]) {
      await act(async () => { fireEvent.press(screen.getByTestId(`tab-${tab}`)); });
      await act(async () => { jest.advanceTimersByTime(500); });
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
  }
  expect(screen.getByTestId('tab-index')).toBeTruthy();

  /* Adding a chord says so, shows the progression bar, and can be undone. */
  const press = async (label: string) => {
    await act(async () => { fireEvent.press(screen.getAllByLabelText(label)[0]); });
    await act(async () => { jest.advanceTimersByTime(500); });
  };
  await act(async () => { fireEvent.press(screen.getByTestId('tab-scales')); });
  await act(async () => { jest.advanceTimersByTime(500); });
  await press('Add Am to progression');
  expect(screen.getByText('Am added')).toBeTruthy();
  expect(screen.getByLabelText('Play the progression')).toBeTruthy();
  await act(async () => { fireEvent.press(screen.getByText('Undo')); });
  expect(screen.queryByLabelText('Play the progression')).toBeNull();

  /* Clear can be undone too. */
  await press('Add Am to progression');
  await press('Edit progression: Am');
  await press('Clear');
  expect(screen.getByText('Progression cleared')).toBeTruthy();
  await act(async () => { fireEvent.press(screen.getByText('Undo')); });
  expect(screen.getByLabelText('Edit progression: Am')).toBeTruthy();
}, 120000); // slow on the CI Mac runner
