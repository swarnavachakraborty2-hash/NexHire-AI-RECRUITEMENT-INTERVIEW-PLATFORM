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
  const [qaBreakdown, setQaBreakdown] = useState([])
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
          const data = res?.data?.data
          if (isMounted && data) {
            setInterview(data.interview || null)
            setEvaluation(data.evaluation || null)
            setQaBreakdown(data.qaBreakdown || [])
          }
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
          <p className="text-xs text-slate-500 mt-1">Fetching your AI evaluation and Q&amp;A breakdown.</p>
        </div>
      </div>
    )
  }

  if (errorMsg || !evaluation) {
    return (
      <div className="min-h-screen bg-[#fdeaea] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-[#f7d6d6] p-8 text-center shadow-sm max-w-md w-full space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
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

  const overallScore = evaluation.overallScore ?? 0
  const overallCfg = getScoreColor(overallScore)
  const scoreCards = [
    { label: 'Technical Skills', score: evaluation.technicalScore ?? 0 },
    { label: 'Communication', score: evaluation.communicationScore ?? 0 },
    { label: 'Problem Solving', score: evaluation.problemSolvingScore ?? 0 },
  ]
  const summaryText = evaluation.feedBackSummary || evaluation.feedbackSummary

  return (
    <div className="min-h-screen bg-[#fdeaea] font-sans pb-16">
      {/* ── Dark AI Studio Report Hero ─────────────────────────────────────── */}
      <div className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <button
              onClick={() => navigate('/candidate/practice')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back to Practice Studio</span>
            </button>

            <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              Completed Report
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-1.5">
                AI Performance Evaluation
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {interview?.title || 'Practice Interview Report'}
              </h1>
              <div className="flex items-center gap-3 flex-wrap text-xs text-slate-400 mt-2">
                <span>{interview?.interviewType || 'Technical'}</span>
                <span>&bull;</span>
                <span>{interview?.difficulty || 'Mid-Level'}</span>
                {interview?.duration && (
                  <>
                    <span>&bull;</span>
                    <span>{interview.duration} mins</span>
                  </>
                )}
                {evaluation.createdAt && (
                  <>
                    <span>&bull;</span>
                    <span>
                      Evaluated on{' '}
                      {new Date(evaluation.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Overall Score Badge */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-2xl px-6 py-4 flex items-center gap-4 shrink-0">
              <div className="text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Overall Score</p>
                <p className="text-3xl font-extrabold text-white mt-0.5">
                  {overallScore}
                  <span className="text-sm font-semibold text-slate-400"> / 100</span>
                </p>
              </div>
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-extrabold text-base ${overallCfg.badge}`}
              >
                {overallScore >= 80 ? 'A' : overallScore >= 60 ? 'B' : 'C'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content ───────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* 3 Score Breakdown Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {scoreCards.map((card) => {
            const cfg = getScoreColor(card.score)
            return (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-[#f7d6d6] p-5 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </span>
                  <span className={`text-xl font-extrabold ${cfg.text}`}>{card.score}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`}
                    style={{ width: `${Math.min(100, Math.max(0, card.score))}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* Summary Card (if available) */}
        {summaryText && (
          <div className="bg-white rounded-2xl border border-[#f7d6d6] p-6 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 mb-2">Executive Summary</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{summaryText}</p>
          </div>
        )}

        {/* Strengths / Weaknesses / Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Strengths */}
          <div className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <h3 className="text-sm font-extrabold text-slate-900">Key Strengths</h3>
            </div>
            <ul className="space-y-2.5">
              {(evaluation.strengths || []).map((item, idx) => (
                <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                  <span className="text-emerald-600 font-bold mt-0.5">+</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div className="bg-white rounded-2xl border border-amber-200 p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <h3 className="text-sm font-extrabold text-slate-900">Areas to Improve</h3>
            </div>
            <ul className="space-y-2.5">
              {(evaluation.weaknesses || []).map((item, idx) => (
                <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                  <span className="text-amber-600 font-bold mt-0.5">!</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Recommendations */}
          <div className="bg-white rounded-2xl border border-[#f7d6d6] p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              <h3 className="text-sm font-extrabold text-slate-900">Actionable Recommendations</h3>
            </div>
            <ul className="space-y-2.5">
              {(evaluation.recommendations || []).map((item, idx) => (
                <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                  <span className="text-rose-600 font-bold mt-0.5">&rarr;</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Question-by-Question Review */}
        {qaBreakdown.length > 0 && (
          <section className="bg-white rounded-2xl border border-[#f7d6d6] shadow-xs overflow-hidden">
            <div className="p-5 border-b border-[#f7d6d6] bg-[#fff9f9] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Question &amp; Answer Breakdown</h2>
                <p className="text-xs text-slate-500">Review every question asked and your recorded response</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#fdeaea] text-rose-700 text-xs font-bold">
                {qaBreakdown.length} Questions
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {qaBreakdown.map((item) => (
                <div key={item._id || item.questionNumber} className="p-5 sm:p-6 space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold">
                      Q{item.questionNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold capitalize">
                      {item.type}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 leading-snug">{item.questionText}</h4>

                  {item.expectedTopics?.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-semibold text-slate-400">Expected Topics:</span>
                      {item.expectedTopics.map((topic, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-[#fff9f9] border border-[#f7d6d6]/80">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Your Submitted Answer
                    </p>
                    {item.isCode ? (
                      <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap overflow-x-auto">
                        {item.candidateAnswer}
                      </pre>
                    ) : (
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {item.candidateAnswer}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default CandidatePracticeResult
