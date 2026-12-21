import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-800'

function RecruiterProfileSetup() {
  const navigate = useNavigate()
  const debounceRef = useRef(null)
  const [activeBar, setActiveBar] = useState('create-company')
  const [companyForm, setCompanyForm] = useState({
    name: '',
    website: '',
    industry: '',
    description: '',
  })
  const [logo, setLogo] = useState(null)
  const [search, setSearch] = useState('')
  const [companies, setCompanies] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')


  // Search after the recruiter stops typing for 300 milliseconds.
  useEffect(() => {
    if (activeBar !== 'join-company' || !search.trim()) return
    let active = true

    debounceRef.current = window.setTimeout(async () => {
      try {
        const response = await api.post('/company/search-companies', { search: search.trim() })
        if (active) {
          const matches = response.data.data.filter((company) =>
            company.name.toLowerCase().startsWith(search.trim().toLowerCase())
          )
          setCompanies(matches)
        }
      } catch (err) {
        if (active && err?.response?.data?.message !== 'no companies matched your search') {
          setError(err?.response?.data?.message || 'Could not search companies.')
        }
      } finally {
        if (active) setSearchLoading(false)
      }
    }, 300)

    return () => {
      active = false
      window.clearTimeout(debounceRef.current)
    }
  }, [activeBar, search])

  const changeTab = (tab) => {
    setActiveBar(tab)
    setSearch('')
    setCompanies([])
    setSearchLoading(false)
    setError('')
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setCompanyForm((previous) => ({ ...previous, [name]: value }))
  }

  const handleSearchChange = (event) => {
    const value = event.target.value
    setSearch(value)
    setCompanies([])
    setSearchLoading(Boolean(value.trim()))
    setError('')
  }

  const onCreateCompany = async (event) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')

    const formData = new FormData()
    formData.append('name', companyForm.name.trim())
    formData.append('website', companyForm.website.trim())
    formData.append('industry', companyForm.industry.trim())
    formData.append('description', companyForm.description.trim())
    if (logo) formData.append('logo', logo)

    try {
      await asyncHandler(() => api.post('/company/create', formData))
      navigate('/recruiter/home', { replace: true })
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not create the company.')
    } finally {
      setSaving(false)
    }
  }

  const onJoinCompany = async (companyId) => {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await asyncHandler(() => api.post('/company/join/' + companyId, {}))
      navigate('/recruiter/home', { replace: true })
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not join the company.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#fdeaea] px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-600 text-lg font-extrabold text-white">N</span>
          <div>
            <p className="text-lg font-extrabold">NexHire</p>
            <p className="text-xs font-semibold text-rose-700">Recruiter Portal</p>
          </div>
        </div>

        <section className="rounded-3xl border border-rose-100 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight">Set up your company</h1>
          <p className="mt-2 text-sm text-slate-600">Create a company or join one already on NexHire.</p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" aria-label="Company setup options">
            {['create-company', 'join-company'].map((tab) => (
              <button
                key={tab}
                type="button"
                disabled={saving}
                aria-pressed={activeBar === tab}
                onClick={() => changeTab(tab)}
                className={activeBar === tab
                  ? 'rounded-lg bg-rose-600 px-3 py-2.5 text-sm font-bold text-white'
                  : 'rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-white'}
              >
                {tab === 'create-company' ? 'Create company' : 'Join company'}
              </button>
            ))}
          </div>

          {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

          {activeBar === 'create-company' ? (
            <form onSubmit={onCreateCompany} className="mt-6 space-y-5">
              <fieldset disabled={saving} className="space-y-5">
                <legend className="sr-only">Company details</legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className={labelClass}>Company name</label>
                    <input id="name" name="name" required value={companyForm.name} onChange={handleFormChange} className={inputClass} placeholder="Company name" />
                  </div>
                  <div>
                    <label htmlFor="website" className={labelClass}>Website</label>
                    <input id="website" name="website" type="url" required value={companyForm.website} onChange={handleFormChange} className={inputClass} placeholder="https://example.com" />
                  </div>
                </div>
                <div>
                  <label htmlFor="industry" className={labelClass}>Industry</label>
                  <input id="industry" name="industry" required value={companyForm.industry} onChange={handleFormChange} className={inputClass} placeholder="e.g. Software development" />
                </div>
                <div>
                  <label htmlFor="description" className={labelClass}>Description</label>
                  <textarea id="description" name="description" rows={4} required value={companyForm.description} onChange={handleFormChange} className={inputClass} placeholder="Tell us about the company" />
                </div>
                <div>
                  <label htmlFor="logo" className={labelClass}>Company logo <span className="font-normal text-slate-500">(optional)</span></label>
                  <input id="logo" type="file" accept="image/*" onChange={(event) => setLogo(event.target.files?.[0] || null)} className="block w-full rounded-xl border border-slate-200 text-sm text-slate-600 file:mr-3 file:border-0 file:bg-rose-50 file:px-4 file:py-3 file:font-semibold file:text-rose-700" />
                </div>
                <button type="submit" className="w-full rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                  {saving ? 'Creating company…' : 'Create company'}
                </button>
              </fieldset>
            </form>
          ) : (
            <div className="mt-6">
              <label htmlFor="company-search" className={labelClass}>Find your company</label>
              <input id="company-search" value={search} onChange={handleSearchChange} className={inputClass} placeholder="Type the beginning of a company name" />
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                {!search.trim() ? (
                  <p className="p-4 text-sm text-slate-500">Enter a company name to search.</p>
                ) : searchLoading ? (
                  <p role="status" className="p-4 text-sm text-slate-500">Searching…</p>
                ) : companies.length === 0 ? (
                  <p className="p-4 text-sm text-slate-500">No matching companies found.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {companies.map((company) => (
                      <div key={company._id} className="flex items-center justify-between gap-3 p-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-rose-50 text-xs font-bold text-rose-700">
                            {company.logo ? <img src={company.logo} alt="" className="h-full w-full object-cover" /> : company.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{company.name}</p>
                            <p className="truncate text-xs text-slate-500">{company.industry || company.website}</p>
                          </div>
                        </div>
                        <button type="button" disabled={saving} onClick={() => onJoinCompany(company._id)} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                          {saving ? 'Joining…' : 'Join'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default RecruiterProfileSetup
