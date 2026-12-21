import { useRef, useState } from 'react'
import api, { asyncHandler } from '../api/axios.js'

export default function UpdateAccount({ user, onUpdated }) {
  const [name, setName] = useState(user.name || '')
  const [email, setEmail] = useState(user.email || '')
  const [avatar, setAvatar] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const avatarInput = useRef(null)

  const handleUpdate = async (event) => {
    event.preventDefault()
    if (saving) return
    setMessage('')
    setError('')

    const formData = new FormData()
    const newName = name.trim()
    const newEmail = email.trim().toLowerCase()
    if (!newName || !newEmail) {
      setError('Name and email are required.')
      return
    }
    if (newName !== user.name) formData.append('name', newName)
    if (newEmail !== user.email) formData.append('email', newEmail)
    if (avatar) formData.append('avatar', avatar)

    if (!Array.from(formData.keys()).length) {
      setMessage('No changes to save.')
      return
    }

    setSaving(true)
    try {
      const response = await asyncHandler(() => api.patch('/user/update-account', formData))
      const updatedUser = response.data.data
      onUpdated(updatedUser)
      setName(updatedUser.name || '')
      setEmail(updatedUser.email || '')
      setAvatar(null)
      if (avatarInput.current) avatarInput.current.value = ''
      setMessage('Account updated successfully.')
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not update your account.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section id="update-account" className="rounded-2xl border border-[#f7d6d6] bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-extrabold text-slate-900">Update Account</h2>
      <p className="mt-1 text-sm text-slate-500">Update your account name, email or profile photo.</p>
      <form onSubmit={handleUpdate} className="mt-5">
        <fieldset disabled={saving} className="space-y-4">
          <legend className="sr-only">Account details</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Name
              <input
                type="text"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 font-normal outline-none focus:border-rose-500"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 font-normal outline-none focus:border-rose-500"
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">New email addresses must end in @gmail.com.</span>
            </label>
          </div>
          <label className="block text-sm font-semibold text-slate-700">
            Profile photo <span className="font-normal text-slate-500">(optional)</span>
            <input
              ref={avatarInput}
              type="file"
              accept="image/*"
              onChange={(event) => setAvatar(event.target.files?.[0] || null)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 text-sm font-normal text-slate-600 file:mr-3 file:border-0 file:bg-rose-50 file:px-4 file:py-2.5 file:font-semibold file:text-rose-700"
            />
          </label>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
          <button type="submit" className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">
            {saving ? 'Saving…' : 'Save Account'}
          </button>
        </fieldset>
      </form>
    </section>
  )
}
