import { topicCodeOf } from '@/shared/utils/lessonCode';

describe('topicCodeOf', () => {
  it('quita el número de lección de un código de tres niveles', () => {
    expect(topicCodeOf('1.1.1')).toBe('1.1');
    expect(topicCodeOf('1.1.3')).toBe('1.1');
    expect(topicCodeOf('2.3.10')).toBe('2.3');
  });

  it('conserva los códigos antiguos de dos niveles', () => {
    expect(topicCodeOf('1.1')).toBe('1.1');
    expect(topicCodeOf('G1.1')).toBe('G1.1');
  });

  it('conserva un código sin separadores', () => {
    expect(topicCodeOf('sin-puntos')).toBe('sin-puntos');
    expect(topicCodeOf('')).toBe('');
  });
});
