import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'

type IconName = 'overview' | 'tasks' | 'team' | 'assign' | 'reports' | 'skills' | 'menu' | 'close' | 'search'

function Icon({ name }: { name: IconName }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const paths: Record<IconName, ReactNode> = {
    overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.2" /><rect x="13.5" y="3.5" width="7" height="4" rx="1.2" /><rect x="13.5" y="10.5" width="7" height="10" rx="1.2" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.2" /></>,
    tasks: <><path d="M8 6h12M8 12h12M8 18h12" /><path d="m3 6 1.2 1.2L6.5 5M3 12l1.2 1.2L6.5 11M3 18l1.2 1.2L6.5 17" /></>,
    team: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 20c.3-3.1 2.2-5 5.5-5s5.2 1.9 5.5 5M16 5.2a3.2 3.2 0 0 1 0 6.1M17 15c2.2.5 3.4 2.1 3.6 4.5" /></>,
    assign: <><path d="M4 5h10M4 12h6M4 19h10" /><circle cx="17" cy="12" r="3.5" /><path d="m15.7 12 1 1 2-2.2" /></>,
    reports: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    skills: <><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4.5 4.5" /></>,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" {...common}>{paths[name]}</svg>
}

const navigation: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Обзор', icon: 'overview', end: true },
  { to: '/tasks', label: 'Задачи', icon: 'tasks' },
  { to: '/developers', label: 'Разработчики', icon: 'team' },
  { to: '/assignment', label: 'Назначение', icon: 'assign' },
  { to: '/statistics', label: 'Статистика', icon: 'reports' },
  { to: '/skills', label: 'Навыки', icon: 'skills' },
]

const pageTitles: Record<string, string> = {
  '/': 'Обзор',
  '/tasks': 'Задачи',
  '/developers': 'Разработчики',
  '/assignment': 'Назначение задач',
  '/statistics': 'Статистика',
  '/skills': 'Справочник навыков',
}

function Sidebar({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  return (
    <aside className={`sidebar${mobile ? ' sidebar--mobile' : ''}`} aria-label="Главная навигация">
      <NavLink to="/" className="brand" onClick={onNavigate}>
        <span className="brand__mark" aria-hidden="true"><span /><span /><span /></span>
        <span className="brand__text">Task<span>flow</span></span>
      </NavLink>
      <div className="sidebar__caption">Рабочее пространство</div>
      <nav className="nav-list">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar__footer">
        <span className="connection-dot" />
        <span>Система управления задачами</span>
      </div>
    </aside>
  )
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? (pathname.startsWith('/tasks/') ? 'Карточка задачи' : pathname.startsWith('/developers/') ? 'Профиль разработчика' : 'Страница не найдена')

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" aria-label="Открыть навигацию" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Icon name="menu" />
          </button>
          <div className="topbar__title">{title}</div>
          <div className="topbar__right">
            <span className="topbar__status"><span className="connection-dot" /> Локальная система</span>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
      {menuOpen && <div className="mobile-drawer-layer">
        <button className="drawer-backdrop" aria-label="Закрыть меню" onClick={() => setMenuOpen(false)} />
        <div className="mobile-drawer">
          <div className="mobile-drawer__head">
            <span className="sidebar__caption">Навигация</span>
            <button className="icon-button" aria-label="Закрыть меню" onClick={() => setMenuOpen(false)}><Icon name="close" /></button>
          </div>
          <Sidebar mobile onNavigate={() => setMenuOpen(false)} />
        </div>
      </div>}
    </div>
  )
}
