import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'

function getScoreColor(score) {
  if (score >= 80) return { text: 'text-emerald-600', bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  if (score >= 60) return { text: 'text-amber-600', bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200' }
  return { text: 'text-rose-600', bar: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 border-rose-200' }
}

function CandidatePracticeResult() {
  const { interviewId } = useParams()
  const navigate = useNavigate()
  const [interview, setInterview] = useState(null)
  const [evaluation, setEvaluation] = useState(null)
  const [questionsAnswers, setQuestionsAnswers] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchResult = async () => {
      setLoading(true)
      setErrorMsg('')
      try {
        await asyncHandler(async () => {
          const res = await api.get(`/interview/practice/result/${interviewId}`)
          const payload = res?.data?.data ?? res?.data
          if (!payload || !isMounted) return

          // Accept the report's question-list naming variants so the page remains
          // compatible with the API response without changing the backend.
          const reportEvaluation = payload.evaluation ?? payload
          const reportQuestions =
            payload.questionsAnswers ??
            payload.questionAndAnswers ??
            payload.qaBreakdown ??
            reportEvaluation.questionsAnswers ??
            reportEvaluation.questionAndAnswers ??
            []

          setInterview(payload.interview ?? reportEvaluation.interview ?? null)
          setEvaluation(reportEvaluation)
          setQuestionsAnswers(Array.isArray(reportQuestions) ? reportQuestions : [])
        })
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err?.response?.data?.message || 'Failed to load interview report')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    if (interviewId) fetchResult()
    return () => {
      isMounted = false
    }
  }, [interviewId])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fdeaea] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-[#f7d6d6] p-8 text-center shadow-sm max-w-sm w-full">
          <div className="w-10 h-10 rounded-full border-4 border-rose-200 border-t-rose-600 animate-spin mx-auto mb-4" />
          <h2 className="text-sm font-bold text-slate-900">Loading Interview Scorecard...</h2>
          <p className="text-xs text-slate-500 mt-1">Fetching your AI evaluation and question breakdown.</p>
        </div>
      </div>
    )
  }

  if (errorMsg || !evaluation) {
    return (
      <div className="min-h-screen bg-[#fdeaea] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-[#f7d6d6] p-8 text-center shadow-sm max-w-md w-full space-y-4">
          <h2 className="text-base font-bold text-slate-900">Report Unavailable</h2>
          <p className="text-xs text-slate-500">{errorMsg || 'No evaluation report was found for this interview.'}</p>
          <button
            onClick={() => navigate('/candidate/practice')}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
          >
            Back to Practice Studio
          </button>
        </div>
      </div>
    )
  }

  const overallScore = Number(evaluation.overallScore) || 0
  const overallCfg = getScoreColor(overallScore)
  const scoreCards = [
    { label: 'Technical Skills', score: Number(evaluation.technicalScore) || 0 },
    { label: 'Communication', score: Number(evaluation.communicationScore) || 0 },
    { label: 'Problem Solving', score: Number(evaluation.problemSolvingScore) || 0 },
  ]
  const summaryText = evaluation.feedBackSummary || evaluation.feedbackSummary
  const strengths = Array.isArray(evaluation.strengths) ? evaluation.strengths : []
  const weaknesses = Array.isArray(evaluation.weaknesses) ? evaluation.weaknesses : []
  const recommendations = Array.isArray(evaluation.recommendations) ? evaluation.recommendations : []

  return (
    <div className="min-h-screen bg-[#fdeaea] font-sans pb-16">
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <button
              onClick={() => navigate('/candidate/practice')}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
            >
              Back to Practice Studio
            </button>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              Completed Report
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-1.5">AI Performance Evaluation</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {interview?.title || 'Practice Interview Report'}
              </h1>
              <div className="flex items-center gap-3 flex-wrap text-xs text-slate-400 mt-2">
                {interview?.interviewType && <span>{interview.interviewType}</span>}
                {interview?.difficulty && <span>{interview.difficulty}</span>}
                {interview?.duration && <span>{interview.duration} mins</span>}
                {evaluation.createdAt && !Number.isNaN(new Date(evaluation.createdAt).getTime()) && (
                  <span>Evaluated on {new Date(evaluation.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                )}
              </div>
            </div>

            <div className="bg-slate-800/90 border border-slate-700 rounded-2xl px-6 py-4 flex items-center gap-4 shrink-0">
              <div className="text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Overall Score</p>
                <p className="text-3xl font-extrabold text-white mt-0.5">
                  {overallScore}<span className="text-sm font-semibold text-slate-400"> / 100</span>
                </p>
              </div>
              <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-extrabold text-base ${overallCfg.badge}`}>
                {overallScore >= 80 ? 'A' : overallScore >= 60 ? 'B' : 'C'}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {scoreCards.map((card) => {
            const cfg = getScoreColor(card.score)
            return (
              <div key={card.label} className="bg-white rounded-2xl border border-[#f7d6d6] p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{card.label}</span>
                  <span className={`text-xl font-extrabold ${cfg.text}`}>{card.score}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`} style={{ width: `${Math.min(100, Math.max(0, card.score))}%` }} />
                </div>
              </div>
            )
          })}
        </div>

        {summaryText && (
          <section className="bg-white rounded-2xl border border-[#f7d6d6] p-6 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-2">Executive Summary</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{summaryText}</p>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            { title: 'Key Strengths', items: strengths, border: 'border-emerald-200', marker: '+', markerClass: 'text-emerald-600' },
            { title: 'Areas to Improve', items: weaknesses, border: 'border-amber-200', marker: '!', markerClass: 'text-amber-600' },
            { title: 'Actionable Recommendations', items: recommendations, border: 'border-[#f7d6d6]', marker: '→', markerClass: 'text-rose-600' },
          ].map((section) => (
            <section key={section.title} className={`bg-white rounded-2xl border ${section.border} p-6 shadow-xs space-y-3`}>
              <h2 className="text-sm font-extrabold text-slate-900">{section.title}</h2>
              {section.items.length ? (
                <ul className="space-y-2.5">
                  {section.items.map((item, index) => (
                    <li key={`${section.title}-${index}`} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                      <span className={`${section.markerClass} font-bold mt-0.5`}>{section.marker}</span><span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-slate-400">No items provided.</p>}
            </section>
          ))}
        </div>

        <section className="bg-white rounded-2xl border border-[#f7d6d6] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#f7d6d6] bg-[#fff9f9] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Question &amp; Answer Breakdown</h2>
              <p className="text-xs text-slate-500">Compare the expected answer with your submitted response.</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#fdeaea] text-rose-700 text-xs font-bold">
              {questionsAnswers.length} Questions
            </span>
          </div>

          {questionsAnswers.length ? (
            <div className="divide-y divide-slate-100">
              {questionsAnswers.map((item, index) => {
                const candidateAnswer = item.candidateAnswer ?? item.actualCandidateAnswer ?? item.answer ?? 'Unanswered'
                const correctAnswer = item.correctAnswer ?? item.actualAnswer ?? item.modelAnswer ?? 'Correct answer unavailable.'
                const isCode = Boolean(item.isCode || item.submittedCode)
                return (
                  <article key={item._id || item.questionNumber || index} className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold">
                        Q{item.questionNumber ?? index + 1}
                      </span>
                      {item.type && (
                        <span className="px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold capitalize">
                          {item.type}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.questionText || 'Question text unavailable.'}</h3>

                    {Array.isArray(item.expectedTopics) && item.expectedTopics.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-semibold text-slate-400">Expected Topics:</span>
                        {item.expectedTopics.map((topic, topicIndex) => (
                          <span key={`${topic}-${topicIndex}`} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">{topic}</span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5">Correct / Expected Answer</p>
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{correctAnswer}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-[#fff9f9] border border-[#f7d6d6]/80">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Candidate's Submitted Answer</p>
                        {isCode ? (
                          <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap overflow-x-auto">{candidateAnswer}</pre>
                        ) : (
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{candidateAnswer}</p>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="p-6 text-sm text-slate-500">No question-and-answer data was returned with this evaluation.</p>
          )}
        </section>
      </main>
    </div>
  )
}

export default CandidatePracticeResult
