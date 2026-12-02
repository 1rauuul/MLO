import { fireEvent, render } from '@testing-library/react-native';

import EvaluationResultScreen from '@/features/evaluations/view/EvaluationResultScreen';

const mockBack = jest.fn();
let mockResult: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: '12' }),
  useRouter: () => ({ back: mockBack }),
}));
jest.mock('@/features/evaluations/viewmodel/useEvaluationResults', () => ({
  useEvaluationResult: () => mockResult,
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
  mockResult = {
    result: {
      id: 12,
      evaluationId: 'eval-1',
      score: 50,
      correctCount: 1,
      totalCount: 2,
      createdAt: '2026-12-01T10:30:00.000Z',
      detail: {
        summary: {
          total: 2,
          correct: 1,
          accuracy: 0.5,
          byType: { mcq: { total: 2, correct: 1 } },
        },
        review: [
          {
            questionId: 'q1',
            prompt: 'Reactivo acertado',
            type: 'mcq',
            correct: true,
            solution: 'a',
            explanation: 'Explica el acierto',
            response: 'a',
          },
          {
            questionId: 'q2',
            prompt: 'Reactivo errado',
            type: 'mcq',
            correct: false,
            solution: 'b',
            explanation: 'Explica el error',
            response: 'a',
          },
        ],
      },
    },
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  };
});

it('muestra el resultado guardado con desglose y respuestas', () => {
  const { getByRole, getByText, queryByText } = render(<EvaluationResultScreen />);

  expect(getByText('Evaluación finalizada')).toBeTruthy();
  expect(getByText('1 de 2 reactivos correctos')).toBeTruthy();
  expect(queryByText('Reactivo 1')).toBeNull();

  fireEvent.press(getByRole('button', { name: /Opción múltiple/ }));

  expect(getByText('Reactivo 1')).toBeTruthy();
  expect(getByText('Correcto')).toBeTruthy();
  expect(getByText('Por revisar')).toBeTruthy();

  fireEvent.press(getByRole('button', { name: 'Revisar respuestas' }));

  expect(getByText('Reactivo acertado')).toBeTruthy();

  fireEvent.press(getByRole('button', { name: 'Reactivo 1: Reactivo acertado' }));
  expect(getByText('Respuesta correcta')).toBeTruthy();

  fireEvent.press(getByRole('button', { name: 'Reactivo 2: Reactivo errado' }));
  expect(getByText('Explica el error')).toBeTruthy();
});

it('muestra solo el puntaje cuando el intento no guardó detalle', () => {
  mockResult = {
    result: {
      id: 12,
      evaluationId: 'eval-1',
      score: 40,
      correctCount: 2,
      totalCount: 5,
      createdAt: '2026-12-01T10:30:00.000Z',
      detail: null,
    },
    isLoading: false,
    error: null,
    refresh: jest.fn(),
  };

  const { getByText, queryByRole } = render(<EvaluationResultScreen />);

  expect(getByText('Evaluación finalizada')).toBeTruthy();
  expect(getByText('2 de 5 reactivos correctos')).toBeTruthy();
  expect(getByText('Sin detalle de respuestas')).toBeTruthy();
  expect(queryByRole('button', { name: 'Revisar respuestas' })).toBeNull();
});
