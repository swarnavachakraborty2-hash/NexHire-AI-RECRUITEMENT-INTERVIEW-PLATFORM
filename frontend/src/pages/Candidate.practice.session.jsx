import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'

function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds)
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':')
}

function AiAvatar({ isSpeaking, mouthFrame }) {
  const mouthPaths = [
    'M 82 118 Q 100 125 118 118', // 0: neutral smile
    'M 84 118 Q 100 129 116 118 Q 100 122 84 118 Z', // 1: small open
    'M 82 116 Q 100 136 118 116 Q 100 124 82 116 Z', // 2: wide open
    'M 90 118 A 10 8 0 1 0 110 118 A 10 8 0 1 0 90 118 Z', // 3: rounded "O"
  ]

  return (
    <div className="relative flex items-center justify-center">
      {/* Speaking pulse ring */}
      {isSpeaking && (
        <span className="absolute w-44 h-44 rounded-full border-2 border-rose-500/60 animate-ping" />
      )}
      <div
        className={`relative w-40 h-40 rounded-full bg-slate-800 border-2 flex items-center justify-center shadow-lg transition-colors ${
          isSpeaking ? 'border-rose-500' : 'border-slate-700'
        }`}
      >
        <svg viewBox="0 0 200 200" className="w-36 h-36">
          {/* Head */}
          <circle cx="100" cy="96" r="56" fill="#1e293b" stroke="#475569" strokeWidth="3" />
          {/* Headset band */}
          <path d="M 42 96 A 58 58 0 0 1 158 96" fill="none" stroke="#e11d48" strokeWidth="5" strokeLinecap="round" />
          <rect x="36" y="84" width="12" height="28" rx="6" fill="#e11d48" />
          <rect x="152" y="84" width="12" height="28" rx="6" fill="#e11d48" />
          {/* Eyes */}
          <circle cx="80" cy="86" r="6" fill="#f8fafc" />
          <circle cx="120" cy="86" r="6" fill="#f8fafc" />
          <circle cx="81" cy="86" r="2.5" fill="#e11d48" />
          <circle cx="121" cy="86" r="2.5" fill="#e11d48" />
          {/* Lip-sync mouth */}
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
  )
}

function CandidatePracticeSession() {
  const { interviewId } = useParams()
  const navigate = useNavigate()

  const [interview, setInterview] = useState(null)
  const [session, setSession] = useState(null)
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [totalQuestions, setTotalQuestions] = useState(0)
  const [answeredCount, setAnsweredCount] = useState(0)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  // Timer state (seconds)
  const [timeLeft, setTimeLeft] = useState(null)

  // Candidate input state
  const [textAnswer, setTextAnswer] = useState('')
  const [codeAnswer, setCodeAnswer] = useState('')
  const [codeLanguage, setCodeLanguage] = useState('javascript')

  // Speech-to-Text (Mic) state
  const [isRecording, setIsRecording] = useState(false)
  const recognitionRef = useRef(null)

  // TTS & Lip-sync state
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [mouthFrame, setMouthFrame] = useState(0)
  const spokenQuestionIdsRef = useRef(new Set())
  const hasAutoFinishedRef = useRef(false)

  const currentQuestion = questions[currentIndex] || null
  const isCodingQuestion =
    currentQuestion?.answerType === 'coding' ||
    currentQuestion?.type === 'coding' ||
    Boolean(currentQuestion?.starterCode?.trim())

  // 1. Start or resume practice session
  useEffect(() => {
    let isMounted = true
    const fetchPracticeQuestions = async () => {
      setLoading(true)
      setErrorMsg('')
      try {
        await asyncHandler(async () => {
          const res = await api.post(`/interview/practice/${interviewId}/start`, {})
          const data = res?.data?.data
          if (isMounted && data) {
            const loadedQuestions = data.questions || []
            setInterview(data.interview || null)
            setSession(data.session || null)
            setQuestions(loadedQuestions)
            setTotalQuestions(data.totalQuestions ?? loadedQuestions.length)
            setAnsweredCount(data.answeredCount ?? 0)
            setCurrentIndex(0)
            setTimeLeft((data.interview?.duration || 20) * 60)

            const firstQ = loadedQuestions[0]
            if (firstQ?.starterCode) {
              setCodeAnswer(firstQ.starterCode)
            }
          }
        })
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err?.response?.data?.message || 'Failed to start interview session')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    if (interviewId) fetchPracticeQuestions()
    return () => {
      isMounted = false
      window.speechSynthesis?.cancel()
      recognitionRef.current?.stop()
    }
  }, [interviewId])

  // 2. Finish & generate AI evaluation report
  const handleFinishInterview = useCallback(async () => {
    if (!session?._id || evaluating) return
    setEvaluating(true)
    window.speechSynthesis?.cancel()
    recognitionRef.current?.stop()
    setIsRecording(false)

    try {
      await asyncHandler(async () => {
        await api.post(`/interview/practice/result/${interviewId}/${session._id}`, {})
      })
      navigate(`/candidate/practice/result/${interviewId}`)
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to generate interview report')
      setEvaluating(false)
    }
  }, [session, evaluating, interviewId, navigate])

  // 3. Countdown timer (HH:MM:SS) -> stops at 0 and auto-generates report
  useEffect(() => {
    if (loading || evaluating || timeLeft === null) return

    if (timeLeft <= 0) {
      if (!hasAutoFinishedRef.current && session?._id) {
        hasAutoFinishedRef.current = true
        handleFinishInterview()
      }
      return
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => clearInterval(timer)
  }, [loading, evaluating, timeLeft, session, handleFinishInterview])

  // 4. Text-to-Speech (speaks questionText once per question with lip-sync)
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
    if (!currentQuestion?._id || loading || evaluating) return
    if (!spokenQuestionIdsRef.current.has(currentQuestion._id)) {
      spokenQuestionIdsRef.current.add(currentQuestion._id)
      const timer = setTimeout(() => {
        speakQuestion(currentQuestion.questionText)
      }, 250)
      return () => clearTimeout(timer)
    }
  }, [currentQuestion, loading, evaluating, speakQuestion])

  // 5. Speech-to-Text Mic Toggle
  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop()
      setIsRecording(false)
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setErrorMsg('Speech recognition is not supported in this browser. Please type your answer.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    let finalTranscript = textAnswer ? textAnswer + ' ' : ''
    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' '
        } else {
          interim += transcript
        }
      }
      setTextAnswer((finalTranscript + interim).trim())
    }
    recognition.onerror = () => setIsRecording(false)
    recognition.onend = () => setIsRecording(false)

    recognitionRef.current = recognition
    recognition.start()
    setIsRecording(true)
  }

  // 6. Submit Answer & advance
  const onSubmitAnswer = async () => {
    if (!session?._id || !currentQuestion?._id || submitting) return
    setSubmitting(true)
    setErrorMsg('')
    recognitionRef.current?.stop()
    setIsRecording(false)
    window.speechSynthesis?.cancel()
    setIsSpeaking(false)

    const answerType = currentQuestion.answerType || (isCodingQuestion ? 'coding' : 'text')

    try {
      const nextIdx = currentIndex + 1
      let isLast = nextIdx >= questions.length

      await asyncHandler(async () => {
        const res = await api.post(
          `/interview/practice/${session._id}/submit-answer/${currentQuestion._id}`,
          {
            answerType,
            writtenText: !isCodingQuestion ? textAnswer : '',
            audioTranscript: answerType === 'audio' ? textAnswer : '',
            submittedCode: isCodingQuestion ? codeAnswer : '',
            codeLanguage: isCodingQuestion ? codeLanguage : 'javascript',
          }
        )
        const data = res?.data?.data
        if (typeof data?.isLastQuestion === 'boolean') {
          isLast = data.isLastQuestion
        }
      })

      if (isLast || nextIdx >= questions.length) {
        await handleFinishInterview()
      } else {
        setCurrentIndex(nextIdx)
        setTextAnswer('')
        setCodeAnswer(questions[nextIdx]?.starterCode || '')
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to submit answer')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fdeaea] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-[#f7d6d6] p-8 text-center shadow-sm max-w-sm w-full">
          <div className="w-10 h-10 rounded-full border-4 border-rose-200 border-t-rose-600 animate-spin mx-auto mb-4" />
          <h2 className="text-sm font-bold text-slate-900">Preparing AI Interview Room...</h2>
          <p className="text-xs text-slate-500 mt-1">Loading questions and starting your session.</p>
        </div>
      </div>
    )
  }

  if (evaluating) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6">
        <div className="bg-slate-800 rounded-2xl border border-slate-700 p-10 text-center max-w-md w-full shadow-xl">
          <div className="w-12 h-12 rounded-full border-4 border-rose-500/30 border-t-rose-500 animate-spin mx-auto mb-5" />
          <h2 className="text-lg font-extrabold">Evaluating Your Interview</h2>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            NexHire AI is reviewing your responses, checking expected topics, and generating your personalized scorecard.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fdeaea] flex flex-col font-sans">
      {/* ── Top Studio Bar ──────────────────────────────────────────────────── */}
      <header className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/candidate/practice')}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
            >
              Exit
            </button>
            <div>
              <h1 className="text-sm font-bold text-white leading-tight">
                {interview?.title || 'AI Practice Interview'}
              </h1>
              <p className="text-[11px] text-slate-400">
                {interview?.interviewType} &bull; {interview?.difficulty}
              </p>
            </div>
          </div>

          {/* Progress & Countdown Timer */}
          <div className="flex items-center gap-4">
            <div className="text-xs font-bold text-slate-300 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
              Question {Math.min(answeredCount + currentIndex + 1, totalQuestions || questions.length)} of {totalQuestions || questions.length}
            </div>

            <div
              className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold border ${
                timeLeft !== null && timeLeft <= 60
                  ? 'bg-rose-600/20 text-rose-300 border-rose-500/40 animate-pulse'
                  : 'bg-slate-800 text-emerald-300 border-slate-700'
              }`}
            >
              {formatClock(timeLeft ?? 0)}
            </div>

            <button
              onClick={handleFinishInterview}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
            >
              End &amp; Score
            </button>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {errorMsg && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-4">
          <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold">
            {errorMsg}
          </div>
        </div>
      )}

      {/* ── Split-Screen Studio ─────────────────────────────────────────────── */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Panel: Lip-Syncing AI Avatar + Question */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-6 flex flex-col items-center justify-center gap-5 shadow-sm">
            <AiAvatar isSpeaking={isSpeaking} mouthFrame={mouthFrame} />

            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-400">
                <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-rose-500 animate-pulse' : 'bg-slate-500'}`} />
                {isSpeaking ? 'AI Interviewer Speaking...' : 'Listening for your answer'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakQuestion(currentQuestion?.questionText)}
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

          {/* Question Card */}
          <div className="bg-white rounded-2xl border border-[#f7d6d6] p-6 shadow-xs flex-1 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold uppercase">
                Q{currentQuestion?.questionNumber || currentIndex + 1} &bull; {currentQuestion?.type || 'Technical'}
              </span>
              {currentQuestion?.answerType && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold capitalize">
                  Mode: {currentQuestion.answerType}
                </span>
              )}
            </div>

            <h2 className="text-base font-bold text-slate-900 leading-relaxed">
              {currentQuestion?.questionText || 'No question loaded.'}
            </h2>

            {currentQuestion?.testCases && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Sample Test Cases
                </p>
                <pre className="text-xs text-slate-700 whitespace-pre-wrap font-mono">
                  {currentQuestion.testCases}
                </pre>
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Candidate Answer Workspace */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#f7d6d6] p-6 shadow-xs flex flex-col justify-between gap-5">
          <div className="space-y-4 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Your Answer</h3>
                <p className="text-xs text-slate-500">
                  {isCodingQuestion
                    ? 'Write your solution in the code editor below.'
                    : 'Use the microphone to speak your answer or type directly below.'}
                </p>
              </div>

              {isCodingQuestion ? (
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-[#f7d6d6] bg-[#fff9f9] text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                  <option value="java">Java</option>
                  <option value="cpp">C++</option>
                </select>
              ) : (
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-2 ${
                    isRecording
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isRecording ? 'bg-white' : 'bg-rose-500'}`} />
                  <span>{isRecording ? 'Stop Recording' : 'Start Speaking'}</span>
                </button>
              )}
            </div>

            {isCodingQuestion ? (
              <textarea
                value={codeAnswer}
                onChange={(e) => setCodeAnswer(e.target.value)}
                placeholder="// Write your code here..."
                className="flex-1 min-h-[320px] w-full p-4 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs leading-relaxed outline-none border border-slate-800 focus:border-rose-500 resize-none"
              />
            ) : (
              <textarea
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                placeholder="Your spoken transcript or written response will appear here..."
                className="flex-1 min-h-[320px] w-full p-4 rounded-xl bg-[#fff9f9] text-slate-800 text-sm leading-relaxed outline-none border border-[#f7d6d6] focus:border-rose-400 focus:ring-2 focus:ring-rose-500/15 resize-none"
              />
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <span className="text-[11px] text-slate-400 font-medium">
              Note: Answers cannot be edited once submitted.
            </span>

            <button
              type="button"
              onClick={onSubmitAnswer}
              disabled={submitting || !currentQuestion}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shadow-sm"
            >
              {submitting
                ? 'Submitting...'
                : currentIndex + 1 >= questions.length
                ? 'Finish & Get Report'
                : 'Submit Answer & Next →'}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}

export default CandidatePracticeSession
