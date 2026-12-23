import { Link } from 'react-router-dom'

const sections = [
  {
    title: 'Information NexHire handles',
    paragraphs: [
      'Account information such as your name, Gmail address, password credential, account role, and profile image.',
      'Candidate profile information you choose to provide, including education, experience, skills, preferred role, and résumé. Recruiters may provide company details, job posts, and candidate application or interview information.',
      'When a recorded job interview is conducted, camera video, microphone audio, interview answers, and related interview results may be stored and shown to the recruiting team for assessment. The session page explains the recording requirement before the interview begins.',
      'Basic technical information needed to operate the service, such as authentication tokens and session records.',
    ],
  },
  {
    title: 'How information is used',
    paragraphs: [
      'NexHire uses this information to create and manage accounts, verify email addresses, provide job applications and interviews, generate interview questions and evaluations, and let candidates and recruiters use the relevant reports.',
      'Interview text may be sent to Google Gemini to generate questions or evaluate responses. Question text may be sent to ElevenLabs to create interviewer speech. NexHire uses Google OAuth2 to authenticate its own email-sending account for verification and service emails; NexHire does not connect to or read a candidate’s Gmail inbox.',
    ],
  },
  {
    title: 'Storage and service providers',
    paragraphs: [
      'Account and application records are stored in MongoDB Atlas. Résumés, profile images, company logos, and interview recordings are uploaded to Cloudinary. The frontend and backend are hosted by Vercel and Render. These providers process information to provide their hosting and storage services under their own terms and privacy practices.',
      'Access to interview recordings and reports is intended for the candidate and the recruiting team associated with that interview. Do not include information in an interview that you do not want that team to review.',
    ],
  },
  {
    title: 'Retention and account deletion',
    paragraphs: [
      'NexHire keeps account and interview information while it is needed to operate the service. Users can request account deletion through the account settings. The current deletion flow removes associated database records, but it does not yet delete uploaded Cloudinary files. Those files may remain stored until they are removed separately. This limitation is being addressed.',
      'Email verification codes are temporary and are automatically removed by the database after their configured expiration period.',
    ],
  },
  {
    title: 'Security and your choices',
    paragraphs: [
      'NexHire uses authenticated access and protected browser cookies for account sessions. No online service can guarantee complete security. Keep your password private and contact the project maintainer if you believe your account has been accessed without permission.',
      'You can choose whether to provide optional profile details. Camera and microphone access are requested for recorded job interviews; if you do not grant access, the interview may not be considered, as explained before starting it.',
    ],
  },
]

export default function Privacy() {
  return (
    <main className="min-h-screen bg-[#fdeaea] px-4 py-10 sm:px-6 lg:py-16">
      <article className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-[#f7d6d6] bg-white shadow-sm">
        <header className="border-b border-rose-100 bg-gradient-to-br from-white to-rose-50 px-6 py-8 sm:px-10 sm:py-10">
          <Link to="/" className="text-sm font-semibold text-rose-700 hover:text-rose-800">
            ← Back to NexHire
          </Link>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-rose-600">NexHire</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Privacy Policy</h1>
          <p className="mt-3 text-sm text-slate-600">Effective date: December 22, 2026</p>
          <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
            This policy explains what information the NexHire student project handles, why it is used, and where it is stored.
          </p>
        </header>

        <div className="space-y-9 px-6 py-8 sm:px-10 sm:py-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-bold text-slate-900">{section.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-7 text-slate-700 sm:text-base">
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
            </section>
          ))}

          <section className="rounded-2xl border border-rose-100 bg-rose-50/70 p-5">
            <h2 className="text-base font-bold text-slate-900">Questions or privacy requests?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Contact the NexHire project maintainer through the project’s{' '}
              <a
                href="https://github.com/swarnavachakraborty2-hash/NexHire-AI-RECRUITEMENT-INTERVIEW-PLATFORM"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-rose-700 underline underline-offset-2"
              >
                GitHub repository
              </a>.
            </p>
          </section>
        </div>
      </article>
    </main>
  )
}
