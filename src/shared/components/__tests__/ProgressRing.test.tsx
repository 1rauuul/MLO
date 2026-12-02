import { render } from '@testing-library/react-native';
import { Circle } from 'react-native-svg';

import { ProgressRing } from '@/shared/components/ProgressRing';

jest.mock('@/shared/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      line: '#ddd',
      text: '#111',
      muted: '#777',
      primary: '#00f',
      success: '#0a0',
    },
    fonts: { sans: 'System', mono: 'monospace' },
    scale: 1,
  }),
}));

it('usa el grosor indicado para el arco de progreso', () => {
  const { UNSAFE_getAllByType } = render(
    <ProgressRing value={50} size={148} label="50%" strokeWidth={5} />,
  );

  const circles = UNSAFE_getAllByType(Circle);
  expect(circles[1]?.props.strokeWidth).toBe(5);
});
