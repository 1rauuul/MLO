import { useCallback, useEffect, useState } from 'react';

import type { EvaluationResult } from '@/shared/model/entities';
import type { EvaluationResultPayload } from '@/features/evaluations/viewmodel/evaluation.logic';
import { useAuth } from '@/features/auth/viewmodel/useAuth';
import { useRepositories } from '@/shared/services/data/DataProvider';

export interface StoredEvaluationResult extends EvaluationResult {
  detail: EvaluationResultPayload | null;
}

function parseDetail(value: string): EvaluationResultPayload | null {
  try {
    const parsed = JSON.parse(value) as EvaluationResultPayload;
    if (parsed?.summary && Array.isArray(parsed.review)) {
      return parsed;
    }
  } catch {
    // Los intentos anteriores a v27 guardan '{}': se muestran sin detalle.
  }
  return null;
}

export function useEvaluationResult(id: number | null) {
  const { evaluations } = useRepositories();
  const { account } = useAuth();
  const [result, setResult] = useState<StoredEvaluationResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!account || id === null) {
      setResult(null);
      setIsLoading(false);
      return;
    }
    try {
      const row = await evaluations.selectEvaluationResultById(account.id, id);
      if (!row) {
        setResult(null);
        setError('No se encontró el intento.');
        return;
      }
      setResult({ ...row, detail: parseDetail(row.detail) });
      setError(null);
    } catch {
      setError('No se pudo cargar el intento.');
    } finally {
      setIsLoading(false);
    }
  }, [evaluations, account, id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { result, isLoading, error, refresh };
}
