import { useUi } from '../../stores/uiStore'
import { CalendarIcon, CheckIcon, GearIcon, SunIcon, MoonIcon } from '../../components/icons'
import { ipcInvoke } from '../../api/client'
import { useToasts } from '../../stores/toastStore'

export function Sidebar() {
  const view = useUi((state) => state.view)
  const setView = useUi((state) => state.setView)
  const setSettingsOpen = useUi((state) => state.setSettingsOpen)
  const pushToast = useToasts((state) => state.push)
  const calendar = ['day', 'week', 'month', 'agenda'].includes(view)
  return (
    <aside className="app-sidebar">
      <div className="flex h-20 shrink-0 items-center justify-center text-accent" aria-label="OpenSkyLight"><SunIcon size={30} /></div>
      <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-2 px-2">
        <button type="button" onClick={() => setView('home')} aria-current={view === 'home' ? 'page' : undefined} className={`sidebar-button ${view === 'home' ? 'sidebar-button-active' : ''}`}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 10L12 3L21 10V21H15V14H9V21H3Z" /></svg>
          Home
        </button>
        <button type="button" onClick={() => setView('week')} aria-current={calendar ? 'page' : undefined} className={`sidebar-button ${calendar ? 'sidebar-button-active' : ''}`}>
          <CalendarIcon size={24} />Calendar
        </button>
        <button type="button" onClick={() => setView('chores')} aria-current={view === 'chores' ? 'page' : undefined} className={`sidebar-button ${view === 'chores' ? 'sidebar-button-active' : ''}`}>
          <CheckIcon size={24} />Chores
        </button>
        <button type="button" onClick={() => setView('lists')} aria-current={view === 'lists' ? 'page' : undefined} className={`sidebar-button ${view === 'lists' ? 'sidebar-button-active' : ''}`}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8H16M8 12H16M8 16H13" /></svg>
          Lists
        </button>
      </nav>
      <button type="button" aria-label="Sleep display" onClick={() => void ipcInvoke('kiosk:sleepNow', undefined).catch(() => pushToast('Could not put the display to sleep'))} className="sidebar-button mx-2 mb-2"><MoonIcon size={24} />Sleep</button>
      <button type="button" aria-label="Settings" onClick={() => setSettingsOpen(true)} className="sidebar-button mx-2 mb-4"><GearIcon size={24} />Settings</button>
    </aside>
  )
}
