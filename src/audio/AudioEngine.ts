import { BassOnsets } from './BassOnsets.ts'
import { AudioAnalyzer } from './AudioAnalyzer.ts'
import type { AudioLevels, PlayerState } from './audioTypes.ts'

const silence: AudioLevels = { bass: 0, mid: 0, high: 0, energy: 0 }
const emptyTrack = { status: 'empty', name: '', duration: 0, time: 0 } as const
const invalidFile = 'Não foi possível abrir a faixa. Escolha um áudio válido e compatível com o navegador.'

function createGraph(media: HTMLAudioElement) {
  const context = new AudioContext()
  try {
    const fft = context.createAnalyser()
    fft.fftSize = 4096
    fft.smoothingTimeConstant = 0 // Time-based attack/release is applied after band aggregation.
    // Long enough to recover intervening PCM at low frame rates. No
    // second FFT is requested: this node only provides a time-domain ring.
    const history = context.createAnalyser()
    history.fftSize = Math.min(32768, 2 ** Math.ceil(Math.log2(context.sampleRate * .16)))
    const gain = context.createGain()
    const source = context.createMediaElementSource(media)
    source.connect(fft).connect(history).connect(gain).connect(context.destination)
    return {
      context, source, fft, gain, history,
      pcmTime: 0, pcm: new Float32Array(history.fftSize), onsets: new BassOnsets(context.sampleRate),
      spectrum: new Float32Array(fft.frequencyBinCount),
      analyzer: new AudioAnalyzer(context.sampleRate, fft.fftSize),
    }
  } catch (error) {
    void context.close()
    throw error
  }
}

export class AudioEngine {
  private media: HTMLAudioElement | undefined
  private graph: ReturnType<typeof createGraph> | undefined
  private url = ''
  private request = 0
  private frame = 0
  private lastUpdate = 0
  private listeners = new Set<() => void>()
  private state: PlayerState = { ...emptyTrack, volume: 0.8, muted: false, error: null }

  getSnapshot = () => this.state

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private publish(change: Partial<PlayerState>) {
    this.state = { ...this.state, ...change }
    for (const notify of this.listeners) notify()
  }

  // Pass just this function to consumers (e.g. useFrame), not the playback controls.
  readLevels = (): AudioLevels => this.graph?.analyzer.levels ?? silence

  takeImpact = () => {
    const graph = this.graph
    if (!graph || this.state.status !== 'playing' || this.media?.seeking) return
    // R3F may run before the engine's animation callback. Catch up now,
    // rather than delaying the wave by another (possibly slow) frame.
    this.sampleImpacts(graph)
    return graph.onsets.take(graph.pcmTime)
  }

  discardImpacts() {
    const graph = this.graph
    graph?.onsets.discard(graph.context.currentTime)
  }

  private sampleImpacts(graph: ReturnType<typeof createGraph>) {
    const time = graph.context.currentTime
    if (time === graph.pcmTime) return
    graph.history.getFloatTimeDomainData(graph.pcm)
    graph.onsets.update(graph.pcm, time)
    graph.pcmTime = time
  }

  private sample = (now: number) => {
    const graph = this.graph
    if (!graph || this.state.status !== 'playing') return
    if (!this.media?.seeking) this.sampleImpacts(graph)
    graph.fft.getFloatFrequencyData(graph.spectrum)
    graph.analyzer.update(graph.spectrum, Math.max(0, now - this.lastUpdate) / 1000)
    this.lastUpdate = now
    this.frame = requestAnimationFrame(this.sample)
  }

  private stopAnalysis() {
    cancelAnimationFrame(this.frame)
    this.resetAnalysis()
  }

  private resetAnalysis(warm = true) {
    const graph = this.graph
    if (!graph) return
    graph.analyzer.reset()
    graph.pcmTime = graph.context.currentTime
    graph.onsets.reset(graph.pcmTime, warm)
  }

  private createMedia() {
    const media = new Audio()
    media.preload = 'metadata'
    media.onloadedmetadata = media.ondurationchange = () => {
      if (!this.url || media.readyState < 1) return
      if (this.state.duration && media.duration === this.state.duration) return
      const duration = media.duration
      if (!Number.isFinite(duration) || duration <= 0) {
        this.failTrack()
        return
      }
      this.publish({
        duration,
        status: this.state.duration ? this.state.status : 'ready',
      })
    }
    media.ontimeupdate = () => {
      if (this.url && media.currentTime !== this.state.time) this.publish({ time: media.currentTime })
    }
    media.onplaying = () => {
      if (media.paused || !this.url) return
      this.resetAnalysis(media.currentTime > .05)
      this.publish({ status: 'playing' })
      cancelAnimationFrame(this.frame)
      this.lastUpdate = performance.now()
      this.frame = requestAnimationFrame(this.sample)
    }
    media.onseeked = () => this.resetAnalysis()
    media.onwaiting = () => {
      if (!media.paused) {
        this.stopAnalysis()
        this.publish({ status: 'loading' })
      }
    }
    media.onpause = () => {
      if (media.paused && !media.ended && this.state.duration &&
        (this.state.status === 'playing' || this.state.status === 'loading')) this.pause()
    }
    media.onended = () => {
      if (!media.ended) return
      this.pause()
      this.publish({ status: 'ended', time: this.state.duration })
    }
    media.onerror = () => {
      if (this.url && media.error) this.failTrack()
    }
    return media
  }

  load(file: File) {
    const audioType = file.type.startsWith('audio/') || file.type === 'application/ogg'
    const audioName = /\.(mp3|wav|ogg|oga|opus|flac|m4a|aac|weba|aiff?)$/i.test(file.name)
    const unknownType = !file.type || file.type === 'application/octet-stream'
    if (!file.size || (!audioType && !audioName && !unknownType)) {
      this.publish({ error: invalidFile })
      return
    }

    this.releaseTrack()
    this.media ??= this.createMedia()
    this.publish({ ...emptyTrack, status: 'loading', name: file.name, error: null })
    this.url = URL.createObjectURL(file)
    this.media.src = this.url
  }

  private failTrack() {
    this.releaseTrack()
    this.publish({ ...emptyTrack, error: invalidFile })
  }

  clearError() {
    this.publish({ error: null })
  }

  async play() {
    const media = this.media
    if (!media || !this.url || !this.state.duration || !media.paused) return
    const request = ++this.request
    try {
      // Both calls must start in the original click, before any await.
      if (!this.graph) {
        const graph = createGraph(media)
        this.graph = graph
        graph.context.onstatechange = () => {
          if (graph.context.state !== 'running' && this.state.status === 'playing') this.pause()
        }
      }
      this.applyVolume(true)
      this.publish({ status: 'loading', error: null })
      await Promise.all([this.graph.context.resume(), media.play()])
    } catch {
      if (request !== this.request) return
      this.pause()
      this.publish({ error: 'Não foi possível reproduzir. Tente novamente ou escolha outra faixa.' })
    }
  }

  pause() {
    if (!this.media || !this.state.duration) return
    this.request++
    this.media.pause()
    this.stopAnalysis()
    if (this.graph) void this.graph.context.suspend()
    this.publish({ status: 'paused', time: this.media.currentTime })
  }

  seek(seconds: number) {
    if (!this.media || !this.state.duration || !Number.isFinite(seconds)) return
    const time = Math.max(0, Math.min(seconds, this.state.duration))
    this.media.currentTime = time
    this.resetAnalysis()
    this.publish({ time, status: this.state.status === 'ended' ? 'paused' : this.state.status })
  }

  private applyVolume(immediate = false) {
    if (!this.graph) return
    const { gain, context } = this.graph
    const target = this.state.muted ? 0 : this.state.volume
    gain.gain.cancelScheduledValues(context.currentTime)
    if (immediate) gain.gain.setValueAtTime(target, context.currentTime)
    else gain.gain.setTargetAtTime(target, context.currentTime, 0.01)
  }

  setVolume(volume: number) {
    if (!Number.isFinite(volume)) return
    this.publish({ volume: Math.max(0, Math.min(1, volume)), muted: false })
    this.applyVolume()
  }

  toggleMute() {
    if (this.state.volume === 0) return this.setVolume(0.8)
    this.publish({ muted: !this.state.muted })
    this.applyVolume()
  }

  private releaseTrack(closing = false) {
    this.request++
    this.stopAnalysis()
    if (this.media) {
      this.media.pause()
      this.media.removeAttribute('src')
      this.media.load()
    }
    if (this.url) URL.revokeObjectURL(this.url)
    this.url = ''
    if (!closing && this.graph) void this.graph.context.suspend()
  }

  dispose() {
    this.releaseTrack(true)
    if (this.graph) {
      const { context, source, fft, gain } = this.graph
      context.onstatechange = null
      source.disconnect()
      fft.disconnect()
      this.graph.history.disconnect()
      gain.disconnect()
      void context.close()
      this.graph = undefined
    }
    if (this.media) {
      this.media.onloadedmetadata = this.media.ondurationchange = this.media.ontimeupdate = null
      this.media.onplaying = this.media.onseeked = this.media.onwaiting = this.media.onpause = null
      this.media.onended = this.media.onerror = null
    }
    this.media = undefined
    this.state = { ...this.state, ...emptyTrack, error: null }
    this.listeners.clear()
  }
}
