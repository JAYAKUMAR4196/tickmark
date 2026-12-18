'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AlarmClock, ArrowUpRight, Clock3, Pause, Play, RotateCcw, Timer, Watch } from 'lucide-react'

type Mode = 'clock' | 'stopwatch' | 'countdown'

const pad = (value: number) => String(value).padStart(2, '0')
const formatTime = (milliseconds: number, hours = true) => {
  const totalCentiseconds = Math.floor(milliseconds / 10)
  const centiseconds = totalCentiseconds % 100
  const totalSeconds = Math.floor(totalCentiseconds / 100)
  const seconds = totalSeconds % 60
  const totalMinutes = Math.floor(totalSeconds / 60)
  const minutes = totalMinutes % 60
  const h = Math.floor(totalMinutes / 60)
  return `${hours ? `${pad(h)}:` : ''}${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`
}

export function TimeStudio() {
  const [mode, setMode] = useState<Mode>('clock')
  const [now, setNow] = useState(() => new Date())
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [duration, setDuration] = useState(5 * 60)
  const [remaining, setRemaining] = useState(5 * 60_000)
  const [laps, setLaps] = useState<number[]>([])
  const startRef = useRef(0)
  const baseRef = useRef(0)
  const countdownEndRef = useRef(0)

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 250)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsed(baseRef.current + Date.now() - startRef.current)
      } else {
        const next = Math.max(0, countdownEndRef.current - Date.now())
        setRemaining(next)
        if (next === 0) setRunning(false)
      }
    }, 30)
    return () => window.clearInterval(id)
  }, [running, mode])

  const timeText = useMemo(() => new Intl.DateTimeFormat('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).format(now), [now])
  const dateText = useMemo(() => new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  }).format(now), [now])

  function changeMode(next: Mode) {
    setRunning(false)
    setMode(next)
  }

  function start() {
    if (mode === 'stopwatch') {
      startRef.current = Date.now()
      setRunning(true)
    } else {
      const next = remaining > 0 ? remaining : duration * 1000
      setRemaining(next)
      countdownEndRef.current = Date.now() + next
      setRunning(true)
    }
  }

  function pause() {
    if (mode === 'stopwatch') baseRef.current = elapsed
    setRunning(false)
  }

  function reset() {
    setRunning(false)
    if (mode === 'stopwatch') {
      setElapsed(0)
      baseRef.current = 0
      setLaps([])
    } else {
      setRemaining(duration * 1000)
    }
  }

  const countdownDone = mode === 'countdown' && remaining === 0 && !running

  return (
    <main className="studio-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Tempo home">
          <span className="brand-mark"><Watch size={18} strokeWidth={1.8} /></span>
          <span>TEMPO<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-meta"><span className="live-indicator" /> YOUR PERSONAL TIMEKEEPER</div>
      </header>

      <section className="workspace" id="home">
        <div className="intro-row">
          <div>
            <p className="eyebrow">TIME, IN YOUR HANDS</p>
            <h1>A little more <span>present.</span></h1>
          </div>
          <div className="date-stamp"><span className="date-dot" />{dateText}</div>
        </div>

        <div className="instrument-grid">
          <section className="clock-panel" aria-label="Current local time">
            <div className="panel-topline"><span><Clock3 size={15} /> LOCAL TIME</span><span className="utc-label">YOUR DEVICE</span></div>
            <div className="clock-readout" aria-live="off">{timeText}</div>
            <div className="clock-bottom"><span className="clock-caption">The present moment</span><span className="clock-signal"><span /> RUNNING LIVE</span></div>
            <div className="clock-rule"><span /></div>
            <p className="clock-note">Every second is a fresh start.</p>
          </section>

          <section className="timer-panel" aria-label="Timer tools">
            <div className="mode-tabs" role="tablist" aria-label="Choose a time tool">
              <button className={mode === 'stopwatch' ? 'mode-tab active' : 'mode-tab'} onClick={() => changeMode('stopwatch')} role="tab" aria-selected={mode === 'stopwatch'}><Timer size={15} />Stopwatch</button>
              <button className={mode === 'countdown' ? 'mode-tab active' : 'mode-tab'} onClick={() => changeMode('countdown')} role="tab" aria-selected={mode === 'countdown'}><AlarmClock size={15} />Countdown</button>
            </div>

            <div className="timer-content">
              <div className="timer-label"><span className="timer-label-mark" />{mode === 'stopwatch' ? 'STOPWATCH' : 'COUNTDOWN'}</div>
              <div className={`timer-digits ${countdownDone ? 'timer-finished' : ''}`} aria-live="polite">
                {mode === 'stopwatch' ? formatTime(elapsed) : formatTime(remaining, false)}
              </div>
              <div className="timer-hint">{mode === 'stopwatch' ? 'HH : MM : SS . CS' : countdownDone ? 'TIME IS UP' : 'MM : SS . CS'}</div>

              {mode === 'countdown' && !running && (
                <div className="duration-setter" aria-label="Set countdown duration">
                  <label htmlFor="duration">SET MINUTES</label>
                  <div className="duration-controls">
                    <button aria-label="Decrease minutes" onClick={() => { const n = Math.max(1, duration / 60 - 1); setDuration(n * 60); setRemaining(n * 60_000) }}>−</button>
                    <input id="duration" type="number" min="1" max="999" value={duration / 60} onChange={(event) => { const n = Math.min(999, Math.max(1, Number(event.target.value) || 1)); setDuration(n * 60); setRemaining(n * 60_000) }} />
                    <button aria-label="Increase minutes" onClick={() => { const n = Math.min(999, duration / 60 + 1); setDuration(n * 60); setRemaining(n * 60_000) }}>+</button>
                  </div>
                </div>
              )}

              <div className="timer-actions">
                <button className={`primary-action ${running ? 'is-running' : ''}`} onClick={running ? pause : start} aria-label={running ? 'Pause timer' : 'Start timer'}>
                  {running ? <><Pause size={16} fill="currentColor" /> PAUSE</> : <><Play size={16} fill="currentColor" /> START</>}
                </button>
                {mode === 'stopwatch' && running && <button className="secondary-action" onClick={() => setLaps((items) => [elapsed, ...items])}>LAP</button>}
                <button className="reset-action" onClick={reset} aria-label="Reset timer"><RotateCcw size={16} /></button>
              </div>
            </div>
            <div className="timer-footer"><span>{mode === 'stopwatch' ? `${pad(laps.length)} LAPS RECORDED` : 'A MOMENT, MADE YOURS'}</span><ArrowUpRight size={14} /></div>
          </section>
        </div>

        <div className="below-row">
          <div className="tip-line"><span className="tip-bar" />{mode === 'stopwatch' ? 'Track the moments that make a difference.' : 'Set a timer. Make room for what matters.'}</div>
          {mode === 'stopwatch' && laps.length > 0 && (
            <div className="laps-list" aria-label="Stopwatch laps">
              {laps.map((lap, index) => <div className="lap-row" key={`${lap}-${index}`}><span>LAP {pad(laps.length - index)}</span><span>{formatTime(lap)}</span></div>)}
            </div>
          )}
        </div>
      </section>
      <footer className="page-footer"><span>MADE FOR THE MOMENT</span><span>© TEMPO 2026</span></footer>
    </main>
  )
}
