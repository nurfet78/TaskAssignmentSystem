import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useDebouncedValue } from '../../shared/lib/useDebouncedValue'
import { normalizeError } from '../../shared/api/errors'
import { Button } from '../../shared/components/Button'
import { Modal } from '../../shared/components/Modal'
import { PageHeader } from '../../shared/components/PageHeader'
import { StatePanel } from '../../shared/components/StatePanel'
import { StatusBadge, notify } from '../../shared/components/Feedback'
import { useTasks, useCreateTask } from '../../entities/task/queries'
import { useDevelopers } from '../../entities/developer/queries'
import { useSkills } from '../../entities/skill/queries'
import type { TaskPriority, TaskStatus } from '../../shared/api/types'
import type { CreateTaskRequest, TaskListParams } from '../../entities/task/api'

const PAGE_SIZE = 20
const statusLabels: Record<TaskStatus, string> = { NEW: 'Новая', IN_PROGRESS: 'В работе', DONE: 'Готово', CANCELLED: 'Отменена' }
const priorityLabels: Record<TaskPriority, string> = { LOW: 'Низкий', MEDIUM: 'Средний', HIGH: 'Высокий', CRITICAL: 'Критический' }
const statusOptions: (TaskStatus | '')[] = ['', 'NEW', 'IN_PROGRESS', 'DONE', 'CANCELLED']
const priorityOptions: (TaskPriority | '')[] = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW']

function TaskForm({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [skillIds, setSkillIds] = useState<number[]>([])
  const [skillSearch, setSkillSearch] = useState('')
  const [formError, setFormError] = useState('')
  const skillQuery = useDebouncedValue(skillSearch.trim(), 250)
  const skills = useSkills({ q: skillQuery || undefined, page: 0, size: 100, sort: 'name,asc' })
  const createTask = useCreateTask()
  const error = createTask.error ? normalizeError(createTask.error) : null
  const fieldError = (field: string) => error?.fieldErrors.find((item) => item.field === field)?.message

  useEffect(() => {
    if (!createTask.isSuccess) return
    notify('Задача создана.')
    onClose()
  }, [createTask.isSuccess, onClose])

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
    const data: CreateTaskRequest = { title: normalizedTitle, description: description || null, priority, skillIds }
    createTask.mutate(data)
  }

  return <Modal title="Новая задача" onClose={onClose}>
    <form className="skill-form" onSubmit={submit} noValidate>
      <label className="form-field"><span>Название <span className="required-mark">*</span></span><input autoFocus value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} aria-invalid={Boolean(formError || fieldError('title'))} placeholder="Например, настроить CI" /><small className="field-hint">{title.length} из 200 символов</small>{(formError || fieldError('title')) && <small className="field-error">{formError || fieldError('title')}</small>}</label>
      <label className="form-field"><span>Описание</span><textarea rows={4} value={description} maxLength={2000} onChange={(event) => setDescription(event.target.value)} placeholder="Контекст и ожидаемый результат" /><small className="field-hint">{description.length} из 2000 символов</small>{fieldError('description') && <small className="field-error">{fieldError('description')}</small>}</label>
      <label className="form-field"><span>Приоритет</span><select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>{priorityOptions.filter(Boolean).map((option) => <option key={option} value={option}>{priorityLabels[option as TaskPriority]}</option>)}</select></label>
      <fieldset className="skill-picker"><legend>Требуемые навыки</legend><label className="skill-picker__search search-field"><span aria-hidden="true">⌕</span><span className="sr-only">Поиск навыков</span><input value={skillSearch} maxLength={100} onChange={(event) => setSkillSearch(event.target.value)} placeholder="Найти навык…" /></label>{skills.isLoading && <p className="field-hint">Загружаем навыки…</p>}{skills.isError && <p className="field-error">Не удалось загрузить навыки. Повторите попытку позже.</p>}{skills.data?.content.map((skill) => <label key={skill.id} className="check-option"><input type="checkbox" checked={skillIds.includes(skill.id)} onChange={() => toggleSkill(skill.id)} /><span>{skill.name}</span></label>)}{skills.data?.totalElements === 0 && <p className="field-hint">Навыков по запросу не найдено.</p>}</fieldset>
      {formError && <p className="form-error-summary" role="alert">{formError}</p>}
      {error && <p className="form-error-summary" role="alert">{error.message}</p>}
      <div className="form-actions"><Button variant="secondary" type="button" onClick={onClose}>Отмена</Button><Button type="submit" disabled={createTask.isPending || skills.isLoading || skills.isError}>{createTask.isPending ? 'Создаём…' : 'Создать задачу'}</Button></div>
    </form>
  </Modal>
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export function TasksPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const [status, setStatus] = useState<TaskStatus | ''>('')
  const [priority, setPriority] = useState<TaskPriority | ''>('')
  const [assigneeId, setAssigneeId] = useState('')
  const [sort, setSort] = useState('createdAt,desc')
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const developers = useDevelopers({ activeOnly: false, page: 0, size: 100, sort: 'id,asc' })
  const navigate = useNavigate()
  const params: TaskListParams = { status: status || undefined, priority: priority || undefined, assigneeId: assigneeId ? Number(assigneeId) : undefined, q: debouncedSearch || undefined, page, size: PAGE_SIZE, sort }
  const tasks = useTasks(params)
  const resetToFirstPage = () => setPage(0)

  return <>
    <PageHeader title="Задачи" description="Поиск, фильтрация и управление задачами." actions={<Button onClick={() => setFormOpen(true)}>Создать задачу</Button>} />
    <section className="task-filters" aria-label="Поиск и фильтры задач">
      <label className="search-field task-search"><span className="search-field__icon" aria-hidden="true">⌕</span><span className="sr-only">Поиск задач по названию</span><input maxLength={200} value={search} onChange={(event) => { setSearch(event.target.value); resetToFirstPage() }} placeholder="Найти задачу…" />{search && <button className="clear-search" onClick={() => { setSearch(''); resetToFirstPage() }} aria-label="Очистить поиск">×</button>}</label>
      <label className="filter-field"><span>Статус</span><select value={status} onChange={(event) => { setStatus(event.target.value as TaskStatus | ''); resetToFirstPage() }}>{statusOptions.map((option) => <option key={option || 'all'} value={option}>{option ? statusLabels[option] : 'Все статусы'}</option>)}</select></label>
      <label className="filter-field"><span>Приоритет</span><select value={priority} onChange={(event) => { setPriority(event.target.value as TaskPriority | ''); resetToFirstPage() }}>{priorityOptions.map((option) => <option key={option || 'all'} value={option}>{option ? priorityLabels[option] : 'Все приоритеты'}</option>)}</select></label>
      <label className="filter-field filter-field--assignee"><span>Исполнитель</span><select value={assigneeId} onChange={(event) => { setAssigneeId(event.target.value); resetToFirstPage() }}><option value="">Любой исполнитель</option>{developers.data?.content.map((developer) => <option key={developer.id} value={developer.id}>{developer.fullName}</option>)}{assigneeId && developers.data && !developers.data.content.some((developer) => developer.id === Number(assigneeId)) && <option value={assigneeId}>Исполнитель #{assigneeId}</option>}</select></label>
      <label className="filter-field"><span>Сортировка</span><select value={sort} onChange={(event) => { setSort(event.target.value); resetToFirstPage() }}><option value="createdAt,desc">Сначала новые</option><option value="createdAt,asc">Сначала старые</option><option value="title,asc">По названию</option><option value="updatedAt,desc">Недавно изменены</option></select></label>
    </section>
    {(status || priority || assigneeId || debouncedSearch) && <div className="active-filters"><span>Фильтры применены</span><button className="table-action" onClick={() => { setStatus(''); setPriority(''); setAssigneeId(''); setSearch(''); setPage(0) }}>Сбросить</button></div>}
    {tasks.isLoading && <div className="table-shell" aria-label="Загрузка задач">{[0, 1, 2, 3, 4].map((index) => <div key={index} className="skeleton-row" />)}</div>}
    {tasks.isError && <StatePanel tone="error" title="Не удалось загрузить задачи" description={normalizeError(tasks.error).message} action={<Button variant="secondary" onClick={() => void tasks.refetch()}>Повторить загрузку</Button>} />}
    {tasks.isSuccess && tasks.data.content.length === 0 && <StatePanel title={debouncedSearch || status || priority || assigneeId ? 'Задачи не найдены' : 'Задач пока нет'} description={debouncedSearch || status || priority || assigneeId ? 'Измените условия поиска или сбросьте фильтры.' : 'Создайте задачу, чтобы начать работу.'} action={debouncedSearch || status || priority || assigneeId ? <Button variant="secondary" onClick={() => { setSearch(''); setStatus(''); setPriority(''); setAssigneeId(''); setPage(0) }}>Сбросить фильтры</Button> : <Button onClick={() => setFormOpen(true)}>Создать задачу</Button>} />}
    {tasks.data && tasks.data.content.length > 0 && <>
      <div className="table-shell"><table className="data-table tasks-table"><thead><tr><th scope="col">Задача</th><th scope="col">Статус</th><th scope="col">Приоритет</th><th scope="col">Исполнитель</th><th scope="col">Обновлена</th></tr></thead><tbody>{tasks.data.content.map((task) => <tr key={task.id} onClick={() => navigate(`/tasks/${task.id}`)} className="task-row">
        <td data-label="Задача"><button className="task-title-button" onClick={(event) => { event.stopPropagation(); navigate(`/tasks/${task.id}`) }}><strong>{task.title}</strong><small>{task.requiredSkills.length ? [...task.requiredSkills].sort((a, b) => a.name.localeCompare(b.name, 'ru')).map((skill) => skill.name).join(', ') : 'Навыки не указаны'}</small></button></td>
        <td data-label="Статус"><StatusBadge value={task.status} label={statusLabels[task.status]} /></td>
        <td data-label="Приоритет"><StatusBadge value={task.priority} label={priorityLabels[task.priority]} /></td>
        <td data-label="Исполнитель">{task.assignee ? <button className="inline-person" onClick={(event) => { event.stopPropagation(); navigate(`/developers/${task.assignee!.id}`) }}>{task.assignee.fullName}</button> : <span className="field-hint">Не назначен</span>}</td>
        <td data-label="Обновлена"><span className="date-cell">{formatDate(task.updatedAt)}</span></td>
      </tr>)}</tbody></table></div>
      <div className="pagination"><span>{tasks.data.totalElements} задач · страница {tasks.data.page + 1} из {Math.max(tasks.data.totalPages, 1)}</span><div className="pagination__buttons"><Button variant="secondary" disabled={page === 0 || tasks.isFetching} onClick={() => setPage((current) => Math.max(0, current - 1))}>Назад</Button><Button variant="secondary" disabled={tasks.data.last || tasks.isFetching} onClick={() => setPage((current) => current + 1)}>Далее</Button></div></div>
    </>}
    {formOpen && <TaskForm onClose={() => setFormOpen(false)} />}
  </>
}
