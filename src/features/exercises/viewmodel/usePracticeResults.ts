import { useCallback, useEffect, useState } from 'react';

import type { PracticeResult } from '@/shared/model/entities';
import { useAuth } from '@/features/auth/viewmodel/useAuth';
import type { AnswerFeedback } from '@/features/evaluations/viewmodel/evaluation.logic';
import type { PracticeSummary } from '@/features/exercises/viewmodel/usePracticeEngine';
import { useRepositories } from '@/shared/services/data/DataProvider';

export interface PracticeResultPayload {
  summary: PracticeSummary;
  review: AnswerFeedback[];
}

export interface StoredPracticeResult extends PracticeResult {
  detail: PracticeResultPayload;
}

export function useRecordPracticeResult(): (
  lessonId: string,
  summary: PracticeSummary,
  review: AnswerFeedback[],
) => Promise<void> {
  const { practiceResults } = useRepositories();
  const { account } = useAuth();

  return useCallback(
    async (lessonId, summary, review) => {
      if (!account) {
        return;
      }
      const detail: PracticeResultPayload = { summary, review };
      await practiceResults.insert(
        account.id,
        lessonId,
        Math.round(summary.accuracy * 100),
        summary.correct,
        summary.total,
        JSON.stringify(detail),
      );
    },
    [practiceResults, account],
  );
}

export function usePracticeHistory(lessonId: string | null) {
  const { practiceResults } = useRepositories();
  const { account } = useAuth();
  const [results, setResults] = useState<PracticeResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!account || !lessonId) {
      setResults([]);
      setIsLoading(false);
      return;
    }
    try {
      setResults(await practiceResults.selectByLesson(account.id, lessonId));
      setError(null);
    } catch {
      setError('No se pudo cargar el historial.');
    } finally {
      setIsLoading(false);
    }
  }, [practiceResults, account, lessonId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { results, isLoading, error, refresh };
}

export function usePracticeResult(id: number | null) {
  const { practiceResults } = useRepositories();
  const { account } = useAuth();
  const [result, setResult] = useState<StoredPracticeResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!account || id === null) {
      setResult(null);
      setIsLoading(false);
      return;
    }
    try {
      const row = await practiceResults.selectById(account.id, id);
      if (!row) {
        setResult(null);
        setError('No se encontró el intento.');
        return;
      }
      const parsed = JSON.parse(row.detail) as PracticeResultPayload;
      if (!parsed?.summary || !Array.isArray(parsed.review)) {
        throw new Error('Detalle inválido');
      }
      setResult({ ...row, detail: parsed });
      setError(null);
    } catch {
      setError('No se pudo cargar el intento.');
    } finally {
      setIsLoading(false);
    }
  }, [practiceResults, account, id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { result, isLoading, error, refresh };
}
