import type { EvalResult } from '../../api/client'

interface Props { result: EvalResult|null; isChecking: boolean; onCheck: ()=>void; isRunning: boolean }

export default function EvalPanel({ result, isChecking, onCheck, isRunning }: Props) {
  const center: React.CSSProperties = {display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'100%',color:'var(--text-secondary)',gap:6,textAlign:'center',padding:24}

  if (!isRunning) return <div style={center}><p>Start a lab first</p><p style={{fontSize:12,color:'var(--text-muted)'}}>Fix the broken system, then check your solution</p></div>

  if (isChecking) return (
    <div style={center}>
      <div style={{width:28,height:28,border:'3px solid var(--border)',borderTopColor:'var(--cyan)',borderRadius:'50%',animation:'spin .7s linear infinite',marginBottom:12}}/>
      <p>Running automated checks...</p>
    </div>
  )

  if (!result) return (
    <div style={center}>
      <p style={{fontSize:32,marginBottom:8}}>🔍</p>
      <p>Ready to evaluate</p>
      <p style={{fontSize:12,color:'var(--text-muted)',marginBottom:16}}>Fix the broken system, then click Check Solution</p>
      <button className="btn btn-primary" onClick={onCheck}>Run Checks</button>
    </div>
  )

  const { passed, score, passed_count, total_checks, results } = result
  return (
    <div style={{display:'flex',flexDirection:'column',height:'100%',overflowY:'auto'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid var(--border)',background:passed?'rgba(63,185,80,.06)':'rgba(248,81,73,.06)',flexShrink:0}}>
        <div style={{display:'flex',alignItems:'center',gap:14}}>
          <span style={{fontSize:28}}>{passed?'🎉':'🔧'}</span>
          <div>
            <p style={{fontSize:15,fontWeight:600,color:'var(--text-primary)',marginBottom:2}}>{passed?'All checks passed!':'Keep debugging'}</p>
            <p style={{fontSize:12,color:'var(--text-secondary)'}}>{passed_count} / {total_checks} checks passed</p>
          </div>
        </div>
        <div style={{fontSize:32,fontWeight:700,fontFamily:'var(--font-mono)',color:'var(--text-primary)'}}>{score}%</div>
      </div>
      <div style={{padding:'16px 24px',display:'flex',flexDirection:'column',gap:8,flex:1}}>
        {results.map((r,i) => (
          <div key={i} style={{display:'flex',gap:10,padding:12,borderRadius:8,border:`1px solid ${r.passed?'rgba(63,185,80,.2)':'rgba(248,81,73,.2)'}`,background:r.passed?'rgba(63,185,80,.04)':'rgba(248,81,73,.04)'}}>
            <span style={{fontSize:13,fontWeight:700,flexShrink:0,width:18,marginTop:1,color:r.passed?'var(--green)':'var(--red)'}}>{r.passed?'✓':'✗'}</span>
            <div>
              <p style={{fontSize:13,fontWeight:600,color:'var(--text-primary)',marginBottom:3}}>{r.check}</p>
              <p style={{fontSize:12,color:'var(--text-secondary)',fontFamily:'var(--font-mono)'}}>{r.message}</p>
            </div>
          </div>
        ))}
      </div>
      <div style={{padding:'16px 24px',borderTop:'1px solid var(--border)',flexShrink:0}}>
        <button className="btn btn-secondary" onClick={onCheck}>Run checks again</button>
      </div>
    </div>
  )
}
