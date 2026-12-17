import { useEffect, useRef, useState } from 'react'

// A slowly shifting open fifth over a bed of filtered wind. No remote audio.
function ambience() {
  const ctx = new AudioContext()
  const out = ctx.createGain()
  out.gain.value = 0
  out.connect(ctx.destination)
  function pulse(param: AudioParam, rate: number, depth: number) {
    const lfo = ctx.createOscillator(),
      gain = ctx.createGain()
    lfo.frequency.value = rate
    gain.gain.value = depth
    lfo.connect(gain).connect(param)
    lfo.start()
  }
  ;[110, 164.81, 220.4, 277.18, 329.63, 493.88].forEach((hz, i) => {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain()
    oscillator.frequency.value = hz
    gain.gain.value = 0.023 / (1 + i * 0.42)
    pulse(gain.gain, 0.023 + i * 0.008, gain.gain.value * 0.96)
    oscillator.connect(gain).connect(out)
    oscillator.start()
  })
  const wind = ctx.createBufferSource(),
    air = ctx.createBiquadFilter()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() - 0.5) * 0.36
  wind.buffer = buffer
  wind.loop = true
  air.frequency.value = 480
  pulse(air.frequency, 0.064, 180)
  wind.connect(air).connect(out)
  wind.start()
  return { ctx, out }
}

export default function Ambience({
  labels,
}: {
  labels: { audio: string; soundOn: string; soundOff: string }
}) {
  const [on, toggle] = useState(false)
  const audio = useRef<ReturnType<typeof ambience> | null>(null)
  useEffect(
    () => () => {
      audio.current?.ctx.close()
    },
    [],
  )
  function change() {
    const { ctx, out } = (audio.current ??= ambience())
    void ctx.resume()
    out.gain.setTargetAtTime(on ? 0 : 0.79, ctx.currentTime, 0.25)
    toggle(!on)
  }
  return (
    <button
      className="sound flex items-center gap-3"
      aria-label={labels.audio}
      aria-pressed={on}
      onClick={change}
    >
      <span className="wave" aria-hidden>
        {[6, 12, 17, 9, 14, 6].map((height, i) => (
          <i key={i} style={{ height, animationDelay: -i * 0.32 + 's' }} />
        ))}
      </span>
      <span>{on ? labels.soundOn : labels.soundOff}</span>
    </button>
  )
}
