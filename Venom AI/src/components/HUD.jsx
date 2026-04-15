import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getCurrentWeather, formatWeatherReply } from '../utils/weather.js'
import { parseCommand, executeCommand } from '../utils/commandHandler.js'
import WeatherCard from './WeatherCard.jsx'
import StatusBar   from './StatusBar.jsx'

const closePopup = () => window.venom?.closePopup?.()
const showPopup  = () => window.venom?.showPopup?.()

// ── All available commands for // shortcut ────────────────────────────────
const COMMANDS_HELP = `// VENOM COMMAND REFERENCE //

── SYSTEM ──────────────────────────────
  volume up / volume down / mute
  lock / sleep mode / restart
  shutdown / cancel shutdown

── APPS ────────────────────────────────
  open file manager     open vs code
  open notepad          open word
  open excel            open powerpoint
  open calculator       open chrome
  open firefox          open edge
  open discord          open spotify
  open terminal         open task manager
  open downloads        open desktop
  open documents

── WEBSITES ────────────────────────────
  open chatgpt          open claude
  open gemini           open copilot
  open google           open youtube
  open github           open wikipedia
  open gmail            open linkedin
  open reddit           open netflix
  open notion           open trello
  open stackoverflow    open whatsapp

── CLOSE APPS ──────────────────────────
  close chrome / close firefox / close discord
  close spotify / close notepad / close steam

── USE QUICK BUTTONS BELOW FOR ─────────
  VOL UP · VOL DOWN · LOCK · SHUTDOWN

Type any command above or chat with AI.`

// ── Pieces ────────────────────────────────────────────────────────────────
const PIECES = [
  { clip: 'polygon(0 0, 55% 0, 40% 42%, 0 32%)',                             from: { x: -60, y: -60, rotate: -8 } },
  { clip: 'polygon(55% 0, 100% 0, 100% 38%, 60% 48%, 40% 42%)',              from: { x:  60, y: -60, rotate:  8 } },
  { clip: 'polygon(0 32%, 40% 42%, 36% 68%, 0 62%)',                          from: { x: -60, y:   0, rotate: -6 } },
  { clip: 'polygon(40% 42%, 60% 48%, 100% 38%, 100% 70%, 64% 66%, 36% 68%)', from: { x:  60, y:   0, rotate:  6 } },
  { clip: 'polygon(0 62%, 36% 68%, 48% 100%, 0 100%)',                        from: { x: -60, y:  60, rotate:  8 } },
  { clip: 'polygon(36% 68%, 64% 66%, 100% 70%, 100% 100%, 48% 100%)',         from: { x:  60, y:  60, rotate: -8 } },
]

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text) }
    catch { const el = document.createElement('textarea'); el.value = text; document.body.appendChild(el); el.select(); document.execCommand('copy'); document.body.removeChild(el) }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button onClick={copy} style={{
      background: 'transparent', border: '1px solid ' + (copied ? '#666' : '#333'),
      color: copied ? '#aaa' : '#555', fontSize: 9,
      fontFamily: "'Courier New', monospace", letterSpacing: 1,
      padding: '3px 8px', cursor: 'pointer', transition: 'all 0.2s',
      alignSelf: 'flex-start', marginTop: 5,
    }}>{copied ? 'COPIED ✓' : 'COPY'}</button>
  )
}

// ── Quick button — calls Python voice engine ───────────────────────────────
async function quickCmd(cmd, addMsg) {
  try {
    const res  = await fetch('http://localhost:5050/quick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmd })
    })
    const data = await res.json()
    // Do NOT add to chat — voice engine speaks it, stays separate
    console.log('Quick cmd reply:', data.reply)
  } catch (e) {
    console.warn('Voice engine offline:', e.message)
  }
}

export default function HUD() {
  const [animKey, setAnimKey]   = useState(0)
  const [phase, setPhase]       = useState('assembling')
  const [glitch, setGlitch]     = useState(false)
  const [input, setInput]       = useState('')
  const [messages, setMessages] = useState([])
  const [greeted, setGreeted]   = useState(false)
  const [status, setStatus]     = useState('idle')
  const [showWeather, setShowWeather] = useState(false)
  const [model, setModel] = useState('llama3.2:1b')
  const bottomRef = useRef(null)
  const timersRef = useRef([])

  const clearTimers = () => { timersRef.current.forEach(clearTimeout); timersRef.current = [] }

  const runAssembly = useCallback(() => {
    clearTimers()
    setPhase('assembling')
    setGlitch(false)
    const t1 = setTimeout(() => setGlitch(true),   7200)
    const t2 = setTimeout(() => setGlitch(false),  7700)
    const t3 = setTimeout(() => setPhase('ready'), 8000)
    timersRef.current = [t1, t2, t3]
  }, [])

  useEffect(() => { runAssembly() }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setAnimKey(k => k + 1)
        setGreeted(false)
        setMessages([])
        runAssembly()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [runAssembly])

  // ── Greeting based on time — calls Python for voice ─────────────────────
  useEffect(() => {
    if (phase === 'ready' && !greeted) {
      setGreeted(true)
      const hour = new Date().getHours()
      const period = hour < 12 ? 'Good morning'
                   : hour < 17 ? 'Good afternoon'
                   : hour < 21 ? 'Good evening'
                   : 'Good night'
      const greeting = `${period}! I am VENOM AI. Systems online and ready.\nType // to see all available commands.`
      setMessages([{ role: 'venom', text: greeting }])

      // Ask Python voice engine to speak the greeting
      fetch('http://localhost:5050/greet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      }).catch(() => console.warn('Voice engine not running'))
    }
  }, [phase, greeted])

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const addMsg = (role, text) => setMessages(m => [...m, { role, text }])

  const callOllama = async (text) => {
    const res = await fetch('http://localhost:11434/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model, stream: false,
        messages: [
          { role: 'system', content: 'You are VENOM, a sharp personal AI assistant. Be direct and concise. Max 3 sentences.' },
          { role: 'user',   content: text }
        ]
      })
    })
    const data = await res.json()
    return data.message?.content || 'No response.'
  }

  // ── Text chat — chatbot only, never touches voice ───────────────────────
  const processMessage = async (text) => {
    if (!text.trim()) return

    // // shortcut — show all commands
    if (text.trim() === '//') {
      addMsg('user', '//')
      addMsg('venom', COMMANDS_HELP)
      return
    }

    addMsg('user', text)
    setStatus('thinking')

    // Check system command first (text-typed commands)
    const cmd = parseCommand(text)
    if (cmd) {
      // Execute via Electron IPC but also speak via Python
      await executeCommand(cmd, addMsg, showPopup, closePopup)
      // Speak the reply via Python voice engine
      fetch('http://localhost:5050/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd: text })
      }).catch(() => {})
      setStatus('idle')
      return
    }

    // AI chat
    let reply = ''
    try {
      const t = text.toLowerCase()
      if (/weather|temperature|rain|sunny/.test(t)) {
        const city = text.match(/in\s+([a-zA-Z\s]+)/i)?.[1]?.trim() || 'Mumbai'
        reply = formatWeatherReply(await getCurrentWeather(city))
        // Speak weather reply via Python voice engine
        fetch('http://localhost:5050/quick', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cmd: `weather in ${city}` })
        }).catch(() => {})
      } else {
        reply = await callOllama(text)
      }
    } catch (err) { reply = `ERROR: ${err.message}` }
    addMsg('venom', reply)
    setStatus('idle')
  }

  const send = async () => {
    const text = input.trim()
    if (!text || status === 'thinking') return
    setInput('')
    await processMessage(text)
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const handleClose = () => {
    clearTimers(); setPhase('closing')
    timersRef.current = [setTimeout(() => closePopup(), 8500)]
  }

  const isClosing = phase === 'closing'
  const assembled = phase === 'ready' || phase === 'closing'

  return (
    <div key={animKey} style={{ width: '420px', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {PIECES.map((piece, i) => (
        <motion.div key={i}
          initial={{ x: piece.from.x, y: piece.from.y, rotate: piece.from.rotate, opacity: 0 }}
          animate={isClosing
            ? { x: piece.from.x*2.5, y: piece.from.y*2.5, rotate: piece.from.rotate*3, opacity: 0 }
            : { x: 0, y: 0, rotate: 0, opacity: 1 }
          }
          transition={{
            type: 'spring', stiffness: isClosing ? 40 : 22, damping: isClosing ? 8 : 12,
            delay: isClosing ? i*0.2 : 0.4+i*0.4,
            opacity: { duration: isClosing ? 1.5 : 2, delay: isClosing ? i*0.2 : 0.4+i*0.4 }
          }}
          style={{
            position: 'absolute', inset: 0, clipPath: piece.clip,
            background: i%2===0 ? '#1a1a1a' : '#181818',
            borderTop:    i===0 ? '3px solid #555' : 'none',
            borderLeft:   i===0 ? '3px solid #555' : 'none',
            borderBottom: i===4 ? '1px solid #222' : 'none',
            borderRight:  i===5 ? '1px solid #222' : 'none',
            pointerEvents: 'none', zIndex: 1,
          }}
        />
      ))}

      <AnimatePresence>
        {glitch && (
          <motion.div key="glitch"
            initial={{ opacity: 0 }} animate={{ opacity: [0,0.7,0,0.4,0] }} transition={{ duration: 0.5 }}
            style={{ position:'absolute', inset:0, zIndex:50, background:'#fff', pointerEvents:'none', mixBlendMode:'overlay' }}
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isClosing ? 0 : assembled ? 1 : 0 }}
        transition={{ duration: isClosing ? 1.2 : 0.6 }}
        style={{ ...s.shell, position:'absolute', inset:0, zIndex:2 }}
      >
        {/* TOP BAR */}
        <div style={s.topBar}>
          <div style={{ flex: 1 }}>
            <div style={s.logoTitle}>VENOM</div>
            <div style={s.logoSub}>INTELLIGENCE SYSTEM · REL. 1982</div>
          </div>
          <div style={{ textAlign:'right', marginRight:8 }}>
            <div style={s.sysLabel}>STATUS: {status.toUpperCase()}</div>
            <div style={s.sysLabel2}>LLAMA3 · LOCAL</div>
          </div>
          <button style={{ ...s.iconBtn, color: showWeather ? '#aaa' : '#555' }}
            onClick={() => setShowWeather(w => !w)} title="Weather">W</button>
          <button style={s.closeBtn} onClick={handleClose}>✕</button>
        </div>

        <div style={s.divider}>
          <div style={s.divLine}/><div style={s.divLabel}>// SESSION ACTIVE //</div><div style={s.divLine}/>
        </div>

        {showWeather && <WeatherCard city="Mumbai" />}

        {/* MESSAGES */}
        <div style={s.messages}>
          {messages.map((m, i) => (
            <motion.div key={i} style={s.msgWrap}
              initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.25 }}
            >
              <div style={m.role==='user' ? s.tagRight : s.tagLeft}>
                {m.role==='user' ? '─────────────── [ YOU ]' : '[ VENOM ] ───────────────'}
              </div>
              {m.role==='venom' ? (
                <div style={{ display:'flex', flexDirection:'column' }}>
                  <div style={s.bubbleVenom}>{m.text}</div>
                  <CopyBtn text={m.text} />
                </div>
              ) : (
                <div style={s.bubbleUser}>{m.text}</div>
              )}
            </motion.div>
          ))}
          {status==='thinking' && (
            <div style={s.msgWrap}>
              <div style={s.tagLeft}>[ VENOM ] ───────────────</div>
              <div style={s.thinkRow}>
                <span style={s.thinkLabel}>PROCESSING</span>
                <span style={s.dot} className="dot1"/>
                <span style={s.dot} className="dot2"/>
                <span style={s.dot} className="dot3"/>
              </div>
            </div>
          )}
          <div ref={bottomRef}/>
        </div>

        {/* HINT */}
        <div style={s.hintBar}>
          <span style={s.hintDot}/>
          Type <strong style={{color:'#888'}}>//</strong> to see all commands
        </div>

        {/* QUICK BUTTONS — voice only, separate from chat */}
        <div style={s.quickRow}>
          <div style={s.quickLabel}>// QUICK COMMANDS</div>
          {[
            { label: 'VOL UP',   cmd: 'volume up'   },
            { label: 'VOL DOWN', cmd: 'volume down' },
            { label: 'LOCK',     cmd: 'lock'        },
            { label: 'SHUTDOWN', cmd: 'shutdown'    },
          ].map(q => (
            <button key={q.label} style={s.quickBtn}
              onClick={() => quickCmd(q.cmd, addMsg)}
            >{q.label}</button>
          ))}
        </div>

        {/* MODEL SELECTOR */}
        <div style={s.modelRow}>
          <div style={s.quickLabel}>// AI MODEL</div>
          <select
            value={model}
            onChange={e => setModel(e.target.value)}
            style={s.modelSelect}
          >
            <option value="llama3.2:1b">Llama 3.2 · 1B  (fast)</option>
            <option value="qwen2.5-coder:7b">Qwen 2.5 · 7B  (coding)</option>
          </select>
        </div>

        {/* TEXT INPUT */}
        <div style={s.inputArea}>
          <span style={s.prompt}>&gt;_</span>
          <textarea
            style={s.input}
            placeholder={status==='thinking' ? 'Processing...' : 'Chat or type // for commands...'}
            value={input} onChange={e => setInput(e.target.value)} onKeyDown={onKey} rows={1}
          />
          <button style={s.sendBtn} onClick={send}>SEND</button>
        </div>

        <StatusBar status={status} model={model}/>
      </motion.div>
    </div>
  )
}

const s = {
  shell:      { background:'#1a1a1a', border:'1px solid #444', borderTop:'3px solid #555', borderLeft:'3px solid #555', borderRight:'1px solid #222', borderBottom:'1px solid #222', display:'flex', flexDirection:'column', overflow:'hidden', fontFamily:"'Courier New',monospace", boxSizing:'border-box' },
  topBar:     { display:'flex', alignItems:'center', padding:'10px 14px', borderBottom:'1px solid #444', background:'#141414', WebkitAppRegion:'drag', gap:6, flexShrink:0 },
  logoTitle:  { fontSize:15, fontWeight:700, letterSpacing:5, color:'#d0d0d0' },
  logoSub:    { fontSize:8, color:'#666', letterSpacing:2, marginTop:2 },
  sysLabel:   { fontSize:9, color:'#999', letterSpacing:1 },
  sysLabel2:  { fontSize:8, color:'#666', letterSpacing:1 },
  iconBtn:    { background:'transparent', border:'1px solid #333', cursor:'pointer', fontSize:10, padding:'2px 7px', fontFamily:"'Courier New',monospace", WebkitAppRegion:'no-drag' },
  closeBtn:   { background:'transparent', border:'1px solid #444', color:'#777', cursor:'pointer', fontSize:11, padding:'2px 8px', fontFamily:"'Courier New',monospace", WebkitAppRegion:'no-drag' },
  divider:    { display:'flex', alignItems:'center', gap:8, padding:'5px 16px', background:'#111', borderBottom:'1px solid #333', flexShrink:0 },
  divLine:    { height:1, flex:1, background:'#333' },
  divLabel:   { fontSize:9, color:'#666', letterSpacing:2 },
  messages:   { flex:1, overflowY:'auto', padding:'14px 16px', display:'flex', flexDirection:'column', gap:14 },
  msgWrap:    { display:'flex', flexDirection:'column', gap:5 },
  tagLeft:    { fontSize:9, color:'#666', letterSpacing:2 },
  tagRight:   { fontSize:9, color:'#555', letterSpacing:2, textAlign:'right' },
  bubbleVenom:{ fontSize:13, color:'#c0c0c0', lineHeight:1.85, paddingLeft:10, borderLeft:'2px solid #555', whiteSpace:'pre-wrap' },
  bubbleUser: { fontSize:13, color:'#999',    lineHeight:1.85, paddingRight:10, borderRight:'2px solid #444', textAlign:'right', whiteSpace:'pre-wrap' },
  thinkRow:   { display:'flex', alignItems:'center', gap:5, paddingLeft:10 },
  thinkLabel: { fontSize:9, color:'#666', letterSpacing:2 },
  dot:        { display:'inline-block', width:5, height:5, borderRadius:'50%', background:'#777' },
  hintBar:    { padding:'4px 16px', fontSize:9, color:'#555', borderTop:'1px solid #1f1f1f', display:'flex', alignItems:'center', gap:6, flexShrink:0 },
  hintDot:    { width:4, height:4, borderRadius:'50%', background:'#444', display:'inline-block' },
  quickRow:   { padding:'8px 16px', borderTop:'1px solid #333', display:'flex', gap:6, flexWrap:'wrap', alignItems:'center', flexShrink:0 },
  quickLabel: { fontSize:9, color:'#666', letterSpacing:2, width:'100%' },
  quickBtn:   { padding:'4px 12px', border:'1px solid #444', background:'transparent', fontSize:10, color:'#888', fontFamily:"'Courier New',monospace", cursor:'pointer', letterSpacing:1 },
  inputArea:  { display:'flex', alignItems:'center', gap:6, padding:'10px 16px', borderTop:'1px solid #444', background:'#141414', flexShrink:0 },
  prompt:     { fontSize:13, color:'#888', flexShrink:0 },
  input:      { flex:1, background:'#0f0f0f', border:'1px solid #444', padding:'8px 12px', fontSize:13, color:'#d0d0d0', fontFamily:"'Courier New',monospace", outline:'none', resize:'none', lineHeight:1.5, maxHeight:80, overflowY:'auto' },
  modelRow:   { padding:'6px 16px 8px', borderTop:'1px solid #222', display:'flex', flexDirection:'column', gap:5, flexShrink:0 },
  modelSelect:{ background:'#0f0f0f', border:'1px solid #444', color:'#888', fontFamily:"'Courier New',monospace", fontSize:10, padding:'5px 10px', outline:'none', cursor:'pointer', letterSpacing:1, width:'100%' },
  sendBtn:    { padding:'8px 14px', border:'1px solid #555', background:'#222', color:'#aaa', fontSize:10, letterSpacing:2, fontFamily:"'Courier New',monospace", cursor:'pointer', flexShrink:0 },
}