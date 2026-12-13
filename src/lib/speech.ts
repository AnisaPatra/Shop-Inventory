
type RecognitionAlternative = { transcript: string }
type RecognitionResult = ArrayLike<RecognitionAlternative>

type RecognitionEvent = {
  results: ArrayLike<RecognitionResult>
}

type RecognitionErrorEvent = {
  error?: string
}

type RecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

type RecognitionConstructor = new () => RecognitionLike

export type SpeechError =
  | 'unsupported'
  | 'permission-denied'
  | 'no-speech'
  | 'network'
  | 'busy'
  | 'unknown'

export function startRecognition(
  language: 'en-IN' | 'hi-IN',
  onText: (text: string) => void,
  onError: (error: SpeechError) => void
): (() => void) | null {
  if (typeof window === 'undefined') return null

  const w = window as typeof window & {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }

  const Constructor =
    w.SpeechRecognition ?? w.webkitSpeechRecognition

  if (!Constructor) {
    onError('unsupported')
    return null
  }

  let recognition: RecognitionLike

  try {
    recognition = new Constructor()
  } catch {
    onError('unknown')
    return null
  }

  let finished = false

  const finishWithError = (error: SpeechError) => {
    if (finished) return
    finished = true
    onError(error)
  }

  recognition.lang = language
  recognition.continuous = false
  recognition.interimResults = false
  recognition.maxAlternatives = 3

  recognition.onresult = event => {
    const transcript = event.results[0]?.[0]?.transcript?.trim()

    if (transcript && !finished) {
      finished = true
      onText(transcript)
    }
  }

  recognition.onerror = event => {
    const error: SpeechError =
      event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'permission-denied'
        : event.error === 'no-speech'
          ? 'no-speech'
          : event.error === 'network'
            ? 'network'
            : event.error === 'audio-capture'
              ? 'busy'
              : 'unknown'

    finishWithError(error)
  }

  recognition.onend = () => {
    if (!finished) {
      finishWithError('no-speech')
    }
  }

  try {
    recognition.start()
  } catch {
    finishWithError('busy')
    return null
  }

  return () => {
    if (finished) return
    finished = true

    try {
      recognition.stop()
    } catch {
      // Recognition may already have stopped.
    }
  }
}

export function speak(
  text: string,
  language: 'en-IN' | 'hi-IN' = 'en-IN'
): void {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) return

  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = language
  utterance.rate = 0.9
  utterance.pitch = 1

  const voices = window.speechSynthesis.getVoices()

  const preferredVoice = voices.find(voice =>
    voice.lang.toLowerCase() === language.toLowerCase()
  )

  if (preferredVoice) {
    utterance.voice = preferredVoice
  }

  window.speechSynthesis.speak(utterance)
}
