// Procedural Web Audio sound synthesizer — zero external assets required.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playHit(effectiveness = 1, isCrit = false): void {
    const pitchJitter = 0.94 + Math.random() * 0.12;
    if (effectiveness >= 2 || isCrit) {
      this.tone(360 * pitchJitter, 140, 0.14, 'sawtooth', 0.09);
      this.tone(620 * pitchJitter, 280, 0.09, 'square', 0.04, 0.03);
    } else if (effectiveness <= 0.5) {
      this.tone(180 * pitchJitter, 110, 0.11, 'triangle', 0.06);
    } else {
      this.tone(260 * pitchJitter, 130, 0.12, 'triangle', 0.07);
    }
  }

  public playFaint(): void {
    this.tone(340, 120, 0.25, 'sawtooth', 0.06);
    this.tone(220, 80, 0.3, 'triangle', 0.05, 0.08);
  }

  public playCoinPickup(): void {
    this.tone(987, 1318, 0.08, 'sine', 0.08);
    this.tone(1318, 1760, 0.14, 'sine', 0.07, 0.06);
  }

  public playPiedadeSave(): void {
    this.tone(523, 659, 0.11, 'sine', 0.08);
    this.tone(784, 987, 0.16, 'triangle', 0.06, 0.06);
  }

  public playBallThrow(): void {
    this.tone(380, 660, 0.12, 'sine', 0.06);
  }

  public playBallWobble(): void {
    this.tone(240, 290, 0.07, 'triangle', 0.05);
  }

  public playCatchSuccess(): void {
    this.tone(523, 523, 0.09, 'triangle', 0.08, 0);
    this.tone(659, 659, 0.09, 'triangle', 0.08, 0.09);
    this.tone(784, 784, 0.09, 'triangle', 0.08, 0.18);
    this.tone(1046, 1046, 0.28, 'sine', 0.1, 0.27);
  }

  public playCatchFail(): void {
    this.tone(320, 160, 0.18, 'sawtooth', 0.05);
  }

  public playLevelUp(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.02, 0.14, 'triangle', 0.08, idx * 0.075);
    });
  }

  public playUiClick(): void {
    this.tone(540, 680, 0.045, 'sine', 0.04);
  }

  public playSendOut(): void {
    this.tone(320, 740, 0.14, 'triangle', 0.07);
    this.tone(740, 1080, 0.11, 'sine', 0.06, 0.09);
  }

  public playAttack(category: 'physical' | 'special' | 'status'): void {
    if (category === 'physical') {
      this.tone(240, 420, 0.08, 'triangle', 0.06);
    } else if (category === 'special') {
      this.tone(420, 920, 0.14, 'sine', 0.065);
      this.tone(640, 1180, 0.1, 'triangle', 0.04, 0.05);
    } else {
      this.tone(340, 520, 0.12, 'sine', 0.05);
      this.tone(520, 400, 0.12, 'sine', 0.04, 0.08);
    }
  }

  public playStatus(condition: string): void {
    if (condition === 'paralysis') {
      this.tone(860, 420, 0.07, 'square', 0.045);
      this.tone(920, 380, 0.08, 'square', 0.04, 0.07);
    } else if (condition === 'burn') {
      this.tone(280, 140, 0.16, 'sawtooth', 0.055);
      this.tone(440, 200, 0.12, 'triangle', 0.04, 0.06);
    } else if (condition === 'poison') {
      this.tone(220, 170, 0.1, 'triangle', 0.05);
      this.tone(190, 130, 0.14, 'sine', 0.05, 0.09);
    } else if (condition === 'freeze') {
      this.tone(1040, 1520, 0.12, 'sine', 0.05);
      this.tone(1320, 880, 0.15, 'triangle', 0.04, 0.08);
    } else {
      this.tone(420, 310, 0.16, 'sine', 0.05);
      this.tone(310, 240, 0.18, 'sine', 0.04, 0.11);
    }
  }

  public playHeal(): void {
    this.tone(440, 660, 0.11, 'sine', 0.06);
    this.tone(660, 880, 0.14, 'sine', 0.06, 0.08);
  }

  public playPokeCenterHeal(): void {
    // Classic 5-note Pokémon Center recovery chime (B4 - B4 - B4 - G#4 - E5)
    const notes: Array<[number, number, number]> = [
      [494, 0, 0.12],
      [494, 0.14, 0.12],
      [494, 0.28, 0.12],
      [415, 0.42, 0.12],
      [659, 0.56, 0.28],
    ];
    for (const [freq, delay, dur] of notes) {
      this.tone(freq, freq * 1.005, dur, 'triangle', 0.085, delay);
    }
  }

  public playMiss(): void {
    this.tone(300, 160, 0.11, 'sine', 0.045);
  }
}

export const soundEngine = new SoundEngine();
