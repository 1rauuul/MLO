import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/AppText';
import { PrimaryButton, SecondaryButton } from '@/shared/components/Buttons';
import { EmptyState } from '@/shared/components/EmptyState';
import { RichContent } from '@/features/modules/view/RichContent';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { useCatalog } from '@/features/modules/viewmodel/useCatalog';
import { useExercisesForLesson } from '@/features/exercises/viewmodel/useExerciseEngine';
import { useLessonContent } from '@/features/modules/viewmodel/useLessonContent';
import { useModuleProgress } from '@/features/modules/viewmodel/useModuleProgress';
import { useEvaluationForLesson } from '@/features/evaluations/viewmodel/useQuizEngine';
import { useActiveGroup, useLessonCatalogId } from '@/features/classes/viewmodel/useActiveGroup';
import { useSession } from '@/features/auth/viewmodel/useSession';

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lessonId = id ?? null;
  const { lesson, lessonExtras, isLoading, error } = useLessonContent(lessonId);
  const { markCompleted } = useModuleProgress();
  const lessonCatalogId = useLessonCatalogId(lessonId);
  const groupId = useActiveGroup(lessonCatalogId);
  const { lessonsByUnit } = useCatalog(lessonCatalogId);
  const { record } = useSession();
  const router = useRouter();
  const { colors, radius, spacing } = useTheme();

  const topicId = lesson ? lesson.topicId ?? `t-${lesson.id}` : null;
  const topicLessons = lesson
    ? (lessonsByUnit[lesson.unitId] ?? [])
        .filter(item => (item.topicId ?? `t-${item.id}`) === topicId)
        .sort(
          (a, b) =>
            a.position - b.position ||
            a.code.localeCompare(b.code) ||
            a.id.localeCompare(b.id),
        )
    : [];
  const lessonIndex = lesson ? topicLessons.findIndex(item => item.id === lesson.id) : -1;
  // Sin catálogo todavía no sabemos si es la última; el default seguro es Terminar → hub.
  const isLastLesson = lessonIndex !== -1 && lessonIndex === topicLessons.length - 1;
  // El CMS guarda ejemplos, ejercicios y evaluaciones del subtema con su primera lección.
  const topicContextLessonId = topicLessons[0]?.id ?? lessonId;
  const { exercises } = useExercisesForLesson(topicContextLessonId);
  const { evaluation } = useEvaluationForLesson(
    topicContextLessonId,
    null,
    lessonCatalogId,
    groupId,
  );

  useFocusEffect(
    useCallback(() => {
      if (lesson) {
        record({
          unitId: lesson.unitId,
          lessonId: lesson.id,
          lessonCode: lesson.code,
          section: 'lesson',
        });
      }
    }, [lesson, record]),
  );

  if (!isLoading && !lesson) {
    return (
      <Screen>
        <EmptyState
          title={error ? 'No se pudo cargar' : 'Sin lección'}
          message={error ?? 'No se encontró la lección solicitada.'}
        />
      </Screen>
    );
  }

  if (!lesson) {
    return (
      <Screen>
        <EmptyState loading title="Cargando" message="Preparando el contenido de la lección." />
      </Screen>
    );
  }

  const goToTopic = () => {
    router.dismissTo({
      pathname: '/tema/[id]',
      params: { id: lesson.topicId ?? `t-${lesson.id}`, catalog: lessonCatalogId },
    });
  };

  const finishToTopic = async () => {
    await markCompleted(lesson.id);
    goToTopic();
  };

  const continuationLabel = exercises.length > 0
    ? 'Terminar y seguir a ejemplos'
    : evaluation
      ? 'Terminar y seguir a la evaluación'
      : null;

  const finishToActivity = async () => {
    await markCompleted(lesson.id);
    if (exercises.length > 0) {
      router.push({
        pathname: '/ejemplos',
        params: { lesson: topicContextLessonId ?? lesson.id },
      });
    } else if (evaluation) {
      router.push({
        pathname: '/evaluacion',
        params: {
          lesson: topicContextLessonId ?? lesson.id,
          catalog: lessonCatalogId,
          evaluationId: evaluation.id,
        },
      });
    }
  };

  return (
    <Screen>
      <ScreenHeader onBack={goToTopic} title="Lecciones" />

      <View style={styles.reading}>
        {lesson.eyebrow ? <AppText variant="small">{lesson.eyebrow}</AppText> : null}
        <AppText variant="title">{lesson.title}</AppText>

        {lesson.content.length > 0 ? (
          <RichContent blocks={lesson.content} />
        ) : (
          <AppText style={{ marginTop: spacing.sm, textAlign: 'justify' }}>{lesson.body}</AppText>
        )}

        {lessonExtras.length > 0 && (
          <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
            <AppText variant="eyebrow">Contenido de tus clases</AppText>
            {lessonExtras.map(extra => (
              <View
                key={extra.id}
                style={[
                  styles.classExtra,
                  {
                    borderColor: colors.line,
                    backgroundColor: colors.soft,
                    borderRadius: radius.control,
                  },
                ]}>
                {extra.classNames.length > 0 && (
                  <AppText variant="eyebrow" color={colors.primary}>
                    {extra.classNames.join(' · ')}
                  </AppText>
                )}
                {extra.title ? <AppText variant="heading">{extra.title}</AppText> : null}
                <RichContent blocks={extra.blocks} />
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.footer}>
        {isLastLesson && continuationLabel ? (
          <>
            <PrimaryButton label={continuationLabel} onPress={finishToActivity} />
            <SecondaryButton label="Regresar a lecciones" onPress={finishToTopic} />
          </>
        ) : (
          <PrimaryButton label="Terminar" onPress={finishToTopic} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  reading: { gap: 12 },
  classExtra: { borderWidth: 1, padding: 14, gap: 4 },
  footer: { gap: 12, marginTop: 20 },
});
