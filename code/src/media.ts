import { asset } from './content'

export class Media {
  readonly audio = new Audio(asset('media/Ven-a-nuestras-almas.mp3'))
  video?: HTMLVideoElement
  private suspended = false
  private wantsAudio = false
  private needsRetry = false
  private priming = false
  private version = 0
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')

  constructor(private status: (message: string, retry: boolean) => void, ended: () => void) {
    this.audio.preload = 'none'
    this.audio.addEventListener('ended', () => {
      if (!this.wantsAudio) return
      this.wantsAudio = false
      ended()
    })
    this.audio.addEventListener('error', () => {
      if (this.wantsAudio) {
        this.needsRetry = true
        this.status('No se pudo cargar la pista.', true)
      }
    })
    const refresh = () => this.playVideo()
    if (this.motion.addEventListener) this.motion.addEventListener('change', refresh)
    else this.motion.addListener(refresh)
  }

  volume(value: number) { this.audio.volume = value / 100 }

  prepare() {
    if (this.wantsAudio || this.suspended) return
    const version = ++this.version
    this.priming = true
    this.audio.muted = true
    const ready = () => {
      if (version === this.version) this.clearPrime()
    }
    const pending = this.audio.play()
    if (pending) pending.then(ready, ready)
    else ready()
  }

  enter(video: HTMLVideoElement | undefined) {
    this.stop()
    this.video = video
    this.playVideo()
  }

  startTrack() {
    this.clearPrime()
    this.wantsAudio = true
    this.playTrack()
  }

  suspend(value: boolean) {
    if (this.suspended === value) return
    this.suspended = value
    if (value) {
      this.video?.pause()
      this.audio.pause()
      this.clearPrime()
      this.version++
    } else {
      this.playVideo()
      if (!this.needsRetry) this.playTrack()
    }
  }

  stop() {
    this.version++
    this.audio.pause()
    this.clearPrime()
    if (this.audio.readyState) this.audio.currentTime = 0
    if (this.video) {
      this.video.pause()
      this.video.removeAttribute('src')
      this.video.load()
    }
    this.video = undefined
    this.wantsAudio = this.needsRetry = false
    this.status('', false)
  }

  retry() {
    if (!this.needsRetry) return
    if (this.audio.error) this.audio.load()
    this.wantsAudio = true
    this.playTrack()
  }

  private clearPrime() {
    if (!this.priming) return
    this.priming = false
    this.audio.pause()
    if (this.audio.readyState) this.audio.currentTime = 0
    this.audio.muted = false
  }

  private playVideo() {
    if (!this.video || this.suspended) return
    if (this.motion.matches) {
      this.video.pause()
      this.video.classList.remove('playing')
    } else {
      this.video.play()?.catch(() => { /* The picture already provides the fallback. */ })
    }
  }

  private playTrack() {
    if (this.suspended || !this.wantsAudio) return
    const version = ++this.version
    this.needsRetry = false
    this.status('', false)
    this.audio.play()?.catch(error => {
      if (version !== this.version) return
      this.needsRetry = true
      this.status(error.name === 'NotAllowedError' ? 'Pulsa para reproducir la música.' : 'No se pudo reproducir la pista.', true)
    })
  }
}
