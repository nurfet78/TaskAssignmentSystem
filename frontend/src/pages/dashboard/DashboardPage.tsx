import { Link, useNavigate } from 'react-router'
import { PageHeader } from '../../shared/components/PageHeader'
import { StatePanel } from '../../shared/components/StatePanel'
import { StatusBadge } from '../../shared/components/Feedback'
import { Button } from '../../shared/components/Button'
import { normalizeError } from '../../shared/api/errors'
import { useDevelopers } from '../../entities/developer/queries'
import { useTaskStatistics, useUnassignableTasks } from '../../entities/task/queries'
import type { TaskPriority, TaskStatus } from '../../shared/api/types'

const statusInfo: Record<TaskStatus, { label: string; color: string }> = { NEW: { label: 'Новые', color: '#4778a8' }, IN_PROGRESS: { label: 'В работе', color: '#a46d1b' }, DONE: { label: 'Готово', color: '#278260' }, CANCELLED: { label: 'Отменены', color: '#78838a' } }
const priorityLabels: Record<TaskPriority, string> = { CRITICAL: 'Критический', HIGH: 'Высокий', MEDIUM: 'Средний', LOW: 'Низкий' }
function LoadingRows({ count = 3 }: { count?: number }) { return <div className="dashboard-loading" aria-label="Загрузка данных">{Array.from({ length: count }, (_, index) => <div className="report-skeleton" key={index} />)}</div> }

export function DashboardPage() {
  const statistics = useTaskStatistics()
  const blocked = useUnassignableTasks()
  const developers = useDevelopers({ activeOnly: true, page: 0, size: 100, sort: 'id,asc' })
  const navigate = useNavigate()
  const busiest = (developers.data?.content ?? []).filter((developer) => developer.activeTaskCount > 0).sort((a, b) => b.activeTaskCount - a.activeTaskCount).slice(0, 5)
  return <>
    <PageHeader title="Обзор" description="Сводка по задачам и текущей нагрузке команды." actions={<Button variant="secondary" onClick={() => navigate('/tasks')}>Все задачи</Button>} />
    {statistics.isLoading && <LoadingRows count={1} />}
    {statistics.isError && <StatePanel tone="error" title="Не удалось загрузить сводку" description={normalizeError(statistics.error).message} action={<Button variant="secondary" onClick={() => void statistics.refetch()}>Повторить</Button>} />}
    {statistics.data && <section className="dashboard-kpis" aria-label="Общее количество задач"><div className="dashboard-total"><span>Всего задач</span><strong>{statistics.data.totalTasks}</strong><Link to="/statistics">Подробная статистика</Link></div>{statistics.data.byStatus.map((entry) => <div className="dashboard-kpi" key={entry.status}><span className="dashboard-kpi__marker" style={{ backgroundColor: statusInfo[entry.status].color }} /><div><span>{statusInfo[entry.status].label}</span><strong>{entry.count}</strong></div><small>{entry.percent.toFixed(1)}%</small></div>)}</section>}
    <div className="dashboard-columns">
      <section className="report-panel"><div className="report-panel__heading"><div><h2>По статусам</h2><p>Распределение всех задач</p></div><Link to="/tasks">Открыть задачи</Link></div>{statistics.isLoading && <LoadingRows />}{statistics.isError && <p className="report-inline-error">{normalizeError(statistics.error).message}</p>}{statistics.data?.totalTasks === 0 && <p className="report-empty">Задач пока нет. Создайте первую, чтобы увидеть распределение.</p>}{statistics.data && statistics.data.totalTasks > 0 && <div className="distribution-list">{statistics.data.byStatus.map((entry) => <div className="distribution-row" key={entry.status}><div className="distribution-row__label"><span>{statusInfo[entry.status].label}</span><strong>{entry.count}</strong></div><div className="distribution-track"><span style={{ width: `${Math.min(100, Math.max(0, entry.percent))}%`, background: statusInfo[entry.status].color }} /></div><small>{entry.percent.toFixed(1)}%</small></div>)}</div>}</section>
      <section className="report-panel"><div className="report-panel__heading"><div><h2>По приоритетам</h2><p>Во всех статусах</p></div></div>{statistics.isLoading && <LoadingRows />}{statistics.isError && <p className="report-inline-error">{normalizeError(statistics.error).message}</p>}{statistics.data?.totalTasks === 0 && <p className="report-empty">Данные появятся вместе с первыми задачами.</p>}{statistics.data && statistics.data.totalTasks > 0 && <div className="priority-list">{statistics.data.byPriority.map((entry) => <div className="priority-row" key={entry.priority}><StatusBadge value={entry.priority} label={priorityLabels[entry.priority]} /><strong>{entry.count}</strong><span className="priority-row__track"><i style={{ width: `${Math.min(100, Math.max(0, entry.percent))}%` }} /></span><small>{entry.percent.toFixed(1)}%</small></div>)}</div>}</section>
    </div>
    <div className="dashboard-columns dashboard-columns--lower">
      <section className="report-panel"><div className="report-panel__heading"><div><h2>Не удаётся назначить</h2><p>Новые задачи без подходящего активного исполнителя</p></div><Link to="/assignment">Раздел назначения</Link></div>{blocked.isLoading && <LoadingRows />}{blocked.isError && <div className="report-inline-error"><p>{normalizeError(blocked.error).message}</p><Button variant="secondary" onClick={() => void blocked.refetch()}>Повторить</Button></div>}{blocked.data?.length === 0 && <p className="report-empty">Сейчас все подходящие задачи можно назначить.</p>}{blocked.data && blocked.data.length > 0 && <ul className="blocked-list">{blocked.data.slice(0, 5).map((task) => <li key={task.taskId}><Link to={`/tasks/${task.taskId}`}><strong>{task.title}</strong><span>Нужно навыков: {task.requiredSkillsCount}</span></Link><StatusBadge value={task.priority} label={priorityLabels[task.priority]} /></li>)}</ul>}</section>
      <section className="report-panel"><div className="report-panel__heading"><div><h2>Текущая нагрузка</h2><p>Активные задачи у разработчиков</p></div><Link to="/developers">Команда</Link></div>{developers.isLoading && <LoadingRows />}{developers.isError && <div className="report-inline-error"><p>{normalizeError(developers.error).message}</p><Button variant="secondary" onClick={() => void developers.refetch()}>Повторить</Button></div>}{developers.data && busiest.length === 0 && <p className="report-empty">У активных разработчиков нет задач в работе.</p>}{developers.data && busiest.length > 0 && <div className="workload-list">{busiest.map((developer) => <Link className="workload-row" to={`/developers/${developer.id}`} key={developer.id}><span className="workload-row__name">{developer.fullName}</span><span className="workload-track"><i style={{ width: `${Math.min(100, (developer.activeTaskCount / Math.max(...busiest.map((item) => item.activeTaskCount))) * 100)}%` }} /></span><strong>{developer.activeTaskCount}</strong></Link>)}</div>}</section>
    </div>
  </>
}
