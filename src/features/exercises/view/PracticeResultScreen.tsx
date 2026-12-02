import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { View } from 'react-native';

import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { useLessonCatalogId } from '@/features/classes/viewmodel/useActiveGroup';
import { useLessonContent } from '@/features/modules/viewmodel/useLessonContent';
import { PracticeSummaryView } from '@/features/exercises/view/PracticeSummaryView';
import { usePracticeResult } from '@/features/exercises/viewmodel/usePracticeResults';

export default function PracticeResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const resultId = id ? Number(id) : null;
  const { result, isLoading, error } = usePracticeResult(resultId);
  const { lesson } = useLessonContent(result?.lessonId ?? null);
  const lessonCatalogId = useLessonCatalogId(result?.lessonId ?? null);
  const router = useRouter();

  const goHistory = () => {
    if (result) {
      router.dismissTo(
        `/ejercicios/historial?lesson=${encodeURIComponent(result.lessonId)}` as Href,
      );
      return;
    }
    router.back();
  };

  const goTopic = () => {
    const hubId = lesson?.topicId ?? result?.lessonId;
    if (hubId) {
      router.dismissTo({
        pathname: '/tema/[id]',
        params: {
          id: hubId,
          ...(lesson ? { catalog: lessonCatalogId } : {}),
        },
      });
      return;
    }
    router.back();
  };

  const goLesson = () => {
    if (result) {
      router.push({ pathname: '/lecciones/[id]', params: { id: result.lessonId } });
    }
  };

  const goEvaluation = () => {
    if (result) {
      router.push({ pathname: '/evaluacion', params: { lesson: result.lessonId } });
    }
  };

  const header = <ScreenHeader onBack={goHistory} eyebrow="Ejercicios" title="Resultado" />;

  if (isLoading) {
    return (
      <Screen>
        {header}
        <EmptyState loading title="Cargando" message="Preparando el resultado del sorteo." />
      </Screen>
    );
  }

  if (error || !result) {
    return (
      <Screen>
        {header}
        <EmptyState
          title="Sorteo no encontrado"
          message={error ?? 'Este resultado ya no está disponible.'}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      {header}
      <View>
        <PracticeSummaryView
          summary={result.detail.summary}
          review={result.detail.review}
          onGoLesson={goLesson}
          onGoEvaluation={goEvaluation}
          onGoHistory={goHistory}
          onGoTopic={goTopic}
        />
      </View>
    </Screen>
  );
}
