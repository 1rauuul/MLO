import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/AppText';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { HubTile } from '@/features/modules/view/HubTile';
import { SubtopicRow } from '@/features/modules/view/SubtopicRow';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { learningAccents } from '@/shared/theme/tokens';
import { useLessonHub } from '@/features/modules/viewmodel/useLessonHub';
import { useCourses } from '@/features/modules/viewmodel/useCourses';
import { usePracticeHistory } from '@/features/exercises/viewmodel/usePracticeResults';
import { useSession } from '@/features/auth/viewmodel/useSession';
import type { IconName } from '@/shared/components/Icon';

interface HubAction {
  key: string;
  icon: IconName;
  label: string;
  note: string;
  accent: string;
  onPress: () => void;
  status?: string;
}

export default function TopicHubScreen() {
  const { id, catalog } = useLocalSearchParams<{ id: string; catalog?: string }>();
  const topicId = id ?? null;
  const { activeCatalogId } = useCourses();
  const hubCatalogId = catalog ?? activeCatalogId;
  const {
    topic,
    unit,
    lessons,
    examples,
    exercises,
    evaluations,
    completed,
    readMap = {},
    progress,
    isLoading,
    error,
    refresh,
  } = useLessonHub(topicId, hubCatalogId);
  const { record } = useSession();
  const router = useRouter();
  const { colors, radius, mode } = useTheme();
  const accents = learningAccents[mode ?? 'dark'];
  const [showLessons, setShowLessons] = useState(false);

  const contextLesson = lessons[0]?.id ?? null;
  const { results: practiceRounds, refresh: refreshPracticeRounds } = usePracticeHistory(contextLesson);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      void refreshPracticeRounds();
    }, [refresh, refreshPracticeRounds]),
  );

  useEffect(() => {
    if (topic && contextLesson) {
      record({
        unitId: topic.unitId,
        lessonId: contextLesson,
        lessonCode: null,
        section: 'hub',
      });
    }
  }, [topic, contextLesson, record]);

  // Un hub abierto por id de lección pasa a su id de subtema para que dismissTo lo encuentre.
  useEffect(() => {
    if (topic && topicId !== topic.id) {
      router.setParams({ id: topic.id, catalog: hubCatalogId });
    }
  }, [topic, topicId, hubCatalogId, router]);

  const goBack = () => {
    if (hubCatalogId) {
      router.dismissTo({ pathname: '/curso/[id]', params: { id: hubCatalogId } });
      return;
    }
    router.back();
  };

  if (isLoading) {
    return (
      <Screen>
        <EmptyState loading title="Cargando" message="Preparando el subtema." />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <ScreenHeader onBack={goBack} title="Subtema" />
        <EmptyState title="No se pudo cargar" message={error} />
      </Screen>
    );
  }

  if (!topic) {
    return (
      <Screen>
        <ScreenHeader onBack={goBack} title="Subtema" />
        <EmptyState title="Subtema no encontrado" message="Este subtema ya no está disponible." />
      </Screen>
    );
  }

  const go = (pathname: '/ejemplos') => {
    if (contextLesson) {
      router.push({ pathname, params: { lesson: contextLesson } });
    }
  };
  const actions: HubAction[] = [];
  if (lessons.length > 0) {
    actions.push({
      key: 'lesson',
      icon: 'lesson',
      label: 'Lecciones',
      note: 'Contenido teórico',
      status: progress
        ? progress.lessons.state === 'completed'
          ? 'Completado'
          : progress.lessons.state === 'in-progress'
            ? `En progreso · ${progress.lessons.done} de ${progress.lessons.total}`
            : 'Pendiente'
        : `${lessons.filter(lesson => readMap[lesson.id]).length} de ${lessons.length} lecciones leídas`,
      accent: accents.lesson,
      onPress: () => {
        if (lessons.length === 1) {
          router.push({ pathname: '/lecciones/[id]', params: { id: lessons[0]!.id } });
          return;
        }
        setShowLessons(current => !current);
      },
    });
  }
  if (contextLesson && examples.length > 0) {
    actions.push({
      key: 'examples',
      icon: 'examples',
      label: 'Ejemplos',
      note: 'Demostración y acompañamiento',
      status: `${examples.length} ${examples.length === 1 ? 'ejemplo' : 'ejemplos'}`,
      accent: accents.examples,
      onPress: () => go('/ejemplos'),
    });
  }
  if (contextLesson && exercises.length > 0) {
    actions.push({
      key: 'exercises',
      icon: 'exercises',
      label: 'Ejercicios',
      note: 'Pon en práctica lo aprendido',
      status: progress
        ? progress.exercises.state === 'completed'
          ? `Completado · ${progress.exercises.done} de ${progress.exercises.total}`
          : progress.exercises.state === 'in-progress'
            ? `En progreso · ${progress.exercises.done} de ${progress.exercises.total}`
            : 'Pendiente'
        : `${exercises.length} ejercicios`,
      accent: accents.exercises,
      onPress: () => {
        if (practiceRounds.length > 0) {
          router.push(
            `/ejercicios/historial?lesson=${encodeURIComponent(contextLesson)}` as Href,
          );
          return;
        }
        router.push({ pathname: '/ejercicios', params: { lesson: contextLesson } });
      },
    });
  }
  if (contextLesson && evaluations.length > 0) {
    actions.push({
      key: 'eval',
      icon: 'eval',
      label: 'Evaluación',
      note: `${evaluations.length} ${evaluations.length === 1 ? 'evaluación disponible' : 'evaluaciones disponibles'}`,
      status: progress?.evaluation.score != null
        ? `Mejor resultado: ${progress.evaluation.score}%`
        : 'Pendiente',
      accent: accents.evaluation,
      onPress: () =>
        router.push({
          pathname: '/tema/[id]/evaluaciones',
          params: { id: topic.id, ...(hubCatalogId ? { catalog: hubCatalogId } : {}) },
        } as never),
    });
  }

  const empty =
    lessons.length === 0 &&
    examples.length === 0 &&
    exercises.length === 0 &&
    evaluations.length === 0;

  return (
    <Screen contentStyle={styles.content}>
      <ScreenHeader
        onBack={goBack}
        eyebrow={unit ? `Unidad ${unit.number} · Subtema` : 'Subtema'}
        title={topic.title}
        stacked
      />

      {topic.summary ? <AppText style={styles.summary}>{topic.summary}</AppText> : null}

      <View
        style={[
          styles.status,
          {
            backgroundColor: colors.card,
            borderColor: completed ? colors.success : colors.line,
            borderRadius: radius.pill,
          },
        ]}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: completed ? colors.success : colors.primary },
          ]}
        />
        <AppText weight="600" style={styles.flex}>
          {completed ? 'Subtema completado' : 'En progreso'}
        </AppText>
      </View>

      {empty ? (
        <EmptyState
          title="Sin contenido"
          message="Este subtema aún no tiene lecciones ni actividades."
        />
      ) : null}

      {actions.length > 0 ? (
        <View style={styles.grid}>
          <AppText variant="heading">Ruta de aprendizaje</AppText>
          {actions.map(action => (
            <View key={action.key} style={styles.list}>
              <HubTile
                icon={action.icon}
                label={action.label}
                note={action.note}
                accent={action.accent}
                onPress={action.onPress}
                status={action.status}
                expanded={
                  action.key === 'lesson' && lessons.length > 1 ? showLessons : undefined
                }
              />
              {action.key === 'lesson' && lessons.length > 1 && showLessons ? (
                <View style={styles.list}>
                  {lessons.map(lesson => (
                    <SubtopicRow
                      key={lesson.id}
                      lesson={lesson}
                      completed={!!readMap[lesson.id]}
                      onPress={() =>
                        router.push({ pathname: '/lecciones/[id]', params: { id: lesson.id } })
                      }
                    />
                  ))}
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  flex: { flex: 1 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderWidth: 1,
    marginBottom: 18,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  grid: { gap: 12 },
  summary: { marginBottom: 20 },
  list: { gap: 10 },
});
