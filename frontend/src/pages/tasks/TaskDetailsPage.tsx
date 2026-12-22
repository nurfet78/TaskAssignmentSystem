import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/api/queryKeys'
import { normalizeError } from '../../shared/api/errors'
import { Button } from '../../shared/components/Button'
import { Modal } from '../../shared/components/Modal'
import { PageHeader } from '../../shared/components/PageHeader'
import { StatePanel } from '../../shared/components/StatePanel'
import { StatusBadge, notify } from '../../shared/components/Feedback'
import { useTask, useTaskHistory, useTaskStatusTime, useUpdateTask, useChangeTaskStatus, useDeleteTask, useUnassignTask, useTaskCandidates, useAssignTask, useAutoAssignTask } from '../../entities/task/queries'
import { useSkills } from '../../entities/skill/queries'
import { useDebouncedValue } from '../../shared/lib/useDebouncedValue'
import type { TaskPriority, TaskStatus } from '../../shared/api/types'
import type { ChangeTaskStatusRequest, UpdateTaskRequest } from '../../entities/task/api'

const statusLabels: Record<TaskStatus, string> = { NEW: 'Новая', IN_PROGRESS: 'В работе', DONE: 'Готово', CANCELLED: 'Отменена' }
const priorityLabels: Record<TaskPriority, string> = { LOW: 'Низкий', MEDIUM: 'Средний', HIGH: 'Высокий', CRITICAL: 'Критический' }
const nextActions: Partial<Record<TaskStatus, { status: TaskStatus; label: string }[]>> = {
  NEW: [{ status: 'CANCELLED', label: 'Отменить задачу' }],
  IN_PROGRESS: [{ status: 'DONE', label: 'Завершить задачу' }, { status: 'CANCELLED', label: 'Отменить задачу' }],
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return 'Не ограничено'
  const minutesTotal = Math.floor(seconds / 60)
  const days = Math.floor(minutesTotal / 1440)
  const hours = Math.floor((minutesTotal % 1440) / 60)
  const minutes = minutesTotal % 60
  if (days) return `${days} д ${hours} ч ${minutes} мин`
  if (hours) return `${hours} ч ${minutes} мин`
  return `${minutes} мин`
}

type TaskData = NonNullable<ReturnType<typeof useTask>['data']>

function TaskEditForm({ task, onClose }: { task: TaskData; onClose: () => void }) {
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description ?? '')
  const [priority, setPriority] = useState<TaskPriority>(task.priority)
  const [skillIds, setSkillIds] = useState<number[]>(task.requiredSkills.map((skill) => skill.id))
  const [skillQuery, setSkillQuery] = useState('')
  const [formError, setFormError] = useState('')
  const skills = useSkills({ q: useDebouncedValue(skillQuery.trim(), 250) || undefined, page: 0, size: 100, sort: 'name,asc' })
  const update = useUpdateTask()
  const error = update.error ? normalizeError(update.error) : null
  const queryClient = useQueryClient()

  useEffect(() => {
    if (update.isSuccess) { notify('Изменения задачи сохранены.'); onClose() }
  }, [update.isSuccess, onClose])

  function toggleSkill(id: number) {
    setSkillIds((current) => current.includes(id) ? current.filter((skillId) => skillId !== id) : [...current, id])
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedTitle = title.trim()
    if (!normalizedTitle) return setFormError('Укажите название задачи.')
    if (normalizedTitle.length > 200) return setFormError('Название не должно превышать 200 символов.')
    if (description.length > 2000) return setFormError('Описание не должно превышать 2000 символов.')
    setFormError('')
    const data: UpdateTaskRequest = { version: task.version, title: normalizedTitle, description, priority, skillIds }
    update.mutate({ id: task.id, data })
  }

  return <Modal title="Редактировать задачу" onClose={onClose}>
    <form className="skill-form" onSubmit={submit} noValidate>
      <label className="form-field"><span>Название</span><input autoFocus value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} aria-invalid={Boolean(formError || error?.fieldErrors.some((item) => item.field === 'title'))} placeholder="Название задачи" /><small className="field-hint">{title.length} из 200 символов</small></label>
      <label className="form-field"><span>Описание</span><textarea rows={4} value={description} maxLength={2000} onChange={(event) => setDescription(event.target.value)} placeholder="Описание задачи" /><small className="field-hint">{description.length} из 2000 символов</small></label>
      <label className="form-field"><span>Приоритет</span><select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>{(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as TaskPriority[]).map((value) => <option key={value} value={value}>{priorityLabels[value]}</option>)}</select></label>
      <fieldset className="skill-picker"><legend>Требуемые навыки</legend><label className="skill-picker__search search-field"><span aria-hidden="true">⌕</span><span className="sr-only">Поиск навыков</span><input value={skillQuery} onChange={(event) => setSkillQuery(event.target.value)} placeholder="Найти навык…" /></label>{skills.data?.content.map((skill) => <label key={skill.id} className="check-option"><input type="checkbox" checked={skillIds.includes(skill.id)} onChange={() => toggleSkill(skill.id)} /><span>{skill.name}</span></label>)}{task.requiredSkills.filter((skill) => skillIds.includes(skill.id) && !skills.data?.content.some((available) => available.id === skill.id)).map((skill) => <label key={skill.id} className="check-option"><input type="checkbox" checked onChange={() => toggleSkill(skill.id)} /><span>{skill.name} <small className="field-hint">(выбран)</small></span></label>)}{skills.isError && <p className="field-error">Не удалось загрузить навыки.</p>}</fieldset>
      {formError && <p className="form-error-summary" role="alert">{formError}</p>}
      {error?.type === 'optimistic_lock' && <div className="conflict-reload"><p>{error.message}</p><Button variant="secondary" onClick={async () => { await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(task.id) }); onClose() }}>Загрузить актуальные данные</Button></div>}
      {error && error.type !== 'optimistic_lock' && <p className="form-error-summary" role="alert">{error.message}</p>}
      <div className="form-actions"><Button variant="secondary" type="button" onClick={onClose}>Отмена</Button><Button type="submit" disabled={update.isPending || skills.isLoading || skills.isError}>{update.isPending ? 'Сохраняем…' : 'Сохранить изменения'}</Button></div>
    </form>
  </Modal>
}

function StatusChangeForm({ task, nextStatus, onClose }: { task: TaskData; nextStatus: TaskStatus; onClose: () => void }) {
  const [comment, setComment] = useState('')
  const change = useChangeTaskStatus()
  const queryClient = useQueryClient()
  const error = change.error ? normalizeError(change.error) : null
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data: ChangeTaskStatusRequest = { version: task.version, newStatus: nextStatus, comment: comment.trim() || undefined }
    try {
      await change.mutateAsync({ id: task.id, data })
      notify(nextStatus === 'DONE' ? 'Задача завершена.' : 'Задача отменена.')
      onClose()
    } catch {
      // Ошибка отображается в диалоге; invalid_transition закроет эффект выше.
    }
  }
  return <Modal title={nextStatus === 'DONE' ? 'Завершить задачу?' : 'Отменить задачу?'} onClose={onClose}>
    <form className="skill-form" onSubmit={submit}>
      <p className="dialog-copy">Статус изменится на «{statusLabels[nextStatus]}».</p>
      <label className="form-field"><span>Комментарий к истории</span><textarea rows={3} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Необязательно" /><small className="field-hint">До 500 символов</small></label>
      {error?.type === 'optimistic_lock' && <div className="conflict-reload"><p>{error.message}</p><Button variant="secondary" onClick={async () => { await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(task.id) }); onClose() }}>Обновить данные задачи</Button></div>}
      {error && error.type !== 'optimistic_lock' && <p className="form-error-summary" role="alert">{error.message}</p>}
      <div className="form-actions"><Button variant="secondary" type="button" onClick={onClose}>Назад</Button><Button variant={nextStatus === 'CANCELLED' ? 'danger' : 'primary'} type="submit" disabled={change.isPending}>{change.isPending ? 'Меняем статус…' : nextStatus === 'DONE' ? 'Завершить задачу' : 'Отменить задачу'}</Button></div>
    </form>
  </Modal>
}

function eventLabel(previous: TaskStatus | null, next: TaskStatus): string {
  if (previous === null) return 'Задача создана'
  if (previous === next) return 'Исполнитель изменён'
  return `Статус изменён: ${statusLabels[previous]} → ${statusLabels[next]}`
}

export function TaskDetailsPage() {
  const { id: rawId } = useParams()
  const id = Number(rawId)
  const validId = Number.isSafeInteger(id) && id > 0 ? id : null
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const taskQuery = useTask(validId)
  const history = useTaskHistory(validId)
  const statusTime = useTaskStatusTime(validId)
  const [assignOpen, setAssignOpen] = useState(false)
  const candidates = useTaskCandidates(taskQuery.data?.id ?? null, 20, assignOpen)
  const remove = useDeleteTask()
  const unassign = useUnassignTask()
  const assign = useAssignTask()
  const autoAssign = useAutoAssignTask()
  const [selectedDeveloperId, setSelectedDeveloperId] = useState<number | null>(null)
  const [assignmentComment, setAssignmentComment] = useState('')
  const [editing, setEditing] = useState(false)
  const [statusToChange, setStatusToChange] = useState<TaskStatus | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (assign.isSuccess) notify('Задача назначена исполнителю.')
  }, [assign.isSuccess])
  useEffect(() => {
    if (unassign.isSuccess) notify('Исполнитель снят с задачи.')
  }, [unassign.isSuccess])
  useEffect(() => {
    if (autoAssign.isSuccess) notify('Задача назначена автоматически.')
  }, [autoAssign.isSuccess])

  useEffect(() => {
    if (remove.isSuccess) { notify('Задача удалена.'); navigate('/tasks') }
  }, [remove.isSuccess, navigate])

  async function reloadTask() {
    if (validId === null) return
    await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(validId) }), history.refetch(), statusTime.refetch(), taskQuery.refetch()])
  }

  if (validId === null) return <StatePanel tone="error" title="Некорректная ссылка на задачу" description="Идентификатор должен быть положительным числом." action={<Button variant="secondary" onClick={() => navigate('/tasks')}>К списку задач</Button>} />
  if (taskQuery.isLoading) return <div className="profile-skeleton" aria-label="Загрузка задачи"><div /><div /><div /></div>
  if (taskQuery.isError) {
    const error = normalizeError(taskQuery.error)
    return <StatePanel tone="error" title={error.type === 'not_found' ? 'Задача не найдена' : 'Не удалось загрузить задачу'} description={error.message} action={<><Button variant="secondary" onClick={() => void taskQuery.refetch()}>Повторить</Button><Button variant="secondary" onClick={() => navigate('/tasks')}>К списку задач</Button></>} />
  }
  if (!taskQuery.data) return <StatePanel title="Нет данных задачи" description="Сервер не вернул задачу." />
  const task = taskQuery.data
  const actions = nextActions[task.status] ?? []
  const canDelete = task.status === 'NEW' || task.status === 'CANCELLED'
  const assignmentError = assign.error || autoAssign.error || unassign.error
  const normalizedAssignmentError = assignmentError ? normalizeError(assignmentError) : null

  return <>
    <PageHeader title={task.title} description={`Задача №${task.id} · создана ${formatDate(task.createdAt)}`} actions={<><Button variant="secondary" onClick={() => void reloadTask()}>Обновить</Button><Button variant="secondary" onClick={() => setEditing(true)}>Редактировать</Button>{canDelete && <Button variant="danger" onClick={() => setConfirmDelete(true)}>Удалить</Button>}</>} />
    <div className="task-detail-layout">
      <div className="task-detail-main">
        <section className="task-overview-panel">
          <div className="task-detail-badges"><StatusBadge value={task.status} label={statusLabels[task.status]} /><StatusBadge value={task.priority} label={priorityLabels[task.priority]} /></div>
          {task.description ? <p className="task-description">{task.description}</p> : <p className="task-description task-description--empty">Описание не добавлено.</p>}
          <div className="task-detail-attributes"><div><span>Исполнитель</span>{task.assignee ? <a href={`/developers/${task.assignee.id}`} className="inline-person">{task.assignee.fullName}</a> : <span className="field-hint">Не назначен</span>}</div><div><span>Назначена</span><strong>{task.assignedAt ? formatDate(task.assignedAt) : '—'}</strong></div><div><span>Завершена</span><strong>{task.completedAt ? formatDate(task.completedAt) : '—'}</strong></div><div><span>Последнее изменение</span><strong>{formatDate(task.updatedAt)}</strong></div></div>
          {task.status !== 'DONE' && task.status !== 'CANCELLED' && <section className="task-assignment-inline"><div className="section-title-row"><div><h2>Исполнитель</h2><p>{task.assignee ? 'Можно выбрать нового исполнителя или снять текущего.' : 'Подберите подходящего исполнителя по навыкам.'}</p></div><Button variant="secondary" onClick={() => setAssignOpen((open) => !open)}>{assignOpen ? 'Свернуть' : task.assignee ? 'Переназначить' : 'Назначить'}</Button></div>
            {task.assignee && <div className="current-assignee-row"><span><strong>{task.assignee.fullName}</strong><small>{task.assignee.email}</small></span><Button variant="secondary" disabled={unassign.isPending} onClick={() => unassign.mutate({ id: task.id, data: { version: task.version } })}>{unassign.isPending ? 'Снимаем…' : 'Снять исполнителя'}</Button></div>}
            {assignOpen && <div className="inline-candidate-panel">{candidates.isLoading && <p className="field-hint">Загружаем кандидатов…</p>}{candidates.isError && <StatePanel tone="error" title="Не удалось загрузить кандидатов" description={normalizeError(candidates.error).message} action={<Button variant="secondary" onClick={() => void candidates.refetch()}>Повторить</Button>} />}{candidates.data?.length === 0 && <p className="field-hint">Подходящих активных кандидатов нет.</p>}{candidates.data?.map((candidate) => <label key={candidate.developerId} className={`candidate-option${selectedDeveloperId === candidate.developerId ? ' candidate-option--selected' : ''}`}><input type="radio" name="task-assignee" checked={selectedDeveloperId === candidate.developerId} onChange={() => setSelectedDeveloperId(candidate.developerId)} /><span className="candidate-main"><strong>{candidate.fullName}</strong><small>{candidate.email}</small></span><span className={`match-pill match-pill--${candidate.matchType.toLowerCase()}`}>{candidate.matchType === 'FULL' ? 'Полное' : 'Частичное'}</span><span className="candidate-match">{candidate.matchedSkills} из {candidate.requiredSkills} навыков</span><span className="candidate-load">{candidate.activeTasks} активных задач</span></label>)}{candidates.data?.length ? <><label className="form-field assignment-comment"><span>Комментарий к назначению</span><textarea rows={2} maxLength={500} value={assignmentComment} onChange={(event) => setAssignmentComment(event.target.value)} placeholder="Необязательно" /></label><div className="assignment-actions"><Button variant="secondary" disabled={autoAssign.isPending || assign.isPending} onClick={() => autoAssign.mutate(task.id)}>{autoAssign.isPending ? 'Назначаем…' : 'Назначить автоматически'}</Button><Button disabled={selectedDeveloperId === null || assign.isPending || autoAssign.isPending} onClick={() => { if (selectedDeveloperId !== null) assign.mutate({ id: task.id, data: { version: task.version, developerId: selectedDeveloperId, comment: assignmentComment.trim() || undefined } }) }}>{assign.isPending ? 'Назначаем…' : 'Назначить выбранному'}</Button></div></> : null}</div>}
            {normalizedAssignmentError?.type === 'optimistic_lock' && <div className="conflict-reload"><p>{normalizedAssignmentError.message}</p><Button variant="secondary" onClick={() => void reloadTask()}>Загрузить актуальные данные</Button></div>}
            {normalizedAssignmentError && normalizedAssignmentError.type !== 'optimistic_lock' && <div className="assignment-error" role="alert"><p>{normalizedAssignmentError.message}</p>{normalizedAssignmentError.type === 'assignment_failed' && normalizedAssignmentError.payload?.reason && <p className="assignment-reason">{normalizedAssignmentError.payload.reason}</p>}</div>}
            {autoAssign.data && <div className="assignment-result" role="status"><strong>Автоназначение выполнено</strong><p>{autoAssign.data.matchType === 'FULL' ? 'Полное' : 'Частичное'} совпадение навыков: {autoAssign.data.matchingSkillsCount} из {autoAssign.data.totalRequiredSkills}; нагрузка до назначения — {autoAssign.data.developerTaskCount} задач.</p></div>}
          </section>}
          <div className="task-required-skills"><h2>Требуемые навыки</h2>{task.requiredSkills.length ? <div className="skill-chip-list">{[...task.requiredSkills].sort((a, b) => a.name.localeCompare(b.name, 'ru')).map((skill) => <span key={skill.id} className="skill-chip">{skill.name}</span>)}</div> : <p className="field-hint">Требуемые навыки не указаны.</p>}</div>
        </section>
        {actions.length > 0 && <section className="task-action-strip"><div><h2>Действия</h2><p>Смена статуса проверяется сервером и записывается в историю.</p></div><div className="task-action-buttons">{actions.map((action) => <Button key={action.status} variant={action.status === 'CANCELLED' ? 'danger' : 'primary'} onClick={() => setStatusToChange(action.status)}>{action.label}</Button>)}</div></section>}
        <section className="task-history-section"><div className="section-title-row"><div><h2>История задачи</h2><p>Изменения статуса и исполнителя в хронологическом порядке.</p></div><button className="table-action" onClick={() => void history.refetch()}>Обновить историю</button></div>
          {history.isLoading && <div className="skeleton-row" />}
          {history.isError && <StatePanel tone="error" title="Не удалось загрузить историю" description={normalizeError(history.error).message} action={<Button variant="secondary" onClick={() => void history.refetch()}>Повторить</Button>} />}
          {history.data?.length === 0 && <p className="field-hint">Событий пока нет.</p>}
          {history.data && history.data.length > 0 && <ol className="event-timeline">{[...history.data].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt)).map((event) => {
            const isAssignment = event.previousStatus !== null && event.previousStatus === event.newStatus
            const comment = event.comment?.startsWith('Developer{') ? null : event.comment
            return <li className="event-item" key={event.id}><span className={`event-dot${isAssignment ? ' event-dot--assignment' : ''}`} /><div className="event-content"><div className="event-heading"><strong>{eventLabel(event.previousStatus, event.newStatus)}</strong><time>{formatDate(event.occurredAt)}</time></div>{event.assigneeEmail && <p>Исполнитель на тот момент: {event.assigneeEmail}</p>}{comment && <blockquote>{comment}</blockquote>}</div></li>
          })}</ol>}
        </section>
      </div>
      <aside className="task-detail-aside"><section className="duration-panel"><h2>Время по статусам</h2><p>Сумма времени по всем переходам в каждый статус.</p>{statusTime.isLoading && <div className="skeleton-row" />}{statusTime.isError && <StatePanel tone="error" title="Нет данных о времени" description={normalizeError(statusTime.error).message} action={<Button variant="secondary" onClick={() => void statusTime.refetch()}>Повторить</Button>} />}{statusTime.data?.length === 0 && <p className="field-hint">Данные о длительности пока недоступны.</p>}{statusTime.data && statusTime.data.length > 0 && <ul className="duration-list">{statusTime.data.map((duration) => <li key={duration.status} className={duration.current ? 'duration-item duration-item--current' : 'duration-item'}><span><StatusBadge value={duration.status} label={statusLabels[duration.status]} />{duration.current && <small>Сейчас</small>}</span><strong>{formatDuration(duration.totalSeconds)}</strong><small>{duration.timesEntered} {duration.timesEntered === 1 ? 'переход' : 'перехода'}</small></li>)}</ul>}</section><section className="task-meta-note"><span>Версия записи</span><strong>{task.version}</strong><p>Используется сервером для защиты от одновременного редактирования.</p></section></aside>
    </div>
    {editing && <TaskEditForm key={task.id} task={task} onClose={() => setEditing(false)} />}
    {statusToChange && <StatusChangeForm key={`${task.id}-${statusToChange}`} task={task} nextStatus={statusToChange} onClose={() => setStatusToChange(null)} />}
    {confirmDelete && <Modal title="Удалить задачу?" onClose={() => setConfirmDelete(false)}><div className="delete-dialog"><p>Задача <strong>{task.title}</strong> будет удалена. История задачи после удаления также станет недоступна.</p>{remove.error && <p className="form-error-summary" role="alert">{normalizeError(remove.error).message}</p>}<div className="form-actions"><Button variant="secondary" onClick={() => setConfirmDelete(false)}>Отмена</Button><Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate(task.id)}>{remove.isPending ? 'Удаляем…' : 'Удалить задачу'}</Button></div></div></Modal>}
  </>
}
