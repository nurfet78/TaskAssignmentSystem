export const queryKeys = {
  tasks: {
    all: ['tasks'] as const,
    lists: () => [...queryKeys.tasks.all, 'list'] as const,
    list: (params: Record<string, unknown>) => [...queryKeys.tasks.lists(), params] as const,
    detail: (id: number) => [...queryKeys.tasks.all, 'detail', id] as const,
    unassigned: () => [...queryKeys.tasks.all, 'unassigned'] as const,
    candidates: (id: number, limit: number) => [...queryKeys.tasks.all, 'candidates', id, limit] as const,
    history: (id: number) => [...queryKeys.tasks.all, 'history', id] as const,
    statusTime: (id: number) => [...queryKeys.tasks.all, 'status-time', id] as const,
    allEvents: (id: number) => [...queryKeys.tasks.all, 'history', id] as const,
  },
  developers: {
    all: ['developers'] as const,
    lists: () => [...queryKeys.developers.all, 'list'] as const,
    list: (params: Record<string, unknown>) => [...queryKeys.developers.lists(), params] as const,
    detail: (id: number) => [...queryKeys.developers.all, 'detail', id] as const,
    taskCount: (id: number) => [...queryKeys.developers.all, 'task-count', id] as const,
    byId: (id: number) => [...queryKeys.developers.all, id] as const,
  },
  skills: {
    all: ['skills'] as const,
    lists: () => [...queryKeys.skills.all, 'list'] as const,
    list: (params: Record<string, unknown>) => [...queryKeys.skills.lists(), params] as const,
    detail: (id: number) => [...queryKeys.skills.all, 'detail', id] as const,
    usage: (id: number) => [...queryKeys.skills.all, 'usage', id] as const,
  },
  reports: {
    all: ['reports'] as const,
    statistics: () => [...queryKeys.reports.all, 'task-statistics'] as const,
    unassignable: () => [...queryKeys.reports.all, 'unassignable-tasks'] as const,
  },
} as const
