import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'

const DEFAULT_LOGO = 'https://ui-avatars.com/api/?background=0f172a&color=fff&bold=true&size=128'

function getStatusConfig(status) {
  switch (status?.toLowerCase()) {
    case 'completed':
      return {
        label: 'Completed',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      }
    case 'draft':
    default:
      return {
        label: 'Scheduled',
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500',
        buttonLabel: 'Start Interview',
        buttonClass: 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs',
      }
  }
}

function getDifficultyBadge(difficulty) {
  switch (difficulty?.toLowerCase()) {
    case 'senior':
      return 'bg-rose-500/10 text-rose-700 border-rose-200'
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

function CandidateInterviews() {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showWarning, setShowWarning] = useState(false)
  const [interviewId, setInterviewId] = useState(null)
  const [warningError, setWarningError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let isMounted = true

    const fetchInterviews = async () => {
      try {
        await asyncHandler(async () => {
          const res = await api.get('/interview/get-all-jobs-interviews')
          if (isMounted && res?.data?.data) {
            setInterviews(res.data.data)
          }
        })
      } catch (error) {
        if (isMounted) setInterviews([])
        console.log('could not fetch interviews', error)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchInterviews()

    return () => {
      isMounted = false
    }
  }, [])

  const handleActionClick = (interview) => {
    const status = interview.status?.toLowerCase()
    if (status === 'draft') {
      setInterviewId(interview._id)
      setWarningError('')
      setShowWarning(true)
    }
  }

  const handleNavigation = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      }
      navigate(`/candidate/interview/session/${interviewId}`)
    } catch {
      setWarningError('Fullscreen could not start. Please try again to continue.')
    }
  }

  const counts = {
    all: interviews.length,
    draft: interviews.filter((i) => i.status?.toLowerCase() === 'draft').length,
    completed: interviews.filter((i) => i.status?.toLowerCase() === 'completed').length,
  }

  const filteredInterviews = interviews.filter((item) => {
    const normalizedStatus = (item.status || 'draft').toLowerCase()
    if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      return (
        item.title?.toLowerCase().includes(q) ||
        item.jobId?.title?.toLowerCase().includes(q) ||
        item.companyId?.name?.toLowerCase().includes(q) ||
        item.interviewType?.toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <main className="px-6 sm:px-10 py-8 max-w-5xl mx-auto">
      {location.state?.interviewCompleted && (
        <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Interview completed. Your recording and responses have been saved for the recruiting team.
        </div>
      )}
      {showWarning && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="interview-entry-warning-title"
            aria-describedby="interview-entry-warning-description"
            className="w-full max-w-xl rounded-3xl border border-rose-100 bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-5 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700" aria-hidden="true">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0Z" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-rose-700">Before you begin</p>
                <h2 id="interview-entry-warning-title" className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                  Please read these interview requirements
                </h2>
              </div>
            </div>

            <div id="interview-entry-warning-description" className="space-y-4 text-sm leading-relaxed text-slate-600">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="font-bold text-slate-900">Stay in fullscreen</h3>
                <p className="mt-1">
                  The interview opens in fullscreen. Exiting fullscreen, reloading the page, or leaving the session may mark your interview as abandoned, and it may not be considered.
                </p>
              </div>

              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                <h3 className="font-bold text-slate-900">Camera and microphone recording is required</h3>
                <p className="mt-1">
                  Your camera video and microphone audio will be recorded throughout the interview and included in the interview report for the recruiting team to review. When your browser asks, allow camera and microphone access. If you deny access or recording cannot start, the interview may be marked abandoned and not considered.
                </p>
              </div>

              <p className="text-xs text-slate-500">
                Select <span className="font-bold text-slate-700">Agree and Continue</span> only if you understand and accept these requirements.
              </p>
            </div>

            {warningError && (
              <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">
                {warningError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowWarning(false)
                  setInterviewId(null)
                  setWarningError('')
                }}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Not now
              </button>
              <button
                type="button"
                onClick={handleNavigation}
                className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700"
              >
                Agree and Continue
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="flex items-center text-xs text-slate-500 mb-4">
        <div className="flex items-center gap-2">
          <span>Workspace</span>
          <span className="text-slate-400">/</span>
          <span className="font-semibold text-slate-800">AI Interviews</span>
        </div>
      </div>

      {/* Hero Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-rose-600 text-xs font-bold tracking-wide uppercase mb-2">
            <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
            <span>Official Assessments</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Recruitment AI Interviews
          </h1>
          <p className="text-slate-600 text-sm mt-1.5 max-w-2xl">
            Complete AI-led technical and behavioral interview rounds assigned to you by hiring teams.
          </p>
        </div>

        <button
          onClick={() => navigate('/candidate/practice')}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shrink-0 shadow-xs"
        >
          Open Practice Arena
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-2xl border border-[#f7d6d6] p-3 sm:p-4 shadow-xs mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'draft', label: 'Scheduled', count: counts.draft },
            { id: 'completed', label: 'Completed', count: counts.completed },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${statusFilter === tab.id
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-[#fdeaea]/70 hover:text-slate-900'
                }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${statusFilter === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-[#fdeaea] text-rose-600'
                  }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <svg
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search job, company..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#fff9f9] border border-[#f7d6d6] rounded-xl outline-none text-slate-800 placeholder-slate-400 focus:border-rose-400"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-[#f7d6d6] p-6 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-200" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-1/3 bg-slate-200 rounded" />
                  <div className="h-3 w-1/4 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="h-4 w-1/2 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filteredInterviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#f7d6d6] p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#fdeaea] border border-[#f7d6d6] text-rose-600 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {interviews.length === 0 ? 'No job interviews assigned yet' : 'No matching interviews found'}
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
            {interviews.length === 0
              ? 'When a recruiter shortlists you and schedules an AI interview round, it will appear right here.'
              : 'Try clearing your search or switching status filters.'}
          </p>
          {interviews.length === 0 && (
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                onClick={() => navigate('/candidate/home')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
              >
                Browse Jobs
              </button>
              <button
                onClick={() => navigate('/candidate/practice')}
                className="px-4 py-2 rounded-xl bg-white border border-[#f7d6d6] hover:bg-rose-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Try AI Practice
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredInterviews.map((interview) => {
            const statusCfg = getStatusConfig(interview.status)
            const companyName = interview.companyId?.name || 'Hiring Company'
            const companyLogo =
              interview.companyId?.logo ||
              `${DEFAULT_LOGO}&name=${encodeURIComponent(companyName)}`
            const jobTitle = interview.jobId?.title || 'Role Assessment'
            const formattedDate = interview.createdAt
              ? new Date(interview.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
              : ''

            return (
              <div
                key={interview._id}
                className="bg-white rounded-2xl border border-[#f7d6d6] hover:border-rose-300 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={companyLogo}
                    alt={companyName}
                    onError={(e) => {
                      e.currentTarget.src = `${DEFAULT_LOGO}&name=${encodeURIComponent(companyName)}`
                    }}
                    className="w-12 h-12 rounded-xl object-cover border border-[#f7d6d6] shrink-0"
                  />

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-slate-900 truncate">
                        {interview.title}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${statusCfg.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                        {statusCfg.label}
                      </span>
                      {interview.difficulty && (
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${getDifficultyBadge(
                            interview.difficulty
                          )}`}
                        >
                          {interview.difficulty}
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-slate-700">
                      {companyName} &bull; <span className="text-rose-600">{jobTitle}</span>
                    </p>

                    <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-slate-500">
                      <span className="capitalize">{interview.interviewType || 'Technical'}</span>
                      <span>&bull;</span>
                      <span>{interview.duration ? `${interview.duration} mins` : 'Flexible'}</span>
                      {interview.jobId?.method && (
                        <>
                          <span>&bull;</span>
                          <span>{interview.jobId.method}</span>
                        </>
                      )}
                      {formattedDate && (
                        <>
                          <span>&bull;</span>
                          <span>Assigned {formattedDate}</span>
                        </>
                      )}
                    </div>

                    {Array.isArray(interview.answerModes) && interview.answerModes.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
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
                </div>

                {['draft', 'active'].includes((interview.status || 'draft').toLowerCase()) && (
                  <div className="flex items-center gap-3 shrink-0 md:self-center">
                    <button
                      onClick={() => handleActionClick(interview)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${statusCfg.buttonClass}`}
                    >
                      <span>{statusCfg.buttonLabel}</span>
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}

export default CandidateInterviews
