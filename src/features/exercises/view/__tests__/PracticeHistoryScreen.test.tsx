import { fireEvent, render } from '@testing-library/react-native';

import PracticeHistoryScreen from '@/features/exercises/view/PracticeHistoryScreen';

const mockPush = jest.fn();
const mockDismissTo = jest.fn();
const mockBack = jest.fn();
let mockHistory: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ lesson: 'lesson-1' }),
  useRouter: () => ({ push: mockPush, dismissTo: mockDismissTo, back: mockBack }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/modules/viewmodel/useLessonContent', () => ({
  useLessonContent: () => ({
    lesson: { id: 'lesson-1', topicId: 'topic-1', code: '1.1.1', title: 'Lección' },
  }),
}));
jest.mock('@/features/classes/viewmodel/useActiveGroup', () => ({
  useLessonCatalogId: () => 'base',
}));
jest.mock('@/features/exercises/viewmodel/usePracticeResults', () => ({
  usePracticeHistory: () => mockHistory,
}));
jest.mock('@/shared/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
jest.mock('@/shared/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      bg: '#fff', card: '#fff', line: '#ddd', warning: '#f90', success: '#0a0', danger: '#f00',
      muted: '#777', text: '#111', primary: '#00f', soft: '#eee', onPrimary: '#fff',
    },
    scale: 1,
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 },
    radius: { card: 12, control: 8, pill: 99, tile: 20 },
    fonts: { mono: 'monospace', sans: 'System' },
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockHistory = {
    results: [
      {
        id: 12,
        lessonId: 'lesson-1',
        score: 41,
        correctCount: 4.1,
        totalCount: 10,
        createdAt: '2026-12-01T10:30:00.000Z',
      },
    ],
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  };
});

it('muestra los intentos del subtema y abre su detalle', () => {
  const { getByLabelText, getByText, getAllByText, queryByText } = render(
    <PracticeHistoryScreen />,
  );

  expect(getAllByText('Ejercicios')).toHaveLength(2);
  expect(queryByText('Práctica')).toBeNull();
  expect(queryByText('Tus intentos')).toBeNull();
  expect(getByText('41%')).toBeTruthy();
  expect(getByText('Calificación intento 1')).toBeTruthy();
  expect(getByText(/\d{1,2}\/\d{1,2}\/2026/)).toBeTruthy();
  expect(queryByText(/puntos/)).toBeNull();

  fireEvent.press(getByLabelText(/Abrir calificación del intento 1/));

  expect(mockPush).toHaveBeenCalledWith('/ejercicios/resultado/12');
});

it('numera los intentos con el más reciente como el mayor', () => {
  mockHistory = {
    results: [
      {
        id: 13,
        lessonId: 'lesson-1',
        score: 70,
        correctCount: 7,
        totalCount: 10,
        createdAt: '2026-12-02T10:00:00.000Z',
      },
      {
        id: 12,
        lessonId: 'lesson-1',
        score: 41,
        correctCount: 4.1,
        totalCount: 10,
        createdAt: '2026-12-01T10:30:00.000Z',
      },
    ],
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  };

  const { getByText } = render(<PracticeHistoryScreen />);

  expect(getByText('Calificación intento 2')).toBeTruthy();
  expect(getByText('Calificación intento 1')).toBeTruthy();
});

it('inicia una nueva ronda', () => {
  const { getByRole } = render(<PracticeHistoryScreen />);

  fireEvent.press(getByRole('button', { name: 'Nueva ronda' }));

  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/ejercicios',
    params: { lesson: 'lesson-1' },
  });
});

it('muestra el vacío cuando no hay intentos', () => {
  mockHistory = {
    results: [],
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  };

  const { getByText } = render(<PracticeHistoryScreen />);

  expect(getByText('Sin intentos todavía')).toBeTruthy();
});
