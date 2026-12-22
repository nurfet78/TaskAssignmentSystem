import { problemDetailSchema } from './schemas'
import type { FieldError, ProblemDetail } from './types'

export type AppError = {
  status?: number
  type?: string
  title: string
  message: string
  fieldErrors: FieldError[]
  payload?: ProblemDetail
}

const typeMessages: Record<string, string> = {
  validation_error: 'Проверьте заполнение полей.',
  invalid_request: 'Запрос содержит недопустимые параметры.',
  not_found: 'Запрошенная запись не найдена.',
  duplicate: 'Запись с таким значением уже существует.',
  optimistic_lock: 'Запись была изменена другим пользователем. Данные обновлены — проверьте их и повторите действие.',
  assignment_failed: 'Не удалось назначить задачу автоматически.',
  required_skills: 'У исполнителя недостаточно подходящих навыков для этой задачи.',
  terminal_status: 'Для завершённой или отменённой задачи это действие недоступно.',
  invalid_transition: 'Такой переход статуса недоступен.',
  transition_failed: 'Нельзя перевести задачу в работу без исполнителя.',
  error_deleting_status: 'Задачу нельзя удалить в текущем статусе.',
  failed_deactivate: 'Нельзя деактивировать разработчика с активными задачами.',
  resource_in_use: 'Навык используется и не может быть удалён.',
  data_integrity: 'Операция нарушает ограничения данных.',
  business_rule: 'Операцию нельзя выполнить из-за текущего состояния данных.',
  internal_error: 'На сервере произошла ошибка. Попробуйте позже.',
}

function messageForStatus(status?: number): string {
  if (status === 400) return 'Проверьте параметры запроса и введённые данные.'
  if (status === 401 || status === 403) return 'Недостаточно прав для выполнения операции.'
  if (status === 404) return 'Страница или запись не найдена.'
  if (status === 405) return 'Это действие не поддерживается для данного адреса.'
  if (status === 415) return 'Сервер не поддерживает формат отправленных данных.'
  if (status === 502 || status === 503) return 'Сервер временно недоступен. Попробуйте позже.'
  if (status && status >= 500) return 'На сервере произошла ошибка. Попробуйте позже.'
  return 'Не удалось выполнить запрос.'
}

export function normalizeError(error: unknown): AppError {
  if (error instanceof ApiRequestError) {
    const parsed = problemDetailSchema.safeParse(error.payload)
    if (parsed.success) {
      const payload = parsed.data as ProblemDetail
      const key = payload.type?.split('/').filter(Boolean).at(-1)
      return {
        status: payload.status ?? error.status,
        type: key,
        title: payload.title ?? 'Не удалось выполнить запрос',
        message: (key && typeMessages[key]) ?? messageForStatus(payload.status ?? error.status),
        fieldErrors: payload.fieldErrors ?? [],
        payload,
      }
    }
    return { status: error.status, title: 'Не удалось выполнить запрос', message: messageForStatus(error.status), fieldErrors: [] }
  }

  if (error instanceof TypeError) {
    return { title: 'Нет соединения с сервером', message: 'Проверьте, что backend запущен, и повторите запрос.', fieldErrors: [] }
  }
  return { title: 'Не удалось выполнить запрос', message: 'Произошла непредвиденная ошибка. Попробуйте ещё раз.', fieldErrors: [] }
}

export class ApiRequestError extends Error {
  constructor(public readonly status: number, public readonly payload: unknown) {
    super(`API request failed with status ${status}`)
    this.name = 'ApiRequestError'
  }
}
