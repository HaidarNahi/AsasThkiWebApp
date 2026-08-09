/**
 * Sound design, synthesised at runtime.
 *
 * The reference experience pairs the scroll with a low synth pad and glassy
 * chimes that land on section waypoints. Rather than shipping audio files we
 * generate both with the WebAudio API: a two-oscillator detuned drone through
 * a slow filter sweep, and FM bell tones for the waypoints. Nothing is
 * fetched, nothing is decoded, and the whole layer costs a few kilobytes.
 *
 * Audio never starts on its own — it is armed by the Enter button, which is a
 * real user gesture and satisfies browser autoplay policies.
 */

const SCALE = [0, 3, 5, 7, 10, 12, 15] // minor pentatonic + octave, in semitones
const ROOT = 146.83 // D3

export class SoundEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private padGain: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private voices: OscillatorNode[] = []
  private started = false
  private _enabled = false

  get enabled() {
    return this._enabled
  }

  /** Must be called from inside a user-gesture handler. */
  async arm() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume()
      return
    }

    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return

    const ctx = new Ctor()
    this.ctx = ctx

    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    this.master = master

    // Gentle ceiling so the pad can never clip against the chimes.
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.ratio.value = 12
    limiter.attack.value = 0.004
    limiter.release.value = 0.25
    limiter.connect(master)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 380
    filter.Q.value = 1.4
    filter.connect(limiter)
    this.filter = filter

    const padGain = ctx.createGain()
    padGain.gain.value = 0.34
    padGain.connect(filter)
    this.padGain = padGain

    if (ctx.state === 'suspended') await ctx.resume()
  }

  private startPad() {
    const ctx = this.ctx
    const padGain = this.padGain
    if (!ctx || !padGain || this.started) return
    this.started = true

    // Root, fifth and octave, each slightly detuned so the pad breathes.
    const intervals = [0, 7, 12, 19]
    const detunes = [-7, 4, -3, 6]

    intervals.forEach((semi, i) => {
      const osc = ctx.createOscillator()
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle'
      osc.frequency.value = ROOT * Math.pow(2, semi / 12)
      osc.detune.value = detunes[i]

      const g = ctx.createGain()
      g.gain.value = (i === 0 ? 0.5 : 0.2) / intervals.length

      // Independent slow LFO per voice keeps the drone from sounding static.
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.05 + i * 0.017
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = g.gain.value * 0.45
      lfo.connect(lfoGain).connect(g.gain)
      lfo.start()

      osc.connect(g).connect(padGain)
      osc.start()
      this.voices.push(osc, lfo)
    })
  }

  setEnabled(on: boolean) {
    this._enabled = on
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    if (on) this.startPad()
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.linearRampToValueAtTime(on ? 0.5 : 0, ctx.currentTime + (on ? 2.4 : 0.5))
  }

  /**
   * Opens the pad filter as the user descends, so the soundscape brightens
   * with the scene. `p` is document scroll progress, 0..1.
   */
  setProgress(p: number) {
    const ctx = this.ctx
    if (!ctx || !this.filter) return
    const target = 340 + p * 1500
    this.filter.frequency.setTargetAtTime(target, ctx.currentTime, 0.6)
  }

  /** Glassy FM bell — fired on section waypoints. */
  chime(step = 0, velocity = 1) {
    const ctx = this.ctx
    if (!ctx || !this._enabled || !this.master) return

    const now = ctx.currentTime
    const semi = SCALE[Math.abs(step) % SCALE.length]
    const freq = ROOT * 4 * Math.pow(2, semi / 12)

    const carrier = ctx.createOscillator()
    carrier.type = 'sine'
    carrier.frequency.value = freq

    // Inharmonic modulator ratio is what makes it read as glass, not bell.
    const mod = ctx.createOscillator()
    mod.type = 'sine'
    mod.frequency.value = freq * 2.41
    const modDepth = ctx.createGain()
    modDepth.gain.setValueAtTime(freq * 1.6, now)
    modDepth.gain.exponentialRampToValueAtTime(1, now + 0.7)
    mod.connect(modDepth).connect(carrier.frequency)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0, now)
    env.gain.linearRampToValueAtTime(0.16 * velocity, now + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.6)

    const air = ctx.createBiquadFilter()
    air.type = 'highpass'
    air.frequency.value = 500

    carrier.connect(env).connect(air).connect(this.master)
    carrier.start(now)
    mod.start(now)
    carrier.stop(now + 2.8)
    mod.stop(now + 2.8)
  }

  /** Short filtered-noise tick for hover/UI feedback. */
  tick() {
    const ctx = this.ctx
    if (!ctx || !this._enabled || !this.master) return
    const now = ctx.currentTime

    const len = Math.floor(ctx.sampleRate * 0.05)
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2600
    bp.Q.value = 2

    const g = ctx.createGain()
    g.gain.value = 0.05

    src.connect(bp).connect(g).connect(this.master)
    src.start(now)
  }

  dispose() {
    for (const v of this.voices) {
      try {
        v.stop()
      } catch {
        /* already stopped */
      }
    }
    this.voices = []
    void this.ctx?.close()
    this.ctx = null
    this.started = false
  }
}

export const sound = new SoundEngine()
