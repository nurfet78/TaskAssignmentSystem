import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/api/queryKeys'
import { normalizeError } from '../../shared/api/errors'
import { Button } from '../../shared/components/Button'
import { PageHeader } from '../../shared/components/PageHeader'
import { StatePanel } from '../../shared/components/StatePanel'
import { Modal } from '../../shared/components/Modal'
import { StatusBadge, notify } from '../../shared/components/Feedback'
import { useAutoAssignTask, useTaskCandidates, useUnassignedTasks, useAssignTask } from '../../entities/task/queries'
import { getTask } from '../../entities/task/api'
import type { TaskResponse } from '../../shared/api/types'

const statusText: Record<string, string> = { NEW: 'Новая', IN_PROGRESS: 'В работе', DONE: 'Готово', CANCELLED: 'Отменена' }
const priorityText: Record<string, string> = { LOW: 'Низкий', MEDIUM: 'Средний', HIGH: 'Высокий', CRITICAL: 'Критический' }
function assignmentReason(reason: string): string {
  if (reason.includes('необходимые навыки')) return 'У задачи не указаны требуемые навыки. Добавьте навыки в карточке задачи.'
  if (reason.includes('не найден разработчик')) return 'Нет активных разработчиков с подходящими навыками.'
  if (reason.includes('должна быть в статусе')) return 'Автоматически назначать можно только новые задачи.'
  if (reason.includes('уже назначена')) return 'У задачи уже есть исполнитель. Обновите карточку и проверьте текущее назначение.'
  return 'Сервер отклонил автоназначение. Проверьте статус и навыки задачи.'
}

function AssignmentDialog({ task, onClose }: { task: TaskResponse; onClose: () => void }) {
  const [activeTask, setActiveTask] = useState(task)
  const candidates = useTaskCandidates(activeTask.id, 20)
  const assign = useAssignTask()
  const autoAssign = useAutoAssignTask()
  const client = useQueryClient()
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const error = assign.error || autoAssign.error
  const normalizedError = error ? normalizeError(error) : null
  const result = autoAssign.data
  useEffect(() => { if (autoAssign.isSuccess) notify('Задача назначена автоматически.') }, [autoAssign.isSuccess])
  useEffect(() => { if (assign.isSuccess) { notify('Задача назначена исполнителю.'); onClose() } }, [assign.isSuccess, onClose])
  async function refreshAfterConflict() {
    try {
      const latest = await client.fetchQuery({ queryKey: queryKeys.tasks.detail(task.id), queryFn: () => getTask(task.id), staleTime: 0 })
      setActiveTask(latest)
      setSelectedId(null)
      await client.invalidateQueries({ queryKey: queryKeys.tasks.candidates(task.id, 20) })
    } catch {
      await client.invalidateQueries({ queryKey: queryKeys.tasks.detail(task.id) })
    }
  }
  function manualAssign() {
    if (selectedId === null) return
    assign.mutate({ id: activeTask.id, data: { version: activeTask.version, developerId: selectedId, comment: comment.trim() || undefined } })
  }

  return <Modal title="Назначить задачу" onClose={onClose}>
    <div className="assignment-dialog">
      <div className="assignment-task-heading"><strong>{activeTask.title}</strong><span><StatusBadge value={activeTask.priority} label={priorityText[activeTask.priority]} /> <StatusBadge value={activeTask.status} label={statusText[activeTask.status]} /></span></div>
      {activeTask.requiredSkills.length === 0 && <p className="assignment-error">Для автоназначения нужно указать хотя бы один требуемый навык. Добавьте навык в карточке задачи.</p>}
      <div className="assignment-candidate-section"><div className="section-title-row"><div><h2>Кандидаты</h2><p>Разработчики с подходящими навыками, ранжированные сервером.</p></div><button className="table-action" onClick={() => void candidates.refetch()}>Обновить</button></div>
        {candidates.isLoading && <div className="skeleton-row" />}
        {candidates.isError && <StatePanel tone="error" title="Не удалось загрузить кандидатов" description={normalizeError(candidates.error).message} action={<Button variant="secondary" onClick={() => void candidates.refetch()}>Повторить</Button>} />}
        {candidates.data?.length === 0 && <p className="field-hint">Подходящих активных кандидатов нет. Проверьте навыки задачи и профили разработчиков.</p>}
        {candidates.data && candidates.data.length > 0 && <div className="candidate-list">{candidates.data.map((candidate) => <label key={candidate.developerId} className={`candidate-option${selectedId === candidate.developerId ? ' candidate-option--selected' : ''}`}><input type="radio" name="candidate" value={candidate.developerId} checked={selectedId === candidate.developerId} onChange={() => setSelectedId(candidate.developerId)} /><span className="candidate-main"><strong>{candidate.fullName}</strong><small>{candidate.email}</small></span><span className={`match-pill match-pill--${candidate.matchType.toLowerCase()}`}>{candidate.matchType === 'FULL' ? 'Полное' : 'Частичное'} совпадение</span><span className="candidate-match">{candidate.matchedSkills} из {candidate.requiredSkills} навыков</span><span className="candidate-load">{candidate.activeTasks} активных задач</span></label>)}</div>}
      </div>
      {candidates.data?.length ? <label className="form-field assignment-comment"><span>Комментарий к назначению</span><textarea rows={2} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Необязательно" /></label> : null}
      {normalizedError?.type === 'optimistic_lock' && <div className="conflict-reload"><p>{normalizedError.message}</p><Button variant="secondary" onClick={() => void refreshAfterConflict()}>Загрузить актуальные данные</Button></div>}
      {normalizedError && normalizedError.type !== 'optimistic_lock' && <div className="assignment-error" role="alert"><p>{normalizedError.message}</p>{normalizedError.type === 'assignment_failed' && normalizedError.payload?.reason && <p className="assignment-reason">{assignmentReason(normalizedError.payload.reason)}</p>}</div>}
      {result && <div className="assignment-result" role="status"><strong>Назначено автоматически</strong><p>{result.matchType === 'FULL' ? 'Полное' : 'Частичное'} совпадение навыков: {result.matchingSkillsCount} из {result.totalRequiredSkills}. Нагрузка до назначения: {result.developerTaskCount} задач.</p><Button variant="secondary" onClick={async () => { await client.invalidateQueries({ queryKey: queryKeys.tasks.detail(activeTask.id) }); await client.refetchQueries({ queryKey: queryKeys.tasks.detail(activeTask.id) }); onClose(); navigate(`/tasks/${activeTask.id}`) }}>Открыть обновлённую задачу</Button></div>}
      <div className="assignment-actions"><Button variant="secondary" onClick={onClose}>Закрыть</Button><Button variant="secondary" disabled={!activeTask.requiredSkills.length || activeTask.status !== 'NEW' || activeTask.assignee !== null || !candidates.isSuccess || candidates.data.length === 0 || autoAssign.isPending || assign.isPending} onClick={() => autoAssign.mutate(activeTask.id)}>{autoAssign.isPending ? 'Назначаем…' : 'Назначить автоматически'}</Button><Button disabled={selectedId === null || assign.isPending || autoAssign.isPending} onClick={manualAssign}>{assign.isPending ? 'Назначаем…' : 'Назначить выбранному'}</Button></div>
    </div>
  </Modal>
}

export function AssignmentPage() {
  const [selected, setSelected] = useState<TaskResponse | null>(null)
  const tasks = useUnassignedTasks()
  const navigate = useNavigate()
  const client = useQueryClient()
  async function openTask(task: TaskResponse) {
    setSelected(task)
    try { setSelected(await client.fetchQuery({ queryKey: queryKeys.tasks.detail(task.id), queryFn: () => getTask(task.id), staleTime: 0 })) } catch { /* API reports stale version when a write is attempted. */ }
  }
  return <>
    <PageHeader title="Назначение задач" description="Подберите подходящего исполнителя или поручите выбор системе." />
    {tasks.isLoading && <div className="table-shell"><div className="skeleton-row" /><div className="skeleton-row" /><div className="skeleton-row" /></div>}
    {tasks.isError && <StatePanel tone="error" title="Не удалось загрузить неназначенные задачи" description={normalizeError(tasks.error).message} action={<Button variant="secondary" onClick={() => void tasks.refetch()}>Повторить</Button>} />}
    {tasks.data?.length === 0 && <StatePanel title="Все задачи назначены" description="Неназначенных задач сейчас нет. Новые появятся здесь после создания." action={<Button variant="secondary" onClick={() => navigate('/tasks')}>Перейти к задачам</Button>} />}
    {tasks.data && tasks.data.length > 0 && <div className="assignment-workspace"><div className="assignment-list-heading"><h2>Неназначенные задачи</h2><span>{tasks.data.length}</span><button className="table-action" onClick={() => void tasks.refetch()}>Обновить список</button></div><div className="assignment-task-list">{tasks.data.map((task) => <article key={task.id} className="assignment-task-row"><div className="assignment-task-copy"><button className="task-title-button" onClick={() => navigate(`/tasks/${task.id}`)}><strong>{task.title}</strong><small>{task.requiredSkills.length ? [...task.requiredSkills].sort((a, b) => a.name.localeCompare(b.name, 'ru')).map((skill) => skill.name).join(', ') : 'Навыки не указаны'}</small></button><div className="assignment-task-meta"><StatusBadge value={task.priority} label={priorityText[task.priority]} /><span>Задача №{task.id}</span></div></div><Button onClick={() => void openTask(task)}>Подобрать исполнителя</Button></article>)}</div></div>}
    {selected && <AssignmentDialog key={`${selected.id}-${selected.version}`} task={selected} onClose={() => { setSelected(null); void tasks.refetch() }} />}
  </>
}
