import { fireEvent, render } from '@testing-library/react-native';

import PracticeResultScreen from '@/features/exercises/view/PracticeResultScreen';

const mockPush = jest.fn();
const mockDismissTo = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: '12' }),
  useRouter: () => ({ push: mockPush, dismissTo: mockDismissTo, back: mockBack }),
}));
jest.mock('@/features/exercises/viewmodel/usePracticeResults', () => ({
  usePracticeResult: () => ({
    result: {
      id: 12,
      lessonId: 'lesson-1',
      score: 75,
      correctCount: 1.5,
      totalCount: 2,
      createdAt: '2026-12-01T10:30:00.000Z',
      detail: {
        summary: {
          total: 2,
          correct: 1.5,
          accuracy: 0.75,
          byType: { fill: { total: 2, correct: 1.5 } },
          byTopic: {},
          byQuestion: [
            { exerciseId: 'e1', index: 0, type: 'fill', correct: 1, total: 1 },
            { exerciseId: 'e2', index: 1, type: 'fill', correct: 0.5, total: 1 },
          ],
        },
        review: [
          {
            questionId: 'e1',
            prompt: 'Completa A',
            type: 'fill',
            correct: true,
            solution: 'A',
            explanation: 'Porque sí',
            response: 'A',
          },
        ],
      },
    },
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  }),
}));
jest.mock('@/features/modules/viewmodel/useLessonContent', () => ({
  useLessonContent: () => ({
    lesson: { id: 'lesson-1', topicId: 'topic-1', code: '1.1.1', title: 'Lección' },
  }),
}));
jest.mock('@/features/classes/viewmodel/useActiveGroup', () => ({
  useLessonCatalogId: () => 'base',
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
});

it('muestra el resumen, el desglose por ejercicio y las respuestas', () => {
  const { getByRole, getByText, queryByRole, queryByText } = render(<PracticeResultScreen />);

  expect(getByText('Ejercicios finalizados')).toBeTruthy();
  expect(getByText('Puntaje de ejercicios')).toBeTruthy();
  expect(getByRole('button', { name: 'Repasar la lección' })).toBeTruthy();
  expect(getByRole('button', { name: 'Ir a la evaluación' })).toBeTruthy();
  expect(queryByRole('button', { name: 'Ver historial' })).toBeNull();
  expect(queryByRole('button', { name: 'Volver al subtema' })).toBeNull();
  expect(queryByText('Ejercicio 1')).toBeNull();

  fireEvent.press(getByRole('button', { name: /Completa/ }));
  expect(getByText('Ejercicio 1')).toBeTruthy();
  expect(getByText('1 de 1')).toBeTruthy();

  fireEvent.press(getByRole('button', { name: 'Revisar respuestas' }));
  expect(getByText('Completa A')).toBeTruthy();
  expect(getByText('Ejercicio 1 · Correcto')).toBeTruthy();
});

it('vuelve al historial del subtema', () => {
  const { getByRole } = render(<PracticeResultScreen />);

  fireEvent.press(getByRole('button', { name: 'Volver' }));

  expect(mockDismissTo).toHaveBeenCalledWith('/ejercicios/historial?lesson=lesson-1');
});
