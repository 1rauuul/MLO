import { fireEvent, render, waitFor } from '@testing-library/react-native';

import ModulesScreen from '@/features/modules/view/ModulesScreen';
import { initials } from '@/features/auth/viewmodel/auth.logic';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
const mockRefreshCatalog = jest.fn(async () => {});
const mockRefreshLibrary = jest.fn(async () => {});
const mockSelectCourse = jest.fn(async () => {});

let mockCatalog: Record<string, unknown> = {};
let mockLibrary: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate, back: jest.fn() }),
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({}),
}));
jest.mock('@/features/auth/viewmodel/useAuth', () => ({
  useAuth: () => ({
    account: { displayName: 'Valentina Ríos', username: 'valentina' },
    logout: jest.fn(),
    resetProgress: jest.fn(),
  }),
}));
jest.mock('@/features/auth/viewmodel/useSession', () => ({
  useSession: () => ({
    location: { unitId: null, lessonId: null, lessonCode: null, section: null },
    resumeHref: null,
    clear: jest.fn(),
    record: jest.fn(),
  }),
}));
jest.mock('@/features/modules/viewmodel/useCatalog', () => ({ useCatalog: () => mockCatalog }));
jest.mock('@/features/modules/viewmodel/useCourseLibrary', () => ({
  useCourseLibrary: () => mockLibrary,
}));
jest.mock('@/shared/components/CourseIcon', () => {
  const { Text: MockText } = jest.requireActual('react-native') as typeof import('react-native');
  return {
    CourseIcon: ({ name }: { name?: string }) => <MockText>{`icon:${name ?? ''}`}</MockText>,
  };
});
jest.mock('@/shared/services/data/dataMode', () => ({ isHybrid: () => true }));
jest.mock('@/shared/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
jest.mock('@/shared/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      bg: '#fff', card: '#fff', line: '#ddd', warning: '#f90', success: '#0a0', danger: '#f00',
      muted: '#777', text: '#111', primary: '#00f', soft: '#eee', onPrimary: '#fff',
    },
    scale: 1,
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
    radius: { card: 12, control: 8, tile: 20, pill: 99 },
    fonts: { mono: 'monospace', sans: 'System' },
  }),
}));

const lessons = [
  {
    id: 'l1.1',
    unitId: 'u1',
    topicId: 't1',
    code: '1.1',
    title: 'Introducción a la ISW',
    eyebrow: '',
    body: '',
    codeSample: '',
    contextTitle: '',
    contextBody: '',
    synthesis: [],
    content: [],
    position: 0,
  },
  {
    id: 'l1.2',
    unitId: 'u1',
    topicId: 't1',
    code: '1.2',
    title: 'Desarrollo profesional',
    eyebrow: '',
    body: '',
    codeSample: '',
    contextTitle: '',
    contextBody: '',
    synthesis: [],
    content: [],
    position: 1,
  },
];

const baseCatalog = {
  units: [
    {
      id: 'u1',
      number: 1,
      title: 'Introducción',
      description: 'desc',
      difficulty: 'Fundamental',
      color: 'blue',
    },
  ],
  topics: [{ id: 't1', unitId: 'u1', title: 'Subtema A', summary: '', position: 0 }],
  lessonsByUnit: { u1: lessons },
  completionMap: { 'l1.1': true },
  isLoading: false,
  error: null,
  refresh: mockRefreshCatalog,
};

function makeCatalog(overrides: Record<string, unknown>) {
  mockCatalog = { ...baseCatalog, ...overrides };
}

const entries = [
  {
    catalogId: 'demo',
    title: 'Diseño de experiencias',
    description: 'Descripción larga del curso',
    icon: 'database',
    level: 'Fundamental',
    percent: 25,
    className: 'QA Fase 6',
    isActive: true,
    isBase: false,
  },
  {
    catalogId: 'base',
    title: 'Ingeniería de Software',
    level: 'Intermedio',
    percent: 0,
    className: null,
    isActive: false,
    isBase: true,
  },
];

function makeLibrary(overrides: Record<string, unknown>) {
  mockLibrary = {
    entries,
    activeCatalogId: 'demo',
    selectCourse: mockSelectCourse,
    refresh: mockRefreshLibrary,
    isLoading: false,
    error: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  makeCatalog({});
  makeLibrary({});
});

describe('ModulesScreen', () => {
  it('saluda al estudiante y lista sus cursos con grupo y nivel', () => {
    const { getByText, queryByText } = render(<ModulesScreen />);

    expect(getByText('Hola, Valentina Ríos')).toBeTruthy();
    expect(getByText('Mis cursos')).toBeTruthy();
    expect(queryByText('Tu biblioteca')).toBeNull();
    expect(queryByText('02')).toBeNull();
    expect(queryByText('Descripción larga del curso')).toBeNull();
    expect(getByText('icon:database')).toBeTruthy();
    expect(getByText(initials('Ingeniería de Software'))).toBeTruthy();
    expect(getByText('Diseño de experiencias')).toBeTruthy();
    expect(getByText('QA Fase 6')).toBeTruthy();
    expect(getByText('Nivel: Fundamental')).toBeTruthy();
    expect(getByText('Ingeniería de Software')).toBeTruthy();
    expect(getByText('Nivel: Intermedio')).toBeTruthy();
  });

  it('abre el curso seleccionado y lo marca como activo', async () => {
    const { getByLabelText } = render(<ModulesScreen />);

    fireEvent.press(
      getByLabelText('Curso Diseño de experiencias, QA Fase 6, Nivel Fundamental'),
    );

    expect(mockSelectCourse).toHaveBeenCalledWith('demo');
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/curso/[id]',
        params: { id: 'demo' },
      }),
    );
  });

  it('permite unirse a una clase desde la biblioteca', () => {
    const { getByLabelText } = render(<ModulesScreen />);

    fireEvent.press(getByLabelText('Unirme a una clase'));

    expect(mockPush).toHaveBeenCalledWith('/join-class');
  });

  it('continúa desde el hero hacia el subtema pendiente', () => {
    const { getByLabelText } = render(<ModulesScreen />);

    fireEvent.press(getByLabelText('Continuar unidad'));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/tema/[id]', params: { id: 't1' } });
  });

  it('muestra el error del catálogo sin ocultar la biblioteca', () => {
    makeCatalog({ units: [], error: 'No se pudo cargar el catálogo de unidades.' });

    const { getByText } = render(<ModulesScreen />);

    expect(getByText('No se pudo cargar')).toBeTruthy();
    expect(getByText('No se pudo cargar el catálogo de unidades.')).toBeTruthy();
    expect(getByText('Diseño de experiencias')).toBeTruthy();
  });

  it('muestra un estado vacío y permite reintentar cuando la cuenta no tiene cursos', () => {
    makeLibrary({ entries: [], activeCatalogId: '', isLoading: false });

    const { getByText, getByLabelText } = render(<ModulesScreen />);

    expect(getByText('Aún no tienes cursos')).toBeTruthy();
    expect(
      getByText('Pide a tu docente el código de la clase y únete desde aquí abajo.'),
    ).toBeTruthy();
    expect(getByLabelText('Unirme a una clase')).toBeTruthy();
    fireEvent.press(getByText('Reintentar'));
    expect(mockRefreshLibrary).toHaveBeenCalled();
  });

  it('muestra el error de carga de cursos', () => {
    makeLibrary({ entries: [], activeCatalogId: '', error: 'No se pudieron cargar los cursos.' });

    const { getByText } = render(<ModulesScreen />);

    expect(getByText('No se pudieron cargar los cursos')).toBeTruthy();
    expect(getByText('No se pudieron cargar los cursos.')).toBeTruthy();
  });
});
