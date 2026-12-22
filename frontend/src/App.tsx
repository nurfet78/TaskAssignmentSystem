import { NavLink, Route, Routes } from 'react-router'
import { AppShell } from './shared/layout/AppShell'
import { PageHeader } from './shared/components/PageHeader'
import { StatePanel } from './shared/components/StatePanel'
import { SkillsPage } from './pages/skills/SkillsPage'
import { DevelopersPage } from './pages/developers/DevelopersPage'
import { TasksPage } from './pages/tasks/TasksPage'
import { TaskDetailsPage } from './pages/tasks/TaskDetailsPage'
import { AssignmentPage } from './pages/assignment/AssignmentPage'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { StatisticsPage } from './pages/statistics/StatisticsPage'
import { ToastRegion } from './shared/components/Feedback'

function NotFoundPage() {
  return <><PageHeader title="Страница не найдена" /><StatePanel title="Такого раздела нет" description="Проверьте адрес или выберите раздел в боковой навигации." action={<NavLink className="text-link" to="/">Вернуться к обзору</NavLink>} /></>
}

export default function App() {
  return <>
    <ToastRegion />
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="tasks/:id" element={<TaskDetailsPage />} />
        <Route path="developers" element={<DevelopersPage />} />
        <Route path="developers/:id" element={<DevelopersPage />} />
        <Route path="assignment" element={<AssignmentPage />} />
        <Route path="statistics" element={<StatisticsPage />} />
        <Route path="skills" element={<SkillsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  </>
}
