import AsyncStorage from '@react-native-async-storage/async-storage';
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

const settle = () => act(async () => { jest.advanceTimersByTime(500); });
const press = async (text: string) => { await act(async () => { fireEvent.press(screen.getByText(text)); }); await settle(); };
const key = async () => {
  const { root, scale } = JSON.parse((await AsyncStorage.getItem('pathfinder.state.v1'))!).settings;
  return [root, scale];
};
const item = (id: string, name: string, root: number, ints: number[]) => ({ id, name, num: '', root, ints, pos: [], bars: 1 });

it('lists the keys that fit the chart and switches to the one tapped', async () => {
  jest.useFakeTimers();
  const progression = [item('a', 'C', 0, [0, 4, 7]), item('b', 'F', 5, [0, 4, 7]), item('c', 'G', 7, [0, 4, 7])];
  const song = { id: 's', title: 'Tune', bpm: 92, timeSig: '4/4', progression };
  await AsyncStorage.setItem('pathfinder.state.v1', JSON.stringify({ library: { songs: [song], current: 's' } }));
  await renderRouter(path.resolve(__dirname, '../app'), { initialUrl: '/charts' });
  await act(async () => { jest.advanceTimersByTime(2000); });

  /* The app starts in A minor. */
  await press('Find the key');
  expect(screen.getByLabelText('A Minor (Aeolian). All 3 chords fit').props.accessibilityState).toEqual({ selected: true });
  await press('C Major (Ionian)');
  expect(screen.queryByText('Keys that fit')).toBeNull();
  expect(await key()).toEqual([0, 0]);
  await press('Undo');
  expect(await key()).toEqual([9, 5]);

  await press('Clear');
  await press('Find the key');
  expect(screen.queryByText('Keys that fit')).toBeNull();
  expect(screen.getByText('Add a chord first.')).toBeTruthy();
}, 120000);
