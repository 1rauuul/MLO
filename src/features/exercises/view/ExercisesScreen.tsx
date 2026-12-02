import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { topicCodeOf } from '@/shared/utils/lessonCode';
import { useCallback, useEffect, useRef } from 'react';
import { View } from 'react-native';

import { ActivityView } from '@/features/exercises/view/activities/ActivityView';
import { PracticeSummaryView } from '@/features/exercises/view/PracticeSummaryView';
import { AppText } from '@/shared/components/AppText';
import { ActivityFeedback } from '@/features/exercises/view/activities/ActivityFeedback';
import type { EvaluationAnswer } from '@/features/evaluations/viewmodel/evaluation.logic';
import { ConfirmModal } from '@/shared/components/ConfirmModal';
import { ContinuationButton } from '@/shared/components/ContinuationButton';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { ACTIVITY_TYPE_LABELS as TYPE_LABELS } from '@/shared/utils/activityLabels';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { useLessonContent } from '@/features/modules/viewmodel/useLessonContent';
import { usePracticeEngine } from '@/features/exercises/viewmodel/usePracticeEngine';
import { useRecordPracticeResult } from '@/features/exercises/viewmodel/usePracticeResults';
import { useSession } from '@/features/auth/viewmodel/useSession';
import { useExitGuard } from '@/shared/hooks/useExitGuard';
import { useLessonCatalogId } from '@/features/classes/viewmodel/useActiveGroup';

export default function PracticeScreen() {
  const { lesson: lessonParam } = useLocalSearchParams<{ lesson?: string }>();
  const { lesson } = useLessonContent(lessonParam ?? null);
  const lessonCatalogId = useLessonCatalogId(lessonParam ?? null);
  const engine = usePracticeEngine(lessonParam ?? null);
  const { record } = useSession();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const exitGuard = useExitGuard(engine.phase === 'running' && !engine.isLoading);
  const recordPractice = useRecordPracticeResult();
  const recordedPracticeRef = useRef(false);
  const response = useRef<{ id: string; answer: EvaluationAnswer } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (lesson) {
        record({
          unitId: lesson.unitId,
          lessonId: lesson.id,
          lessonCode: lesson.code,
          section: 'exercise',
        });
      }
    }, [lesson, record]),
  );

  useEffect(() => {
    if (engine.phase !== 'summary' || recordedPracticeRef.current || !lessonParam) {
      return;
    }
    recordedPracticeRef.current = true;
    void recordPractice(lessonParam, engine.summary, engine.review);
  }, [engine.phase, engine.summary, engine.review, lessonParam, recordPractice]);

  const goBack = () => {
    const hubId = lesson?.topicId ?? lessonParam;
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
    if (lessonParam) {
      router.push({ pathname: '/lecciones/[id]', params: { id: lessonParam } });
    } else {
      router.back();
    }
  };
  const goEvaluation = () => {
    if (lessonParam) {
      router.push({ pathname: '/evaluacion', params: { lesson: lessonParam } });
    }
  };

  const goHistory = () => {
    if (lessonParam) {
      router.dismissTo(
        `/ejercicios/historial?lesson=${encodeURIComponent(lessonParam)}` as Href,
      );
    }
  };

  if (engine.phase === 'summary') {
    return (
      <Screen>
        <ScreenHeader
          onBack={goBack}
          eyebrow={lesson ? `Tema ${topicCodeOf(lesson.code)}` : 'Ejercicios'}
          title="Resultado"
        />
        <PracticeSummaryView
          summary={engine.summary}
          review={engine.review}
          onGoLesson={lessonParam ? goLesson : undefined}
          onGoEvaluation={lessonParam ? goEvaluation : undefined}
          onGoHistory={lessonParam ? goHistory : undefined}
          onGoTopic={goBack}
        />
      </Screen>
    );
  }

  if (engine.isLoading) {
    return (
      <Screen>
        <ScreenHeader onBack={goBack} eyebrow={lesson ? `Tema ${topicCodeOf(lesson.code)}` : 'Ejercicios'} title="Ejercicios" />
        <EmptyState loading title="Cargando" message="Preparando los ejercicios del tema." />
      </Screen>
    );
  }

  if (engine.items.length === 0 || !engine.current) {
    return (
      <Screen>
        <ScreenHeader onBack={goBack} eyebrow={lesson ? `Tema ${topicCodeOf(lesson.code)}` : 'Ejercicios'} title="Ejercicios" />
        <EmptyState title="Sin ejercicios" message="Este tema aún no tiene ejercicios." />
      </Screen>
    );
  }

  const exercise = engine.current;
  const isLast = engine.index >= engine.total - 1;

  const handleBack = () => exitGuard.request(goBack);

  return (
    <Screen keyboardAvoiding>
      <ScreenHeader
        onBack={handleBack}
        eyebrow={lesson ? `Tema ${topicCodeOf(lesson.code)} · ${TYPE_LABELS[exercise.type] ?? exercise.type}` : (TYPE_LABELS[exercise.type] ?? exercise.type)}
        title="Ejercicios"
        trailing={`${engine.index + 1}/${engine.total}`}
      />

      {exercise.className ? (
        <AppText variant="eyebrow" color={colors.primary}>
          {`Extra de ${exercise.className}`}
        </AppText>
      ) : null}
      <AppText variant="heading">{exercise.prompt}</AppText>

      <View style={{ marginTop: spacing.md }}>
        <ActivityView
          key={exercise.id}
          exercise={exercise}
          allowReset={false}
          locked={engine.answered}
          onAnswerChange={answer => { response.current = { id: exercise.id, answer }; }}
          onSubmit={(answer, correct, score) => engine.submit(answer, correct, score, response.current?.id === exercise.id ? response.current.answer : null)}
        />
      </View>

      {engine.answered ? (
        <ActivityFeedback
          correct={!!engine.lastCorrect}
          partial={(engine.summary.byQuestion[engine.index]?.correct ?? 0) > 0 && !engine.lastCorrect}
          title={
            engine.lastCorrect
              ? 'Respuesta correcta'
              : (engine.summary.byQuestion[engine.index]?.correct ?? 0) > 0
                ? 'Respuesta parcialmente correcta'
                : 'Revisa tu respuesta'
          }
          detailLabel="Explicación"
          message={exercise.explanation}
          action={
            <ContinuationButton
              label={isLast ? 'Ver resumen' : 'Siguiente ejercicio'}
              onPress={engine.next}
              revealSignal={1}
            />
          }
        />
      ) : null}

      <ConfirmModal
        visible={exitGuard.visible}
        title="Salir de los ejercicios"
        message="Si sales ahora, la próxima vez empezarás de cero con ejercicios diferentes."
        cancelLabel="Continuar"
        onCancel={exitGuard.cancel}
        onConfirm={exitGuard.confirm}
      />
    </Screen>
  );
}


