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
    for (const [tab, text] of [['scales', 'Chords in this key'], ['chords', 'Modify chord'], ['tap', 'Tap the neck'], ['progressions', 'Add chords from']]) {
      await act(async () => { fireEvent.press(screen.getByTestId(`tab-${tab}`)); });
      await act(async () => { jest.advanceTimersByTime(500); });
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
    /* Home opens from the crest and Settings from the gear. */
    for (const [button, text] of [['Home', 'Current key'], ['Settings', 'Left-handed mode']]) {
      await act(async () => { fireEvent.press(screen.getAllByLabelText(button)[0]); });
      await act(async () => { jest.advanceTimersByTime(500); });
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
  }
  expect(screen.queryByTestId('tab-index')).toBeNull();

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
  expect(screen.getAllByLabelText('Am, 1 bar').length).toBe(1);

  /* With a chord selected, chords added on other pages go in after it, in order. */
  const adds = async (tab: string, label: string) => {
    await act(async () => { fireEvent.press(screen.getByTestId(`tab-${tab}`)); });
    await act(async () => { jest.advanceTimersByTime(500); });
    if (label) await press(label);
  };
  await adds('scales', 'Add C to progression');
  await adds('progressions', 'Am, 1 bar');
  await adds('scales', 'Add F to progression');
  expect(screen.getByText('F added after Am')).toBeTruthy();
  await press('Add G to progression');
  expect(screen.getByLabelText('Edit progression: Am, F, G, C')).toBeTruthy();

  /* The key's first chord is on show on Chords. The builder describes it and can change it. */
  await adds('chords', '');
  expect(screen.getAllByLabelText('Play Am').length).toBeGreaterThan(0);
  expect(screen.getByLabelText('Quality: Minor')).toBeTruthy();
  await press('7th: None');
  await act(async () => { fireEvent.press(screen.getByText('maj7')); });
  expect(screen.getAllByLabelText('Play Am(maj7)').length).toBeGreaterThan(0);

  /* The tempo is typed: it counts once it can be played, and is kept in range. */
  await adds('progressions', '');
  const tempo = () => screen.getByLabelText('Tempo in beats per minute');
  for (const [typed, shown] of [['120', '120'], ['999', '240'], ['7', '40'], ['', '40']]) {
    await act(async () => { fireEvent(tempo(), 'focus'); });
    await act(async () => { fireEvent.changeText(tempo(), typed); });
    await act(async () => { fireEvent(tempo(), 'blur'); });
    expect(tempo().props.value).toBe(shown);
  }

  /* Deleting the only progression empties the saved list. */
  await adds('progressions', '');
  await act(async () => { fireEvent.press(screen.getByText('Saved progressions (1)')); });
  await press('Delete My progression');
  await act(async () => { fireEvent.press(screen.getByText('Cancel')); });
  expect(screen.getByText('Saved progressions (1)')).toBeTruthy();
  await press('Delete My progression');
  await press('Yes, delete My progression');
  expect(screen.getByText('My progression deleted')).toBeTruthy();
  expect(screen.getByText('Saved progressions (0)')).toBeTruthy();
}, 120000); // slow on the CI Mac runner
