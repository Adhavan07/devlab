import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Terminal, Cpu, GitBranch, Shield, Cloud, Bot, Lock } from 'lucide-react'
import { scenarioApi, type Scenario } from '../../api/client'
import styles from './Dashboard.module.css'

const TRACKS = [
  { id: 'all',        label: 'All Tracks',   icon: null },
  { id: 'devops',     label: 'DevOps',        icon: Terminal,  color: 'var(--track-devops)' },
  { id: 'mlops',      label: 'MLOps',         icon: Cpu,       color: 'var(--track-mlops)' },
  { id: 'aiops',      label: 'AIOps',         icon: Bot,       color: 'var(--track-aiops)' },
  { id: 'gitops',     label: 'GitOps',        icon: GitBranch, color: 'var(--track-gitops)' },
  { id: 'devsecops',  label: 'DevSecOps',     icon: Shield,    color: 'var(--track-devsecops)' },
  { id: 'cloud',      label: 'Cloud',         icon: Cloud,     color: 'var(--track-cloud)' },
  { id: 'cloudsec',   label: 'Cloud Security',icon: Lock,      color: 'var(--track-cloudsec)' },
]

export default function Dashboard() {
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [activeTrack, setActiveTrack] = useState('all')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    scenarioApi.list()
      .then(r => setScenarios(r.data.scenarios))
      .catch(() => setScenarios([]))
      .finally(() => setLoading(false))
  }, [])

  const filtered = activeTrack === 'all'
    ? scenarios
    : scenarios.filter(s => s.track === activeTrack)

  return (
    <div className={styles.layout}>
      {/* ── Sidebar ─────────────────────────────────── */}
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>⬡</span>
          <span className={styles.logoText}>DevLab</span>
        </div>
        <nav className={styles.nav}>
          {TRACKS.map(t => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                className={`${styles.navItem} ${activeTrack === t.id ? styles.navActive : ''}`}
                style={activeTrack === t.id && t.color ? { '--accent': t.color } as any : {}}
                onClick={() => setActiveTrack(t.id)}
              >
                {Icon && <Icon size={15} />}
                {t.label}
              </button>
            )
          })}
        </nav>
        <div className={styles.sidebarFooter}>
          <p className={styles.footerLine}>v1.0.0 · Local build</p>
          <p className={styles.footerLine}>
            {scenarios.length} scenario{scenarios.length !== 1 ? 's' : ''}
          </p>
        </div>
      </aside>

      {/* ── Main content ────────────────────────────── */}
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.heading}>
              {activeTrack === 'all' ? 'All Labs' : TRACKS.find(t => t.id === activeTrack)?.label}
            </h1>
            <p className={styles.subheading}>
              Real-world scenarios. Fix it. Understand it. Own it.
            </p>
          </div>
        </header>

        {loading ? (
          <div className={styles.loading}>
            <span className={styles.spinner} />
            Loading scenarios...
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.empty}>
            <p>No scenarios found for this track yet.</p>
            <p className={styles.text_muted}>Add a scenario.yaml to /scenarios/{activeTrack}/</p>
          </div>
        ) : (
          <div className={styles.grid}>
            {filtered.map(s => (
              <ScenarioCard
                key={s.id}
                scenario={s}
                onClick={() => navigate(`/lab/${s.track}/${s.slug}`)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function ScenarioCard({ scenario: s, onClick }: { scenario: Scenario; onClick: () => void }) {
  const trackColor = `var(--track-${s.track})`
  return (
    <div className={styles.card} onClick={onClick} style={{ '--track-color': trackColor } as any}>
      <div className={styles.cardTop}>
        <span className={styles.trackBadge} style={{ color: trackColor }}>
          {s.track.toUpperCase()}
        </span>
        <span className={`badge badge-${s.difficulty}`}>{s.difficulty}</span>
      </div>
      <h3 className={styles.cardTitle}>{s.title}</h3>
      <p className={styles.cardDesc}>{s.description}</p>
      <div className={styles.cardFooter}>
        <span className={styles.duration}>⏱ {s.duration_minutes}m</span>
        <div className={styles.tags}>
          {s.tags.slice(0, 3).map(tag => (
            <span key={tag} className={styles.tag}>{tag}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
