import { themeLabel, type ThemePreference } from '@/lib/theme'
import { useTheme } from './ThemeProvider'
import './theme-toggle.css'

const OPTIONS: ThemePreference[] = ['light', 'system', 'dark']

type Props = {
  /** Compact icon cycle button for tight headers */
  compact?: boolean
}

export function ThemeToggle({ compact = false }: Props) {
  const { preference, setPreference, cycle, resolved } = useTheme()

  if (compact) {
    return (
      <button
        type="button"
        className="theme-toggle theme-toggle--compact"
        onClick={cycle}
        title={`Theme: ${themeLabel(preference)} (${resolved})`}
        aria-label={`Theme ${themeLabel(preference)}. Click to cycle light, dark, auto.`}
      >
        <ThemeIcon preference={preference} />
        <span className="theme-toggle__compact-label">{themeLabel(preference)}</span>
      </button>
    )
  }

  return (
    <div className="theme-toggle" role="group" aria-label="Color theme">
      {OPTIONS.map((opt) => (
        <button
          key={opt}
          type="button"
          className={`theme-toggle__opt${preference === opt ? ' theme-toggle__opt--on' : ''}`}
          onClick={() => setPreference(opt)}
          aria-pressed={preference === opt}
        >
          <ThemeIcon preference={opt} />
          <span>{themeLabel(opt)}</span>
        </button>
      ))}
    </div>
  )
}

function ThemeIcon({ preference }: { preference: ThemePreference }) {
  if (preference === 'light') {
    return (
      <svg className="theme-toggle__ico" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  if (preference === 'dark') {
    return (
      <svg className="theme-toggle__ico" viewBox="0 0 24 24" aria-hidden>
        <path
          d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 7 7 0 1 0 20.5 14.2Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  return (
    <svg className="theme-toggle__ico" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M12 3.75v16.5" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12 3.75a8.25 8.25 0 0 1 0 16.5Z"
        fill="currentColor"
        opacity="0.35"
      />
    </svg>
  )
}
