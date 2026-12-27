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
const pressLabel = async (label: string) => { await act(async () => { fireEvent.press(screen.getByLabelText(label)); }); await settle(); };
const saved = async () => JSON.parse((await AsyncStorage.getItem('pathfinder.state.v1'))!).shapes;

/* The app starts in A minor on a six-string guitar. */
it('makes, saves, edits and deletes custom scale shapes', async () => {
  jest.useFakeTimers();
  await renderRouter(path.resolve(__dirname, '../app'), { initialUrl: '/' });
  await act(async () => { jest.advanceTimersByTime(2000); });
  await act(async () => { fireEvent.press(screen.getByTestId('tab-scales')); });
  await settle();
  expect(screen.queryByLabelText('String 6, fret 5')).toBeNull();

  expect(screen.getByLabelText('Scale notes: A, whole step, B, half step, C, whole step, D, whole step, E, half step, F, whole step, G, whole step, A')).toBeTruthy();

  /* Notes outside the scale can't be tapped in, and a second tap takes a note out. */
  await press('Custom');
  for (const at of ['6, fret 5', '6, fret 6', '6, fret 7', '6, fret 8', '6, fret 7']) await pressLabel(`String ${at}`);
  await press('Save shape');
  expect(await saved()).toMatchObject([{ name: 'Shape 1', root: 9, scale: 5, inst: 'g6', tuning: 0, cells: ['0:5', '0:8'] }]);
  expect(screen.getByLabelText('Shape 1, frets 5 to 8')).toBeTruthy();
  expect(screen.getByText('▶  Play shape')).toBeTruthy();

  /* A second one, with a name. Cancelling can be undone. */
  await press('+ New shape');
  await pressLabel('String 1, fret 12');
  await act(async () => { fireEvent.changeText(screen.getByLabelText('Shape name'), 'High lick'); });
  await press('Cancel');
  expect(screen.getByText('Shape not saved')).toBeTruthy();
  await press('Undo');
  await press('Save shape');
  expect((await saved()).map((x: { name: string }) => x.name)).toEqual(['Shape 1', 'High lick']);

  await pressLabel('Shape 1, frets 5 to 8');
  await press('Edit');
  await pressLabel('String 5, fret 7');
  await press('Save shape');
  expect((await saved())[0].cells).toEqual(['0:5', '0:8', '1:7']);

  /* Deleting asks first and can be undone. */
  await press('Delete');
  await pressLabel('Yes, delete Shape 1');
  expect((await saved()).map((x: { name: string }) => x.name)).toEqual(['High lick']);
  await press('Undo');
  expect((await saved()).map((x: { name: string }) => x.name)).toEqual(['Shape 1', 'High lick']);
}, 120000);
