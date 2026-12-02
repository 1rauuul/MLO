import type { EvaluationSummary } from '@/features/evaluations/model/evaluationRepository';
import { useAuth } from '@/features/auth/viewmodel/useAuth';
import { useCourses } from '@/features/modules/viewmodel/useCourses';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import { useRepositories } from '@/shared/services/data/DataProvider';

interface EvaluationsCatalogResult {
  summaries: EvaluationSummary[];
  bestScores: Record<string, number>;
  isLoading: boolean;
  error: string | null;
}

export function useEvaluationsCatalog(): EvaluationsCatalogResult {
  const { evaluations } = useRepositories();
  const { activeCatalogId } = useCourses();
  const { account } = useAuth();
  const resource = useAsyncResource(
    async () => {
      const [summaries, bestScores] = await Promise.all([
        evaluations.selectEvaluationSummaries(activeCatalogId),
        account
          ? evaluations.selectEvaluationBestScores(account.id, activeCatalogId)
          : Promise.resolve<Record<string, number>>({}),
      ]);
      return { summaries, bestScores };
    },
    `evaluations:${activeCatalogId}:${account?.id ?? 0}`,
    null,
    'No se pudo cargar las evaluaciones.',
  );

  return {
    summaries: resource.data?.summaries ?? [],
    bestScores: resource.data?.bestScores ?? {},
    isLoading: resource.status === 'loading' || resource.status === 'idle',
    error: resource.error,
  };
}
