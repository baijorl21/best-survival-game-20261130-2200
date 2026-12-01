// Small synthesized sound effects; no audio files and no network.
export function createAudio() {
  let ctx = null;
  let master = null;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }
  function tone(freq, seconds, type = "sine", slide = 0) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + seconds);
    gain.gain.setValueAtTime(0.9, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + seconds);
    osc.connect(gain).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }
  function noise(seconds, lowpass) {
    if (!ensure()) return;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.7, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }
  return {
    unlock() { if (ensure() && ctx.state === "suspended") ctx.resume(); },
    chop() { noise(0.09, 900); tone(120, 0.08, "triangle", -50); },
    pickup() { tone(660, 0.09, "sine", 180); },
    build() { tone(220, 0.12, "square", 60); noise(0.06, 1400); },
    hurt() { tone(180, 0.16, "sawtooth", -90); },
    wolfHit() { tone(320, 0.1, "square", -160); },
    eat() { tone(440, 0.1, "sine", 120); },
    dawn() { tone(523, 0.18, "sine"); setTimeout(() => tone(784, 0.22, "sine"), 120); },
    night() { tone(196, 0.4, "sine", -40); },
  };
}
