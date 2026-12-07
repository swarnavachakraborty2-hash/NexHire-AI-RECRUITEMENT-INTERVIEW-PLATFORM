import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios.js'

function getDifficultyBadge(difficulty) {
  switch (difficulty?.toLowerCase()) {
    case 'senior':
      return 'bg-rose-500/15 text-rose-700 border-rose-200'
    case 'mid-level':
    case 'intermediate':
      return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'junior':
    case 'beginner':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}

function getStatusConfig(status) {
  switch (status?.toLowerCase()) {
    case 'active':
      return {
        label: 'Active',
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500 animate-pulse',
        buttonLabel: 'Continue',
        buttonClass: 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm',
      }
    case 'completed':
      return {
        label: 'Completed',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
        buttonLabel: 'View',
        buttonClass: 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-2xs',
      }
    case 'draft':
    default:
      return {
        label: status || 'Draft',
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500',
        buttonLabel: 'Start',
        buttonClass: 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm',
      }
  }
}

function CandidatePractice() {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')

  //interview creation form
  const [isCreating, setIsCreating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [createError, setCreateError] = useState('')
  const [title, setTitle] = useState('')
  const [topics, setTopics] = useState('')
  const [interviewType, setInterviewType] = useState('technical')
  const [difficulty, setDifficulty] = useState('Mid-Level')
  const [duration, setDuration] = useState(15)
  const [answerModes, setAnswerModes] = useState([])

  const navigate = useNavigate()


  useEffect(() => {
    let isMounted = true
    const fetchPracticeInterviews = async () => {
      setLoading(true)
      try {
        await asyncHandler(async () => {
          const res = await api.get('/interview/practice/interviews')
          if (isMounted) {
            setInterviews(res?.data?.data || [])
          }
        })
      } catch (err) {
        if (isMounted) {
          setInterviews([])
          console.log(err?.response?.data?.message || err?.message)
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchPracticeInterviews()
    return () => {
      isMounted = false
    }
  }, [])

  const handleActionClick = (interview) => {
    const status = interview.status?.toLowerCase()
    if (status === 'completed') {
      navigate(`/candidate/practice/result/${interview._id}`)
    } else {
      navigate(`/candidate/practice/session/${interview._id}`)
    }
  }

  const handleDeleteInterview = async (interviewId) => {
    try {
      await asyncHandler(async () => {
        const res = await api.delete(`/interview/candidate/delete-interview/${interviewId}`)
        if (res?.data?.statusCode === 200) {
          setInterviews((prev) => prev.filter((i) => i._id.toString() !== interviewId.toString()))
        }
      })
    } catch (error) {
      console.log("could not delete interview", err)
    }
  }

  const counts = {
    all: interviews.length,
    draft: interviews.filter((i) => !i.status || i.status?.toLowerCase() === 'draft').length,
    active: interviews.filter((i) => i.status?.toLowerCase() === 'active').length,
    completed: interviews.filter((i) => i.status?.toLowerCase() === 'completed').length,
  }

  const filteredInterviews = interviews.filter((item) => {
    const normalizedStatus = (item.status || 'draft').toLowerCase()
    if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false
    return true
  })


  const toggleAnswerMode = (mode) => {
    setAnswerModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    )
  }

  const resetCreateForm = () => {
    setTitle('')
    setInterviewType('technical')
    setDifficulty('Mid-Level')
    setDuration(15)
    setAnswerModes([])
    setTopics('')
    setCreateError('')
  }

  const onCreateInterview = async (e) => {
    e.preventDefault()
    if (!title.trim() || !interviewType || !difficulty || !duration || Number(duration) < 1) {
      setCreateError('Please fill in all required fields.')
      return
    }

    setSubmitting(true)
    setCreateError('')
    try {
      await asyncHandler(async () => {
        const res = await api.post('/interview/practice/create-interview', {
          title: title.trim(),
          interviewType,
          difficulty,
          duration: Number(duration),
          answerModes: answerModes.length ? answerModes : [],
          topics: topics.trim(),
        })
        if (res?.data?.data) {
          setInterviews((prev) => [res.data.data, ...prev])
          setIsCreating(false)
          resetCreateForm()
        }
      })
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || 'Could not create interview'
      setCreateError(msg)
      console.log('could not create interview:: ', msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#fdeaea] font-sans pb-16">
      {/* ── Signature Dark AI Studio Hero Banner ───────────────────────────── */}
      <div className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 mb-8">
            <button
              onClick={() => navigate('/candidate/home')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back to Workspace</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-600/20 border border-rose-500/30 text-rose-300 text-xs font-bold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>NEXHIRE AI STUDIO</span>
              </div>

              <button
                onClick={() => {
                  resetCreateForm()
                  setIsCreating(true)
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>Create Interview</span>
              </button>
            </div>
          </div>

          {/* Hero Content + Quick Stats */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-widest mb-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>AI Practice Interviews</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Sharpen your skills before the real round.
              </h1>
              <p className="text-slate-400 text-sm mt-2.5 leading-relaxed">
                Practice realistic technical, behavioral, and system design interviews tailored to your target role—powered by real-time AI evaluation and detailed scorecards.
              </p>
            </div>

            {/* Stats Strip */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="bg-slate-800/80 border border-slate-700 rounded-2xl px-4 py-3 min-w-[100px]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Drafts</p>
                <p className="text-2xl font-extrabold text-white mt-0.5">{counts.draft}</p>
              </div>
              <div className="bg-slate-800/80 border border-slate-700 rounded-2xl px-4 py-3 min-w-[100px]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">Active</p>
                <p className="text-2xl font-extrabold text-white mt-0.5">{counts.active}</p>
              </div>
              <div className="bg-slate-800/80 border border-slate-700 rounded-2xl px-4 py-3 min-w-[100px]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">Completed</p>
                <p className="text-2xl font-extrabold text-white mt-0.5">{counts.completed}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content Area ──────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Filter & Search Toolbar */}
        <div className="bg-white rounded-2xl border border-[#f7d6d6] p-3 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Status Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'All Sessions', count: counts.all },
              { id: 'draft', label: 'Draft', count: counts.draft },
              { id: 'active', label: 'Active', count: counts.active },
              { id: 'completed', label: 'Completed', count: counts.completed },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${statusFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-[#fdeaea]/70 hover:text-slate-900'
                  }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusFilter === tab.id
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#fdeaea] text-rose-600'
                    }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>


        </div>

        {/* ── Interviews Grid ────────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-[#f7d6d6] p-6 space-y-4 animate-pulse"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-20 bg-rose-100 rounded-lg" />
                  <div className="h-5 w-16 bg-slate-100 rounded-lg" />
                </div>
                <div className="h-6 w-3/4 bg-slate-200 rounded-lg" />
                <div className="h-4 w-1/2 bg-slate-100 rounded-lg" />
                <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                  <div className="h-4 w-24 bg-slate-100 rounded-lg" />
                  <div className="h-9 w-24 bg-rose-100 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredInterviews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#f7d6d6] p-12 text-center shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 text-rose-500 flex items-center justify-center mx-auto mb-4 shadow-sm">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {interviews.length === 0 ? 'No practice interviews yet' : 'No matching interviews found'}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
              {interviews.length === 0
                ? 'Your AI practice sessions will appear here once created. Get ready to test your technical and communication skills.'
                : 'Try adjusting your status filter or search query to find a specific practice session.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredInterviews.map((interview) => {
              const statusCfg = getStatusConfig(interview.status)
              const formattedDate = interview.createdAt
                ? new Date(interview.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
                : 'Recently created'

              return (
                <div
                  key={interview._id}
                  className="bg-white rounded-2xl border border-[#f7d6d6] hover:border-rose-300 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden group"
                >
                  {/* Top Accent Strip */}
                  <div className="h-1.5 w-full bg-slate-900 group-hover:bg-rose-600 transition-colors" />

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      {/* Status & Difficulty Row */}
                      <div className="flex items-center justify-between gap-2 mb-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border capitalize ${statusCfg.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                          {statusCfg.label}
                        </span>

                        <div className="flex items-center gap-2">
                          {interview.difficulty && (
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border capitalize ${getDifficultyBadge(
                                interview.difficulty
                              )}`}
                            >
                              {interview.difficulty}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteInterview(interview._id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete interview"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {/* Title */}
                      <h3 className="text-base font-extrabold text-slate-900 leading-snug group-hover:text-rose-600 transition-colors">
                        {interview.title}
                      </h3>

                      {/* Interview Meta Grid */}
                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <div className="bg-[#fff9f9] border border-[#f7d6d6]/70 rounded-xl p-2.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                            Category
                          </span>
                          <span className="text-xs font-bold text-slate-800 mt-0.5 block truncate">
                            {interview.interviewType || 'Technical'}
                          </span>
                        </div>

                        <div className="bg-[#fff9f9] border border-[#f7d6d6]/70 rounded-xl p-2.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                            Duration
                          </span>
                          <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                            {interview.duration ? `${interview.duration} mins` : 'Flexible'}
                          </span>
                        </div>
                      </div>

                      {/* Answer Modes Pills */}
                      {Array.isArray(interview.answerModes) && interview.answerModes.length > 0 && (
                        <div className="mt-3.5 flex items-center gap-1.5 flex-wrap">
                          {interview.answerModes.map((mode, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold capitalize"
                            >
                              {mode}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer: Date + Action Button */}
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{formattedDate}</span>
                      </div>

                      <button
                        onClick={() => handleActionClick(interview)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${statusCfg.buttonClass}`}
                      >
                        <span>{statusCfg.buttonLabel}</span>
                        {interview.status?.toLowerCase() === 'completed' ? (
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* ── Create Practice Interview Modal ────────────────────────────────── */}
      {isCreating && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => !submitting && setIsCreating(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#f7d6d6] shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold">Create AI Practice Interview</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure your session and let AI generate tailored questions.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsCreating(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={onCreateInterview} className="p-5 sm:p-6 space-y-4">
              {createError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {createError}
                </div>
              )}

              {/* Title (Required) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Interview Title <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full Stack MERN Developer"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#f7d6d6] bg-[#fff9f9] text-sm text-slate-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-500/15"
                />
              </div>

              {/* Interview Type & Difficulty (Required) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Interview Type <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    value={interviewType}
                    onChange={(e) => setInterviewType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#f7d6d6] bg-[#fff9f9] text-sm text-slate-800 outline-none focus:border-rose-400"
                  >
                    <option value="technical">Technical</option>
                    <option value="verbal">Verbal</option>
                    <option value="behavioral">Behavioral</option>
                    <option value="communicational">Communicational</option>
                    <option value="situational">Situational</option>
                    <option value="competency-based">Competency-Based</option>
                    <option value="strengths-based">Strengths-Based</option>
                    <option value="brain-teasers">Brain-Teasers</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Difficulty <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#f7d6d6] bg-[#fff9f9] text-sm text-slate-800 outline-none focus:border-rose-400"
                  >
                    <option value="Junior">Junior</option>
                    <option value="Mid-Level">Mid-Level</option>
                    <option value="Senior">Senior</option>
                  </select>
                </div>
              </div>

              {/* Duration (Required) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Duration (minutes) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={120}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 15"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#f7d6d6] bg-[#fff9f9] text-sm text-slate-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-500/15"
                />
              </div>

              {/* Answer Modes (Optional multi-select) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Answer Modes <span className="text-slate-400 font-normal">(Optional — select one or more)</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {['audio', 'text', 'coding'].map((mode) => {
                    const selected = answerModes.includes(mode)
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => toggleAnswerMode(mode)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border capitalize transition cursor-pointer ${selected
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-[#fff9f9] text-slate-600 border-[#f7d6d6] hover:border-rose-300'
                          }`}
                      >
                        {selected ? `✓ ${mode}` : mode}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Topics (Optional string) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Topics <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={topics}
                  onChange={(e) => setTopics(e.target.value)}
                  placeholder="e.g. React Hooks, Node.js, MongoDB"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#f7d6d6] bg-[#fff9f9] text-sm text-slate-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-500/15"
                />
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shadow-sm"
                >
                  {submitting ? 'Generating Questions...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default CandidatePractice
