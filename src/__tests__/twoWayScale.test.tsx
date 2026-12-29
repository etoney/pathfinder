import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import path from 'path';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-font', () => ({ useFonts: () => [true, null], isLoaded: () => true, loadAsync: jest.fn() }));
jest.mock('expo-audio', () => ({ createAudioPlayer: () => ({ play() {}, pause() {}, remove() {}, loop: false, currentTime: 0 }), setAudioModeAsync: async () => {} }));
jest.mock('expo-file-system', () => ({ File: class { uri = 'file:///x'; write() {} }, Paths: { cache: '/cache' } }));
jest.mock('expo-screen-orientation', () => ({ lockAsync: async () => {}, OrientationLock: {} }));
const mockRun = jest.fn();
jest.mock('../audio/sound', () => ({ ...jest.requireActual('../audio/sound'), playRun: (notes: number[]) => mockRun(notes) }));
jest.mock('../audio/samples', () => ({ SR: 32000, recordedNote: () => null, loadRecordings: async () => {} }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: jest.fn() }));

const settle = () => act(async () => { jest.advanceTimersByTime(500); });
const press = async (text: string) => { await act(async () => { fireEvent.press(screen.getByText(text)); }); await settle(); };
const pressLabel = async (label: string) => { await act(async () => { fireEvent.press(screen.getByLabelText(label)); }); await settle(); };
const UP = 'Scale notes: A, whole step, B, half step, C, whole step, D, whole step, E, whole step, F#, whole step, G#, half step, A';
const DOWN = 'Scale notes going down: A, whole step, G, whole step, F, half step, E, whole step, D, whole step, C, half step, B, whole step, A';

/* The app starts in A minor on a six-string guitar. */
it('shows and plays the classical melodic minor both ways', async () => {
  jest.useFakeTimers();
  await renderRouter(path.resolve(__dirname, '../app'), { initialUrl: '/' });
  await act(async () => { jest.advanceTimersByTime(2000); });
  await act(async () => { fireEvent.press(screen.getByTestId('tab-scales')); });
  await settle();
  expect(screen.queryByText('↓ Descending')).toBeNull();

  await pressLabel('Key: A Minor (Aeolian). Change key and scale');
  await press('Melodic minor (modern)');
  expect(screen.queryByText('↓ Descending')).toBeNull();
  await press('Melodic minor (classical)');
  await press('Done');

  /* Both forms show at once. Play goes up in one and down in the other. */
  expect(screen.getByLabelText(UP)).toBeTruthy();
  expect(screen.getByLabelText(DOWN)).toBeTruthy();
  await press('▶  Play scale');
  expect(mockRun).toHaveBeenLastCalledWith([45, 47, 48, 50, 52, 54, 56, 57, 55, 53, 52, 50, 48, 47, 45]);

  /* A custom shape takes notes of either form: F and F#, but not A#. */
  await press('Custom');
  for (const fret of [1, 2, 6]) await pressLabel(`String 6, fret ${fret}`);
  await press('Save shape');
  await press('▶  Play shape');
  expect(mockRun).toHaveBeenLastCalledWith([42, 41]);

  /* The chords of the way down open as they are named here: G, not the G#dim of the way up. */
  await press('G');
  expect(screen.getAllByLabelText('Play G').length).toBeGreaterThan(0);
}, 120000);
