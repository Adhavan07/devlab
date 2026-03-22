import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Play, RotateCcw, Square, CheckCircle, ChevronDown, ChevronRight, Lightbulb } from 'lucide-react'
import { scenarioApi, labApi, evalApi } from '../../api/client'
import { useLabStore } from '../../store/labStore'
import LogViewer from '../LogViewer/LogViewer'
import EvalPanel from '../EvalPanel/EvalPanel'

export default function LabView() {
  const { track, slug } = useParams<{ track: string; slug: string }>()
  const navigate = useNavigate()
  const { activeScenario, setActiveScenario, session, setSession, serviceStatuses,
    setServiceStatuses, evalResult, setEvalResult, isStartingLab, setIsStartingLab,
    isChecking, setIsChecking, hintsRevealed, revealHint } = useLabStore()
  const [activeTab, setActiveTab] = useState<'scenario'|'logs'|'eval'>('scenario')
  const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string|null>(null)

  useEffect(() => {
    if (!track || !slug) return
    scenarioApi.get(track, slug).then(r => setActiveScenario(r.data)).catch(() => setError('Failed to load scenario'))
  }, [track, slug])

  useEffect(() => {
    if (!session) return
    const t = setInterval(async () => {
      try { const r = await labApi.status(session.session_id); setServiceStatuses(r.data.services) } catch {}
    }, 5000)
    return () => clearInterval(t)
  }, [session])

  const handleStart = async () => {
    if (!activeScenario) return
    setIsStartingLab(true); setError(null)
    try {
      const r = await labApi.start(activeScenario.id)
      setSession(r.data); setServiceStatuses(r.data.services); setActiveTab('logs')
    } catch (e: any) { setError(e.response?.data?.detail || 'Failed to start lab') }
    finally { setIsStartingLab(false) }
  }

  const handleStop = async () => {
    if (!session) return
    await labApi.stop(session.session_id)
    setSession(null); setServiceStatuses({}); setEvalResult(null)
  }

  const handleReset = async () => {
    if (!session) return
    await labApi.reset(session.session_id); setEvalResult(null); setCompletedTasks(new Set())
  }

  const handleCheck = async () => {
    if (!session) return
    setIsChecking(true); setActiveTab('eval')
    try { const r = await evalApi.check(session.session_id); setEvalResult(r.data) }
    catch (e: any) { setError(e.response?.data?.detail || 'Eval failed') }
    finally { setIsChecking(false) }
  }

  if (!activeScenario) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'var(--text-secondary)',gap:10}}>
      <div style={{width:20,height:20,border:'2px solid var(--border)',borderTopColor:'var(--cyan)',borderRadius:'50%',animation:'spin .7s linear infinite'}}/>
      Loading scenario...
    </div>
  )

  const hints = activeScenario.hints || []
  const tasks = activeScenario.tasks || []
  const isRunning = !!session

  const topbar: React.CSSProperties = {display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 16px',height:52,background:'var(--bg-secondary)',borderBottom:'1px solid var(--border)',flexShrink:0,gap:12}

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',overflow:'hidden'}}>
      {/* Topbar */}
      <header style={topbar}>
        <div style={{display:'flex',alignItems:'center',gap:10,minWidth:0}}>
          <button onClick={() => { handleStop(); navigate('/') }} style={{display:'flex',alignItems:'center',gap:5,background:'none',border:'none',color:'var(--text-secondary)',fontSize:12,cursor:'pointer'}}>
            <ArrowLeft size={14}/> Back
          </button>
          <div style={{display:'flex',alignItems:'center',gap:4,fontFamily:'var(--font-mono)',fontSize:12,color:'var(--text-secondary)'}}>
            <span style={{color:'var(--cyan)',fontWeight:600}}>{activeScenario.track?.toUpperCase()}</span>
            <span style={{opacity:.4}}>/</span>
            <span>{activeScenario.title}</span>
          </div>
          <span className={`badge badge-${activeScenario.difficulty}`}>{activeScenario.difficulty}</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
          {isRunning && Object.entries(serviceStatuses).map(([svc,status]) => (
            <div key={svc} style={{display:'flex',alignItems:'center',gap:5}}>
              <span className={`status-dot status-${status==='running'?'running':'failed'}`}/>
              <span style={{fontSize:11,fontFamily:'var(--font-mono)',color:'var(--text-secondary)'}}>{svc}</span>
            </div>
          ))}
          {!isRunning ? (
            <button className="btn btn-primary" onClick={handleStart} disabled={isStartingLab}>
              {isStartingLab?<>Starting...</>:<><Play size={13}/>Start Lab</>}
            </button>
          ) : (<>
            <button className="btn btn-secondary" onClick={handleReset}><RotateCcw size={13}/>Reset</button>
            <button className="btn btn-secondary" onClick={handleCheck} disabled={isChecking}>
              {isChecking?<>Checking...</>:<><CheckCircle size={13}/>Check Solution</>}
            </button>
            <button className="btn btn-danger" onClick={handleStop}><Square size={13}/>Stop</button>
          </>)}
        </div>
      </header>

      {error && <div style={{background:'rgba(248,81,73,.1)',borderBottom:'1px solid rgba(248,81,73,.3)',color:'var(--red)',padding:'8px 16px',fontSize:12}}>{error}</div>}

      {/* Body */}
      <div style={{display:'flex',flex:1,overflow:'hidden'}}>
        {/* Sidebar */}
        <aside style={{width:260,flexShrink:0,background:'var(--bg-secondary)',borderRight:'1px solid var(--border)',overflowY:'auto',padding:16}}>
          <Section title="Objectives">
            <ul style={{listStyle:'none',padding:0}}>
              {activeScenario.objectives?.map((o: string, i: number) => (
                <li key={i} style={{fontSize:12,color:'var(--text-secondary)',padding:'4px 0 4px 14px',borderBottom:'1px solid var(--border)',position:'relative',lineHeight:1.4}}>
                  <span style={{position:'absolute',left:0,color:'var(--cyan)',fontSize:10}}>→</span>{o}
                </li>
              ))}
            </ul>
          </Section>

          {tasks.length > 0 && (
            <Section title={`Tasks (${completedTasks.size}/${tasks.length})`}>
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                {tasks.map((t: any) => (
                  <div key={t.id} onClick={() => {
                    const n = new Set(completedTasks); n.has(t.id)?n.delete(t.id):n.add(t.id); setCompletedTasks(n)
                  }} style={{display:'flex',gap:8,padding:8,borderRadius:6,border:`1px solid ${completedTasks.has(t.id)?'var(--green-dim)':'var(--border)'}`,background:'var(--bg-tertiary)',cursor:'pointer',opacity:completedTasks.has(t.id)?.6:1}}>
                    <span style={{fontSize:12,color:'var(--green)',flexShrink:0,width:14,marginTop:1}}>{completedTasks.has(t.id)?'✓':'○'}</span>
                    <div>
                      <p style={{fontSize:12,fontWeight:600,color:'var(--text-primary)',marginBottom:2}}>{t.title}</p>
                      <p style={{fontSize:11,color:'var(--text-secondary)',lineHeight:1.4}}>{t.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {hints.length > 0 && (
            <Section title="Hints">
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                {hints.slice(0, hintsRevealed).map((h: string, i: number) => (
                  <div key={i} style={{display:'flex',gap:6,fontSize:12,color:'var(--text-secondary)',background:'rgba(210,153,34,.06)',border:'1px solid rgba(210,153,34,.2)',borderRadius:6,padding:8,lineHeight:1.4}}>
                    <Lightbulb size={12} style={{color:'var(--amber)',flexShrink:0,marginTop:2}}/><span>{h}</span>
                  </div>
                ))}
                {hintsRevealed < hints.length && (
                  <button onClick={revealHint} style={{fontSize:11,background:'none',border:'1px dashed var(--border)',borderRadius:6,color:'var(--text-muted)',padding:'6px 10px',cursor:'pointer',textAlign:'left'}}>
                    Reveal hint {hintsRevealed+1}/{hints.length}
                  </button>
                )}
              </div>
            </Section>
          )}
        </aside>

        {/* Main content */}
        <main style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{display:'flex',borderBottom:'1px solid var(--border)',background:'var(--bg-secondary)',flexShrink:0}}>
            {(['scenario','logs','eval'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{padding:'12px 18px',background:'none',border:'none',borderBottom:`2px solid ${activeTab===tab?'var(--cyan)':'transparent'}`,color:activeTab===tab?'var(--text-primary)':'var(--text-secondary)',fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',gap:6,transition:'all .12s'}}>
                {tab==='scenario'?'📋 Scenario':tab==='logs'?'📜 Logs':'✅ Eval'}
                {tab==='eval' && evalResult && (
                  <span style={{background:evalResult.passed?'var(--green-dim)':'rgba(248,81,73,.15)',color:evalResult.passed?'var(--green)':'var(--red)',fontSize:10,padding:'1px 5px',borderRadius:4}}>
                    {evalResult.score}%
                  </span>
                )}
              </button>
            ))}
          </div>
          <div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
            {activeTab === 'scenario' && <ScenarioTab s={activeScenario}/>}
            {activeTab === 'logs' && <LogViewer session={session} services={serviceStatuses}/>}
            {activeTab === 'eval' && <EvalPanel result={evalResult} isChecking={isChecking} onCheck={handleCheck} isRunning={isRunning}/>}
          </div>
        </main>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div style={{marginBottom:16}}>
      <button onClick={() => setOpen(o=>!o)} style={{display:'flex',alignItems:'center',gap:4,background:'none',border:'none',color:'var(--text-secondary)',fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',cursor:'pointer',padding:'0 0 6px',width:'100%'}}>
        {open?<ChevronDown size={12}/>:<ChevronRight size={12}/>}{title}
      </button>
      {open && children}
    </div>
  )
}

function ScenarioTab({ s }: { s: any }) {
  return (
    <div style={{padding:24,color:'var(--text-secondary)',lineHeight:1.7,overflowY:'auto',height:'100%'}}>
      <h2 style={{fontSize:18,fontWeight:700,color:'var(--text-primary)',marginBottom:8}}>{s.title}</h2>
      <p style={{marginBottom:16}}>{s.description}</p>
      {s.problem_statement && <>
        <h3 style={{fontSize:13,fontWeight:600,color:'var(--text-primary)',margin:'20px 0 8px'}}>🔥 Problem Statement</h3>
        <div style={{background:'rgba(248,81,73,.06)',border:'1px solid rgba(248,81,73,.2)',borderRadius:8,padding:14,fontSize:13,marginBottom:16}}>{s.problem_statement}</div>
      </>}
      {s.context && <>
        <h3 style={{fontSize:13,fontWeight:600,color:'var(--text-primary)',margin:'20px 0 8px'}}>📖 Context</h3>
        <p style={{fontSize:13}}>{s.context}</p>
      </>}
      {s.success_criteria && <>
        <h3 style={{fontSize:13,fontWeight:600,color:'var(--text-primary)',margin:'20px 0 8px'}}>✅ Success Criteria</h3>
        <ul style={{fontSize:13,paddingLeft:18}}>{s.success_criteria.map((c: string,i: number)=><li key={i}>{c}</li>)}</ul>
      </>}
    </div>
  )
}
