import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-slate-50'
const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-800'

function CandidateProfileSetup() {
  const navigate = useNavigate()
  const location = useLocation()
  const resumeInputRef = useRef(null)
  const [fullName, setFullName] = useState(location.state?.fullName || '')
  const [preferredRole, setPreferredRole] = useState('')
  const [education, setEducation] = useState('')
  const [experience, setExperience] = useState('')
  const [skills, setSkills] = useState('')
  const [resume, setResume] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return
    if (!fullName.trim()) {
      setError('Please enter your full name.')
      return
    }
    setSaving(true)
    setError('')
    const formData = new FormData()
    formData.append('fullName', fullName.trim())
    formData.append('preferredRole', preferredRole.trim())
    formData.append('education', education.trim())
    formData.append('experience', experience.trim())
    
    const skillList = skills.split(',').map((skill) => skill.trim()).filter(Boolean)
    formData.append('skills', JSON.stringify(skillList))
    if (resume) formData.append('resume', resume)

    try {
      await asyncHandler(() => api.post('/candidate/set-profile', formData))
      navigate('/candidate/home', { replace: true })
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#fdeaea] px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-600 text-lg font-extrabold text-white">N</span>
          <div>
            <p className="text-lg font-extrabold leading-tight tracking-tight">NexHire</p>
            <p className="text-xs font-semibold text-rose-700">Candidate Hub</p>
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.5fr]">
          <aside className="rounded-3xl border border-rose-200 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-lg sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-300">Welcome to NexHire</p>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight">Set up your candidate profile</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Tell us about your background so your profile is ready for job applications and interviews.
            </p>
            <div className="mt-8 space-y-4 border-t border-slate-700 pt-6">
              <div className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rose-500/20 text-xs font-bold text-rose-200">1</span>
                <p className="text-sm leading-relaxed text-slate-200">Add your name and career details.</p>
              </div>
              <div className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rose-500/20 text-xs font-bold text-rose-200">2</span>
                <p className="text-sm leading-relaxed text-slate-200">List the skills you want recruiters to see.</p>
              </div>
              <div className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rose-500/20 text-xs font-bold text-rose-200">3</span>
                <p className="text-sm leading-relaxed text-slate-200">Upload a résumé if you have one.</p>
              </div>
            </div>
          </aside>

          <section className="rounded-3xl border border-rose-100 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="profile-form-title">
            <h2 id="profile-form-title" className="text-xl font-extrabold tracking-tight">Profile details</h2>
            <p className="mt-1 text-sm text-slate-500">Your full name is required. You can edit the other details later.</p>

            <form onSubmit={handleSubmit} className="mt-6">
              {error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
              <fieldset disabled={saving} className="space-y-5">
                <legend className="sr-only">Candidate profile</legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fullName" className={labelClass}>Full name <span className="text-rose-600">*</span></label>
                    <input id="fullName" autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputClass} placeholder="Your full name" />
                  </div>
                  <div>
                    <label htmlFor="preferredRole" className={labelClass}>Preferred role</label>
                    <input id="preferredRole" value={preferredRole} onChange={(event) => setPreferredRole(event.target.value)} className={inputClass} placeholder="e.g. Full-stack developer" />
                  </div>
                </div>
                <div>
                  <label htmlFor="education" className={labelClass}>Education</label>
                  <input id="education" value={education} onChange={(event) => setEducation(event.target.value)} className={inputClass} placeholder="e.g. BCA, Computer Applications" />
                </div>
                <div>
                  <label htmlFor="experience" className={labelClass}>Experience</label>
                  <textarea id="experience" rows={3} value={experience} onChange={(event) => setExperience(event.target.value)} className={inputClass} placeholder="Describe your work, internships or projects" />
                </div>
                <div>
                  <label htmlFor="skills" className={labelClass}>Skills</label>
                  <input id="skills" value={skills} onChange={(event) => setSkills(event.target.value)} className={inputClass} placeholder="e.g. React, Node.js, MongoDB" />
                  <p className="mt-1.5 text-xs text-slate-500">Separate skills with commas.</p>
                </div>
                <div>
                  <label htmlFor="resume" className={labelClass}>Résumé <span className="font-normal text-slate-500">(optional)</span></label>
                  <input ref={resumeInputRef} id="resume" type="file" accept=".pdf,.doc,.docx" onChange={(event) => setResume(event.target.files?.[0] || null)} className="block w-full rounded-xl border border-slate-200 text-sm text-slate-600 file:mr-3 file:border-0 file:bg-rose-50 file:px-4 file:py-3 file:font-semibold file:text-rose-700" />
                  <p className="mt-1.5 text-xs text-slate-500">PDF, DOC or DOCX</p>
                  {resume && <button type="button" onClick={() => { setResume(null); if (resumeInputRef.current) resumeInputRef.current.value = '' }} className="mt-2 text-xs font-semibold text-rose-700 underline">Remove file</button>}
                </div>
                <div className="border-t border-slate-100 pt-5">
                  <button type="submit" className="w-full rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60">
                    {saving ? 'Saving profile…' : 'Save profile and continue'}
                  </button>
                </div>
              </fieldset>
            </form>
          </section>
        </div>
      </div>
    </main>
  )
}

export default CandidateProfileSetup
