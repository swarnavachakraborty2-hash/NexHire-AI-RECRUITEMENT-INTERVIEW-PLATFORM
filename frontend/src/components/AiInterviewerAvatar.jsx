import { useEffect, useRef, useState } from 'react'
import { TalkingHead } from '@met4citizen/talkinghead'
import { LipsyncEn } from '@met4citizen/talkinghead/modules/lipsync-en.mjs'
import api from "../api/axios.js"


function AiInterviewerAvatar({ isSpeaking, questionId, questionText, onInitialized, speechEnabled = true }) {
  const containerRef = useRef(null)
  const headRef = useRef(null)
  const [avatarError, setAvatarError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [speechReady, setSpeechReady] = useState(false)

  function getWordTimings(alignment) {
    const characters = alignment?.characters
    const starts = alignment?.character_start_times_seconds
    const ends = alignment?.character_end_times_seconds
    if (!Array.isArray(characters) || !Array.isArray(starts) || !Array.isArray(ends)) {
      throw new Error('ElevenLabs did not return usable character timing data')
    }

    const words = []
    let word = ''
    let wordStart = null
    let wordEnd = 0

    for (let i = 0; i < characters.length; i += 1) {
      const character = characters[i]
      const start = starts[i] * 1000
      const end = ends[i] * 1000

      if (/\s/.test(character)) {
        if (word) {
          words.push({ word, start: wordStart, duration: Math.max(0, wordEnd - wordStart) })
          word = ''
          wordStart = null
        }
        continue
      }

      if (!word) wordStart = start
      word += character
      wordEnd = end
    }

    if (word) words.push({ word, start: wordStart, duration: Math.max(0, wordEnd - wordStart) })

    return {
      words: words.map((item) => item.word),
      wtimes: words.map((item) => item.start),
      wdurations: words.map((item) => item.duration),
    }
  }

  useEffect(() => {
    let isMounted = true
    const container = containerRef.current

    async function loadAvatar() {
      try {
        //avatar model initialisation
        if (!container) throw new Error('Avatar container is unavailable')

        const head = new TalkingHead(container, {
          // TalkingHead's runtime import is rewritten into a missing Vite cache URL.
          // Load the English processor through a normal static import instead.
          lipsyncModules: [],
          lipsyncLang: 'en',
          modelMovementFactor: 0.4,
          cameraView: 'head',
          cameraDistance: -0.25,
          cameraX: -0.1,
          // Keep the generated speech at a neutral gain to avoid clipping.
          mixerGainSpeech: 1,
        })
        head.lipsync.en = new LipsyncEn()
        headRef.current = head

        try {
          await head.showAvatar({
            url: '/avatars/julia.glb',
            body: 'F',
            avatarMood: 'neutral',
            lipsyncLang: 'en',
            avatarIdleEyeContact: 0.5,
            avatarSpeakingEyeContact: 0.5,
            avatarSpeakingHeadMove: 0.3,
            baseline: {
              eyeBlinkLeft: 0.15,
              eyeBlinkRight: 0.15,
            },
          })
        } catch (error) {
          console.error('Failed to load Julia avatar:', error)
          if (isMounted) {
            setAvatarError(true)
            onInitialized?.()
          }
          return
        }

        if (!isMounted) {
          head.stop()
          return
        }
        setSpeechReady(true)
        onInitialized?.()
      } catch (error) {
        console.error('Failed to initialize interviewer speech:', error)
        if (isMounted) {
          setSpeechError(true)
          onInitialized?.()
        }
      }
    }

    loadAvatar()

    return () => {
      isMounted = false
      headRef.current?.stop()
      container?.replaceChildren()
    }
  }, [onInitialized])


  useEffect(() => {
    const head = headRef.current
    if (!speechEnabled || !speechReady || !questionText || !head) return

    const controller = new AbortController()
    head.stopSpeaking()
    setSpeechError(false)

    async function speakQuestion() {
      try {
        const response = await api.post(
          '/tts/synthesize',
          { text: questionText },
          { signal: controller.signal }
        )

        const { audioBase64, alignment } = response.data.data
        const binary = window.atob(audioBase64)
        const audioBytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
        const audio = await head.audioCtx.decodeAudioData(audioBytes.buffer)

        //avatar
        head.speakAudio({
          audio,
          ...getWordTimings(alignment),//for lipSync
        })
      } catch (error) {
        if (error.code === 'ERR_CANCELED') return
        console.error('Failed to synthesize interviewer question:', error)
        setSpeechError(true)
      }
    }

    speakQuestion()

    return () => {
      controller.abort()
      head.stopSpeaking()
    }
  }, [speechEnabled, speechReady, questionId, questionText])


  return (
    <div
      className={`relative z-10 h-40 w-40 shrink-0 scale-[1.4] origin-center overflow-hidden rounded-full border-2 bg-slate-800 ${isSpeaking ? 'border-rose-500' : 'border-slate-700'
        }`}
      role="img"
      aria-label="Julia, AI interviewer"
    >
      <div ref={containerRef} className="h-full w-full" aria-hidden="true" />
      {avatarError && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center bg-slate-900 p-3 text-center text-xs text-rose-200"
        >
          Could not load Julia’s avatar.
        </div>
      )}
      {speechError && !avatarError && (
        <div className="sr-only" role="status">
          Julia’s speech engine is unavailable.
        </div>
      )}
    </div>
  )
}

export default AiInterviewerAvatar
