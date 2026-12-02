import type { Href } from 'expo-router';

export type HomeTab = 'modules' | 'assessments' | 'profile';

const ROUTE_BY_TAB = {
  modules: '(modules)',
  assessments: '(evaluations)',
  profile: '(profile)',
} as const;

const ROOT_BY_TAB: Record<HomeTab, Href> = {
  modules: '/',
  assessments: '/evaluaciones',
  profile: '/perfil',
};

export type TabRouteName = (typeof ROUTE_BY_TAB)[HomeTab];

export function tabRouteName(tab: HomeTab): TabRouteName {
  return ROUTE_BY_TAB[tab];
}

/** Raíz de cada pestaña; repulsar la activa vuelve aquí y descarta su stack. */
export function tabRoot(tab: HomeTab): Href {
  return ROOT_BY_TAB[tab];
}

export function homeTabForRoute(routeName: string): HomeTab {
  switch (routeName) {
    case '(modules)':
      return 'modules';
    case '(evaluations)':
      return 'assessments';
    case '(profile)':
      return 'profile';
    default:
      return 'modules';
  }
}
