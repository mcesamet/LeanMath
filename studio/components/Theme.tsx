import { useEffect, useState } from 'react'
import { Moon, Sun, Monitor } from 'lucide-react'

type Preference = 'system' | 'light' | 'dark'
const key = 'leanmath.theme'
const options = [
  ['system', 'System', Monitor],
  ['light', 'Light', Sun],
  ['dark', 'Dark', Moon],
] as const

export function useTheme() {
  const [preference, setPreference] = useState<Preference>('system')
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function sync() {
      const value = document.documentElement.dataset.theme
      const pref = value === 'dark' || value === 'light' ? value : 'system'
      setPreference(pref)
      setDark(pref === 'dark' || (pref === 'system' && media.matches))
    }
    function storage(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return
      document.documentElement.dataset.theme = event.newValue ?? 'system'
      sync()
    }
    sync()
    media.addEventListener('change', sync)
    window.addEventListener('storage', storage)
    return () => {
      media.removeEventListener('change', sync)
      window.removeEventListener('storage', storage)
    }
  }, [])
  function choose(pref: Preference) {
    document.documentElement.dataset.theme = pref
    setPreference(pref)
    setDark(
      pref === 'dark' ||
        (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches),
    )
    try {
      localStorage.setItem(key, pref)
    } catch {
      /* Theme still works with browser storage disabled. */
    }
  }
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme'
  const toggle = (
    <button
      className="icon themeToggle"
      title={label}
      aria-label={label}
      onClick={() => choose(dark ? 'light' : 'dark')}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  )
  const settings = (
    <div className="line appearance">
      <div>
        <b>Appearance</b>
        <small>Applies to Studio in this browser</small>
      </div>
      <div role="group" aria-label="Theme">
        {options.map(([value, title, Icon]) => (
          <button key={value} aria-pressed={preference === value} onClick={() => choose(value)}>
            <Icon />
            {title}
          </button>
        ))}
      </div>
    </div>
  )
  return { toggle, settings }
}
