import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'

function getInterviewStatus(interview) {
  if (interview.isAbandoned) {
    return { label: 'Abandoned', className: 'bg-rose-50 text-rose-700 border-rose-200' }
  }
  if (interview.isCompleted) {
    return { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  }
  if (interview.isActive) {
    return { label: 'Active', className: 'bg-amber-50 text-amber-700 border-amber-200' }
  }
  return { label: 'Not completed', className: 'bg-amber-50 text-amber-700 border-amber-200' }
}

function RecruiterCandidateInterviews() {
  const { id, companyId, candidateId } = useParams()
  const navigate = useNavigate()

  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    let isMounted = true
    const fetchInterviews = async () => {
      setLoading(true)
      setErrorMsg('')
      try {
        await asyncHandler(async () => {
          const res = await api.get(
            `/interview/recruitment/job-candidate-interviews/${companyId}/${id}/${candidateId}`
          )
          if (isMounted) {
            setInterviews(res?.data?.data || [])
          }
        })
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err?.response?.data?.message || 'Failed to load candidate interviews')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    if (id && companyId && candidateId) fetchInterviews()
    return () => {
      isMounted = false
    }
  }, [id, companyId, candidateId])

  return (
    <div className="min-h-screen bg-[#fdeaea] font-sans pb-16">
      <div className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer mb-5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back</span>
          </button>

          <p className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-1">
            Candidate Assessment History
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Candidate Job Interviews
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            All AI interviews assigned to this candidate for this role.
          </p>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-4">
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#f7d6d6] p-10 text-center text-xs text-slate-400 font-semibold">
            Loading candidate interviews...
          </div>
        ) : interviews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#f7d6d6] p-10 text-center text-xs text-slate-400 font-semibold">
            No interviews found for this candidate on this job.
          </div>
        ) : (
          <div className="space-y-4">
            {interviews.map((interview) => {
              const interviewStatus = getInterviewStatus(interview)
              const createdDate = interview.createdAt
                ? new Date(interview.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : ''

              return (
                <div
                  key={interview._id}
                  className="bg-white rounded-2xl border border-[#f7d6d6] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-rose-300 transition"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-slate-900">{interview.title}</h3>
                      <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${interviewStatus.className}`}>
                        {interviewStatus.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 capitalize">
                      {interview.interviewType} &bull; {interview.difficulty} &bull; {interview.duration} mins
                      {createdDate ? ` • Created ${createdDate}` : ''}
                    </p>

                    {Array.isArray(interview.answerModes) && interview.answerModes.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {interview.answerModes.map((mode, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold capitalize">
                            {mode}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {interview.isCompleted ? (
                    <button
                      onClick={() =>
                        navigate(`/recruiter/job/${id}/${companyId}/${candidateId}/${interview._id}/report`)
                      }
                      className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shrink-0 shadow-xs"
                    >
                      View Report
                    </button>
                  ) : interview.isAbandoned ? (
                    <span className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold shrink-0">
                      Abandoned · no report
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

export default RecruiterCandidateInterviews
