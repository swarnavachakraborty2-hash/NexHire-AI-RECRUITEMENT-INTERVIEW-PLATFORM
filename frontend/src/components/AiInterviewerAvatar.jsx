import { useEffect, useRef, useState } from 'react'
import { TalkingHead } from '@met4citizen/talkinghead'
import { HeadTTS } from '@met4citizen/headtts'
import { userData } from 'three/src/nodes/accessors/UserDataNode.js'


function AiInterviewerAvatar({ isSpeaking, questionId, questionText }) {
  const containerRef = useRef(null)
  const headRef = useRef(null)
  const headTtsRef = useRef(null)
  const [loadError, setLoadError] = useState(false)
  const [avatarReady, setAvatarReady] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadAvatar() {
      try {
        //avatar model initialisation
        const container = containerRef.current
        if (!container) throw new Error('Avatar container is unavailable')

        const head = new TalkingHead(container, {
          lipsyncModules: [],
          lipsyncLang: 'en',
          modelMovementFactor: 1,
          cameraView: 'upper',
        })
        headRef.current = head

        await head.showAvatar({
          url: '/avatars/julia.glb',
          body: 'F',
          avatarMood: 'neutral',
          lipsyncLang: 'en',
          avatarIdleEyeContact: 0.2,
          avatarSpeakingEyeContact: 0.5,
          avatarSpeakingHeadMove: 0.5,
          baseline: {
            headRotateX: -0.05,
            eyeBlinkLeft: 0.15,
            eyeBlinkRight: 0.15,
          },
        })

        if (!isMounted) {
          head.stop()
          return
        }


        //tts head initialisation
        const headtts = new HeadTTS({
          endpoints: ['webgpu', 'wasm'],
          languages: ['en-us'],
          voices: ['af_bella'],
        })

        headtts.onmessage = (message) => {
          if (!isMounted) return

          if (message.type === 'audio') {
            head.speakAudio(message.data)
          } else if (message.type === 'error') {
            console.error('HeadTTS speech error:', message.data.error)
          }
        }
        headTtsRef.current = headtts

        await headtts.connect()
        await headtts.setup({
          voice: 'af_bella',
          language: 'en-us',
          speed: 1,
          audioEncoding: 'wav',
        })

        if (!isMounted) {
          headtts.clear()
          head.stop()
          return
        }

        setAvatarReady(true)
      } catch (error) {
        console.error('Failed to initialize avatar or speech:', error)
        if (isMounted) setLoadError(true)
      }
    }

    loadAvatar()

    return () => {
      isMounted = false
      headTtsRef.current?.clear()
      headRef.current?.stop()
      containerRef.current?.replaceChildren()
    }
  }, [])


  useEffect(() => {
    if (!avatarReady || !questionText) return

    headTtsRef.current
      ?.synthesize({ input: questionText })
      .catch((error) => console.error('Failed to synthesize question:', error))
  }, [avatarReady, questionId, questionText])


  return (
    <div
      className={`relative h-40 w-40 shrink-0 overflow-hidden rounded-full border-2 bg-slate-800 ${isSpeaking ? 'border-rose-500' : 'border-slate-700'
        }`}
      role="img"
      aria-label="Julia, AI interviewer"
    >
      <div ref={containerRef} className="h-full w-full" aria-hidden="true" />
      {loadError && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center bg-slate-900 p-3 text-center text-xs text-rose-200"
        >
          Could not load Julia’s avatar.
        </div>
      )}
    </div>
  )
}

export default AiInterviewerAvatar
