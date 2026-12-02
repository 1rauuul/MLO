import { useLocalSearchParams, useRouter } from 'expo-router';

import { EmptyState } from '@/shared/components/EmptyState';
import { ResultScoreCard } from '@/shared/components/ResultScoreCard';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { EvaluationSummaryView } from '@/features/evaluations/view/EvaluationSummaryView';
import { useEvaluationResult } from '@/features/evaluations/viewmodel/useEvaluationResults';

export default function EvaluationResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const resultId = id ? Number(id) : null;
  const { result, isLoading, error } = useEvaluationResult(resultId);
  const router = useRouter();
  const header = <ScreenHeader onBack={() => router.back()} eyebrow="Evaluación" title="Resultado" />;

  if (isLoading) {
    return (
      <Screen>
        {header}
        <EmptyState loading title="Cargando" message="Preparando el resultado del intento." />
      </Screen>
    );
  }

  if (error || !result) {
    return (
      <Screen>
        {header}
        <EmptyState
          title="Intento no encontrado"
          message={error ?? 'Este resultado ya no está disponible.'}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      {header}
      {result.detail ? (
        <EvaluationSummaryView summary={result.detail.summary} review={result.detail.review} />
      ) : (
        <>
          <ResultScoreCard
            eyebrow="Puntaje final"
            percent={result.score}
            title="Evaluación finalizada"
            detail={`${result.correctCount} de ${result.totalCount} ${
              result.totalCount === 1 ? 'reactivo correcto' : 'reactivos correctos'
            }`}
          />
          <EmptyState
            title="Sin detalle de respuestas"
            message="Este intento se guardó antes de habilitar la revisión."
          />
        </>
      )}
    </Screen>
  );
}
