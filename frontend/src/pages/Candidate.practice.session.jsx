import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'
import AiInterviewerAvatar from '../components/AiInterviewerAvatar'
import VoiceInputButton from '../components/VoiceInputButton'

function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds)
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':')
}

function CandidatePracticeSession() {
  const { interviewId } = useParams()
  const navigate = useNavigate()

  const [interview, setInterview] = useState(null)
  const [session, setSession] = useState(null)
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const [timeLeft, setTimeLeft] = useState(null)
  const [textAnswer, setTextAnswer] = useState('')
  const [codeAnswer, setCodeAnswer] = useState('')
  const hasAutoFinishedRef = useRef(false)

  const currentQuestion = questions[currentIndex] || null
  const isCodingQuestion =
    currentQuestion?.answerType === 'coding' ||
    currentQuestion?.type === 'coding' ||
    Boolean(currentQuestion?.starterCode?.trim())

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
            const idx = data.session?.currentQuestionIndex || 0
            setInterview(data.interview || null)
            setSession(data.session || null)
            setQuestions(loadedQuestions)
            setCurrentIndex(idx)
            setTimeLeft((data.interview?.duration || 20) * 60)
            setCodeAnswer(loadedQuestions[idx]?.starterCode || '')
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
    }
  }, [interviewId])

  const handleFinishInterview = useCallback(async () => {
    if (!session?._id || evaluating) return
    setEvaluating(true)

    try {
      await asyncHandler(async () => {
        await api.post(`/interview/practice/result/${interviewId}`, {})
      })
      navigate(`/candidate/practice/result/${interviewId}`)
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to generate interview report')
      setEvaluating(false)
    }
  }, [session, evaluating, interviewId, navigate])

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

  const onSubmitAnswer = async () => {
    if (!session?._id || !currentQuestion?._id || submitting) return
    setSubmitting(true)
    setErrorMsg('')

    const answerType = currentQuestion.answerType || (isCodingQuestion ? 'coding' : 'text')

    try {
      let nextQuestionIndex
      let isLast = false

      await asyncHandler(async () => {
        const res = await api.post(
          `/interview/practice/${session._id}/submit-answer/${currentQuestion._id}`,
          {
            writtenText: !isCodingQuestion ? textAnswer : '',
            audioTranscript: answerType === 'audio' ? textAnswer : '',
            submittedCode: isCodingQuestion ? codeAnswer : '',
          }
        )

        const data = res?.data?.data
        nextQuestionIndex = data?.NextQuestionNumber
        isLast = data?.isLastQuestion === true

        if (!Number.isInteger(nextQuestionIndex)) {
          throw new Error('Answer API did not return a valid next question index')
        }
      })

      if (isLast || nextQuestionIndex >= questions.length) {
        await handleFinishInterview()
      } else {
        setCurrentIndex(nextQuestionIndex)
        setTextAnswer('')
        setCodeAnswer(questions[nextQuestionIndex]?.starterCode || '')
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err.message || 'Failed to submit answer')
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

          <div className="flex items-center gap-4">
            <div className="text-xs font-bold text-slate-300 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
              Question {Math.min(currentIndex + 1, questions.length)} of {questions.length}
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

      {errorMsg && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-4">
          <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold">
            {errorMsg}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 flex flex-col gap-5">
          <AiInterviewerAvatar
            questionId={currentQuestion?._id}
            questionText={currentQuestion?.questionText}
            disabled={loading || evaluating || submitting}
          />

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

              {!isCodingQuestion && (
                <VoiceInputButton
                  value={textAnswer}
                  onChange={setTextAnswer}
                  onError={setErrorMsg}
                  disabled={submitting || evaluating}
                />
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
                ? 'Proceed and get the result'
                : 'Submit Answer & Next →'}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}

export default CandidatePracticeSession
