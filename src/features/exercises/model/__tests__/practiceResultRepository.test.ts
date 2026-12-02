import type { SQLiteDatabase } from 'expo-sqlite';

import {
  insertPracticeResult,
  selectPracticeResultById,
  selectPracticeResultsByLesson,
} from '@/features/exercises/model/practiceResultRepository';

function makeDb(overrides: Record<string, jest.Mock> = {}) {
  const calls = {
    runAsync: jest.fn(async () => ({ changes: 1, lastInsertRowId: 12 })),
    getAllAsync: jest.fn(async () => []),
    getFirstAsync: jest.fn(async () => null),
    ...overrides,
  };
  return { db: calls as unknown as SQLiteDatabase, calls };
}

const row = {
  id: 12,
  lesson_id: 'lesson-1',
  score: 41,
  correct_count: 4.1,
  total_count: 10,
  detail: '{"summary":{}}',
  created_at: '2026-12-01',
};

describe('practiceResultRepository', () => {
  it('inserta el resultado con el detalle serializado', async () => {
    const { db, calls } = makeDb();

    const id = await insertPracticeResult(
      db,
      7,
      'lesson-1',
      41,
      4.1,
      10,
      '{"summary":{}}',
    );

    expect(id).toBe(12);
    expect(calls.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO practice_results'),
      7,
      'lesson-1',
      41,
      4.1,
      10,
      '{"summary":{}}',
      expect.any(String),
    );
  });

  it('lista los sorteos de una lección del más reciente al más viejo', async () => {
    const { db, calls } = makeDb({
      getAllAsync: jest.fn(async () => [
        { ...row, id: 13, score: 62 },
        row,
      ]),
    });

    const results = await selectPracticeResultsByLesson(db, 7, 'lesson-1');

    expect(calls.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining('ORDER BY id DESC'),
      7,
      'lesson-1',
    );
    expect(results[0]).toEqual({
      id: 13,
      lessonId: 'lesson-1',
      score: 62,
      correctCount: 4.1,
      totalCount: 10,
      createdAt: '2026-12-01',
    });
  });

  it('carga el detalle de una vuelta', async () => {
    const { db, calls } = makeDb({
      getFirstAsync: jest.fn(async () => row),
    });

    const result = await selectPracticeResultById(db, 7, 12);

    expect(calls.getFirstAsync).toHaveBeenCalledWith(
      expect.stringContaining('WHERE account_id = ? AND id = ?'),
      7,
      12,
    );
    expect(result?.detail).toBe('{"summary":{}}');
    expect(result?.score).toBe(41);
  });

  it('devuelve null si la vuelta no existe', async () => {
    const { db } = makeDb();

    await expect(selectPracticeResultById(db, 7, 99)).resolves.toBeNull();
  });
});
