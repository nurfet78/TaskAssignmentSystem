import { Link, useNavigate } from 'react-router'
import { PageHeader } from '../../shared/components/PageHeader'
import { StatePanel } from '../../shared/components/StatePanel'
import { StatusBadge } from '../../shared/components/Feedback'
import { Button } from '../../shared/components/Button'
import { normalizeError } from '../../shared/api/errors'
import { useTaskStatistics } from '../../entities/task/queries'
import type { TaskPriority, TaskStatus } from '../../shared/api/types'

const statusInfo: Record<TaskStatus, { label: string; color: string }> = { NEW: { label: 'Новые', color: '#4778a8' }, IN_PROGRESS: { label: 'В работе', color: '#a46d1b' }, DONE: { label: 'Готово', color: '#278260' }, CANCELLED: { label: 'Отменены', color: '#78838a' } }
const priorityLabels: Record<TaskPriority, string> = { CRITICAL: 'Критический', HIGH: 'Высокий', MEDIUM: 'Средний', LOW: 'Низкий' }

export function StatisticsPage() {
  const statistics = useTaskStatistics()
  const navigate = useNavigate()
  const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
  return <>
    <PageHeader title="Статистика" description="Распределение задач и время выполнения по приоритетам." actions={<Button variant="secondary" onClick={() => void statistics.refetch()}>Обновить данные</Button>} />
    {statistics.isLoading && <div className="statistics-loading"><div /><div /><div /></div>}
    {statistics.isError && <StatePanel tone="error" title="Не удалось загрузить статистику" description={normalizeError(statistics.error).message} action={<Button variant="secondary" onClick={() => void statistics.refetch()}>Повторить</Button>} />}
    {statistics.data && <>
      <section className="statistics-summary"><div className="statistics-total"><span>Всего задач</span><strong>{statistics.data.totalTasks}</strong><p>Учитываются все статусы.</p></div><div className="statistics-note"><span>Как читать отчёт</span><p>Время выполнения считается только для задач со статусом «Готово». Отменённые задачи в него не входят.</p><Link to="/tasks">Открыть список задач</Link></div></section>
      {statistics.data.totalTasks === 0 ? <StatePanel title="Статистика появится после создания задач" description="Пока нет данных для распределения по статусам или приоритетам." action={<Button onClick={() => navigate('/tasks')}>Создать задачу</Button>} /> : <div className="statistics-grid">
        <section className="report-panel"><div className="report-panel__heading"><div><h2>Статусы</h2><p>Доли от общего числа задач</p></div></div><div className="statistics-bars">{statistics.data.byStatus.map((entry) => <div className="statistics-bar-row" key={entry.status}><div className="statistics-label"><span className="status-swatch" style={{ backgroundColor: statusInfo[entry.status].color }} /><strong>{statusInfo[entry.status].label}</strong><small>{entry.count}</small></div><div className="statistics-track"><i style={{ width: `${Math.min(100, Math.max(0, entry.percent))}%`, backgroundColor: statusInfo[entry.status].color }} /></div><span className="statistics-percent">{numberFormat.format(entry.percent)}%</span></div>)}</div></section>
        <section className="report-panel"><div className="report-panel__heading"><div><h2>Приоритеты</h2><p>Все задачи, независимо от статуса</p></div></div><div className="statistics-bars">{statistics.data.byPriority.map((entry) => <div className="statistics-bar-row" key={entry.priority}><div className="statistics-label"><StatusBadge value={entry.priority} label={priorityLabels[entry.priority]} /><small>{entry.count}</small></div><div className="statistics-track"><i className={`priority-fill priority-fill--${entry.priority.toLowerCase()}`} style={{ width: `${Math.min(100, Math.max(0, entry.percent))}%` }} /></div><span className="statistics-percent">{numberFormat.format(entry.percent)}%</span></div>)}</div></section>
        <section className="report-panel statistics-completion"><div className="report-panel__heading"><div><h2>Время выполнения</h2><p>От создания до статуса «Готово»; часы</p></div></div><div className="completion-table"><div className="completion-table__head"><span>Приоритет</span><span>Завершено</span><span>Среднее</span><span>Мин. / макс.</span></div>{statistics.data.completionByPriority.map((entry) => <div className="completion-table__row" key={entry.priority}><StatusBadge value={entry.priority} label={priorityLabels[entry.priority]} /><strong>{entry.completedTasks}</strong>{entry.avgHours === null ? <span className="completion-empty">Нет завершённых</span> : <><span>{numberFormat.format(entry.avgHours)} ч</span><span>{entry.minHours === null || entry.maxHours === null ? '—' : `${numberFormat.format(entry.minHours)} / ${numberFormat.format(entry.maxHours)} ч`}</span></>}</div>)}</div><p className="completion-footnote">Если задач в статусе «Готово» нет, время не рассчитывается.</p></section>
      </div>}
    </>}
  </>
}
