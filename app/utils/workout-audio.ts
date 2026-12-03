type Note = Readonly<{ frequency: number, startMs: number, durationMs: number, gain: number }>
type Sound = Readonly<{ notes: readonly Note[], totalMs: number }>
type SoundName = 'tick' | 'exerciseEnd' | 'workoutDone'
type Player = Readonly<{ play: () => void, elements: HTMLAudioElement[] }>
export type WorkoutAudio = Readonly<{
  unlock: () => Promise<void>
  tick: () => void
  exerciseEnd: () => void
  workoutDone: () => void
  speak: (text: string) => void
  dispose: () => void
}>

const SAMPLE_RATE = 22050
const ATTACK_SECONDS = 0.008
const DECAY_RATE = 5
const POOL_SIZE = 2
const SILENCE: Sound = { notes: [], totalMs: 1000 }

const note = (frequency: number, startMs: number, durationMs: number, gain = 1): Note => ({ frequency, startMs, durationMs, gain })

const SOUNDS: Record<SoundName, Sound> = {
  tick: { notes: [note(1046, 0, 90, 0.5)], totalMs: 200 },
  exerciseEnd: { notes: [note(880, 0, 130), note(1174, 160, 130), note(1568, 320, 600)], totalMs: 1000 },
  workoutDone: { notes: [note(523, 0, 220), note(659, 170, 220), note(784, 340, 220), note(1046, 510, 900)], totalMs: 1500 }
}

const encodeWav = (samples: Float32Array): ArrayBuffer => {
  const bytes = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const writeText = (offset: number, text: string): void => {
    for (let index = 0; index < text.length; index += 1) bytes.setUint8(offset + index, text.charCodeAt(index))
  }
  writeText(0, 'RIFF')
  bytes.setUint32(4, 36 + samples.length * 2, true)
  writeText(8, 'WAVEfmt ')
  bytes.setUint32(16, 16, true)
  bytes.setUint16(20, 1, true)
  bytes.setUint16(22, 1, true)
  bytes.setUint32(24, SAMPLE_RATE, true)
  bytes.setUint32(28, SAMPLE_RATE * 2, true)
  bytes.setUint16(32, 2, true)
  bytes.setUint16(34, 16, true)
  writeText(36, 'data')
  bytes.setUint32(40, samples.length * 2, true)
  samples.forEach((sample, index) => bytes.setInt16(44 + index * 2, Math.max(-1, Math.min(1, sample)) * 32767, true))
  return bytes.buffer
}

const renderWavUrl = ({ notes, totalMs }: Sound): string => {
  const samples = new Float32Array(Math.ceil((totalMs / 1000) * SAMPLE_RATE))
  notes.forEach(({ frequency, startMs, durationMs, gain }) => {
    const from = Math.round((startMs / 1000) * SAMPLE_RATE)
    const to = Math.min(samples.length, Math.round(((startMs + durationMs) / 1000) * SAMPLE_RATE))
    for (let index = from; index < to; index += 1) {
      const seconds = (index - from) / SAMPLE_RATE
      const envelope = Math.min(1, seconds / ATTACK_SECONDS) * Math.exp(-DECAY_RATE * seconds)
      samples[index] = (samples[index] ?? 0) + Math.sin(2 * Math.PI * frequency * seconds) * envelope * gain
    }
  })
  return URL.createObjectURL(new Blob([encodeWav(samples)], { type: 'audio/wav' }))
}

const createPlayer = (url: string): Player => {
  const elements = Array.from({ length: POOL_SIZE }, () => new Audio(url))
  let next = 0
  const play = (): void => {
    const audio = elements[next]
    next = (next + 1) % elements.length
    if (!audio) return
    audio.currentTime = 0
    void audio.play().catch(() => undefined)
  }
  return { play, elements }
}

// Media elements bypass the iOS silent switch, unlike Web Audio.
export const createWorkoutAudio = (): WorkoutAudio => {
  const players: Record<SoundName, Player> = {
    tick: createPlayer(renderWavUrl(SOUNDS.tick)),
    exerciseEnd: createPlayer(renderWavUrl(SOUNDS.exerciseEnd)),
    workoutDone: createPlayer(renderWavUrl(SOUNDS.workoutDone))
  }
  // A looping silent track raises the audio session so speech is audible on silent too.
  const keepAlive = new Audio(renderWavUrl(SILENCE))
  keepAlive.loop = true
  // iOS drops utterances that are not referenced anywhere while speaking.
  const spoken: SpeechSynthesisUtterance[] = []

  const unlock = async (): Promise<void> => {
    void keepAlive.play().catch(() => undefined)
    const pool = Object.values(players).flatMap(player => player.elements)
    await Promise.all(pool.map(async (audio) => {
      audio.muted = true
      await audio.play().catch(() => undefined)
      audio.pause()
      audio.muted = false
    }))
  }

  const dispose = (): void => {
    keepAlive.pause()
  }

  const speak = (text: string): void => {
    if (!('speechSynthesis' in window)) return
    const voices = window.speechSynthesis.getVoices()
    const voice = voices.find(({ lang, default: isDefault }) => isDefault && lang.startsWith('en')) ?? voices.find(({ lang }) => lang.startsWith('en'))
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice ?? null
    utterance.lang = 'en-US'
    utterance.rate = 0.9
    spoken.push(utterance)
    if (spoken.length > 2) spoken.shift()
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }

  return { unlock, tick: players.tick.play, exerciseEnd: players.exerciseEnd.play, workoutDone: players.workoutDone.play, speak, dispose }
}
