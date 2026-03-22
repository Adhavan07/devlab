import { useEffect, useState, useRef } from 'react'
import { labApi, type LabSession } from '../../api/client'

interface Props { session: LabSession|null; services: Record<string,string> }

export default function LogViewer({ session, services }: Props) {
  const [selected, setSelected] = useState('')
  const [logs, setLogs] = useState('')
  const ref = useRef<HTMLPreElement>(null)
  const names = Object.keys(services)

  useEffect(() => { if (names.length && !selected) setSelected(names[0]) }, [names.join()])

  useEffect(() => {
    if (!session || !selected) return
    setLogs('')
    const fetch = async () => {
      try {
        const r = await labApi.logs(session.session_id, selected, 200)
        setLogs(r.data.logs)
        if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
      } catch {}
    }
    fetch()
    const t = setInterval(fetch, 3000)
    return () => clearInterval(t)
  }, [session?.session_id, selected])

  if (!session) return (
    <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'100%',color:'var(--text-secondary)',gap:6}}>
      <p>Start a lab to see logs</p>
      <p style={{fontSize:12,color:'var(--text-muted)'}}>Container output will appear here</p>
    </div>
  )

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100%',background:'var(--bg-primary)'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 12px',borderBottom:'1px solid var(--border)',background:'var(--bg-secondary)',flexShrink:0}}>
        <div style={{display:'flex',gap:4}}>
          {names.map(svc => (
            <button key={svc} onClick={() => setSelected(svc)}
              style={{display:'flex',alignItems:'center',gap:5,padding:'4px 10px',background:selected===svc?'var(--bg-card)':'var(--bg-tertiary)',border:`1px solid ${selected===svc?'var(--cyan)':'var(--border)'}`,borderRadius:4,color:selected===svc?'var(--text-primary)':'var(--text-secondary)',fontSize:12,fontFamily:'var(--font-mono)',cursor:'pointer'}}>
              <span className={`status-dot status-${services[svc]==='running'?'running':'failed'}`}/>
              {svc}
            </button>
          ))}
        </div>
        <span style={{display:'flex',alignItems:'center',gap:5,fontSize:10,fontFamily:'var(--font-mono)',color:'var(--green)',fontWeight:600,letterSpacing:'.06em'}}>
          <span style={{width:6,height:6,borderRadius:'50%',background:'var(--green)',animation:'pulse 1.5s infinite',display:'inline-block'}}/>
          LIVE
        </span>
      </div>
      <pre ref={ref} style={{flex:1,overflowY:'auto',padding:'12px 16px',fontFamily:'var(--font-mono)',fontSize:12,lineHeight:1.6,whiteSpace:'pre-wrap',wordBreak:'break-all',background:'#0a0e14',color:'#c9d1d9'}}>
        {logs ? logs.split('\n').map((line,i) => {
          let color = '#c9d1d9'
          if (/error|err|failed|fatal/i.test(line)) color = '#f85149'
          else if (/warn/i.test(line)) color = '#d29922'
          else if (/success|ready|started|running/i.test(line)) color = '#3fb950'
          return <span key={i} style={{display:'block',color}}>{line}</span>
        }) : <span style={{color:'var(--text-muted)',fontStyle:'italic'}}>Waiting for logs from {selected}...</span>}
      </pre>
    </div>
  )
}
