export type AudioLevels = Readonly<{
  bass: number
  mid: number
  high: number
  energy: number
}>

export type PlayerState = Readonly<{
  status: 'empty' | 'loading' | 'ready' | 'playing' | 'paused' | 'ended'
  name: string
  duration: number
  time: number
  volume: number
  muted: boolean
  error: 'invalidFile' | 'playbackFailed' | null
}>
