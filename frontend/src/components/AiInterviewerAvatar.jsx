import { useCallback, useEffect, useRef, useState } from 'react'

function AiInterviewerAvatar({ questionId, questionText, disabled = false }) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [mouthFrame, setMouthFrame] = useState(0)
  const spokenQuestionIdsRef = useRef(new Set())

  const mouthPaths = [
    'M 82 118 Q 100 125 118 118', // 0: neutral smile
    'M 84 118 Q 100 129 116 118 Q 100 122 84 118 Z', // 1: small open
    'M 82 116 Q 100 136 118 116 Q 100 124 82 116 Z', // 2: wide open
    'M 90 118 A 10 8 0 1 0 110 118 A 10 8 0 1 0 90 118 Z', // 3: rounded "O"
  ]

  const speakQuestion = useCallback((text) => {
    if (!text || isMuted || typeof window === 'undefined' || !window.speechSynthesis) return

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1
    utterance.pitch = 1

    utterance.onstart = () => {
      setIsSpeaking(true)
      setMouthFrame(1)
    }
    utterance.onboundary = () => {
      setMouthFrame((prev) => (prev % 3) + 1)
    }
    utterance.onend = () => {
      setIsSpeaking(false)
      setMouthFrame(0)
    }
    utterance.onerror = () => {
      setIsSpeaking(false)
      setMouthFrame(0)
    }

    window.speechSynthesis.speak(utterance)
  }, [isMuted])

  useEffect(() => {
    if (!questionId || !questionText || disabled) return
    if (!spokenQuestionIdsRef.current.has(questionId)) {
      spokenQuestionIdsRef.current.add(questionId)
      const timer = setTimeout(() => {
        speakQuestion(questionText)
      }, 250)
      return () => clearTimeout(timer)
    }
  }, [questionId, questionText, disabled, speakQuestion])

  useEffect(() => {
    if (disabled) {
      window.speechSynthesis?.cancel()
    }
  }, [disabled])

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  return (
    <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-6 flex flex-col items-center justify-center gap-5 shadow-sm">
      <div className="relative flex items-center justify-center">
        {isSpeaking && (
          <span className="absolute w-44 h-44 rounded-full border-2 border-rose-500/60 animate-ping" />
        )}
        <div
          className={`relative w-40 h-40 rounded-full bg-slate-800 border-2 flex items-center justify-center shadow-lg transition-colors ${
            isSpeaking ? 'border-rose-500' : 'border-slate-700'
          }`}
        >
          <svg viewBox="0 0 200 200" className="w-36 h-36">
            <circle cx="100" cy="96" r="56" fill="#1e293b" stroke="#475569" strokeWidth="3" />
            <path d="M 42 96 A 58 58 0 0 1 158 96" fill="none" stroke="#e11d48" strokeWidth="5" strokeLinecap="round" />
            <rect x="36" y="84" width="12" height="28" rx="6" fill="#e11d48" />
            <rect x="152" y="84" width="12" height="28" rx="6" fill="#e11d48" />
            <circle cx="80" cy="86" r="6" fill="#f8fafc" />
            <circle cx="120" cy="86" r="6" fill="#f8fafc" />
            <circle cx="81" cy="86" r="2.5" fill="#e11d48" />
            <circle cx="121" cy="86" r="2.5" fill="#e11d48" />
            <path
              d={mouthPaths[isSpeaking ? mouthFrame : 0]}
              fill={isSpeaking && mouthFrame > 0 ? '#fb7185' : 'none'}
              stroke="#f8fafc"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-400">
          <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-rose-500 animate-pulse' : 'bg-slate-500'}`} />
          {isSpeaking ? 'AI Interviewer Speaking...' : 'Listening for your answer'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => speakQuestion(questionText)}
          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
        >
          Replay Question
        </button>
        <button
          type="button"
          onClick={() => {
            const nextMuted = !isMuted
            setIsMuted(nextMuted)
            if (nextMuted) {
              window.speechSynthesis?.cancel()
              setIsSpeaking(false)
            }
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
        >
          {isMuted ? 'Unmute Voice' : 'Mute Voice'}
        </button>
      </div>
    </div>
  )
}

export default AiInterviewerAvatar
