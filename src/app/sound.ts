/**
 * RingWise: the sounds, made with the Web Audio API instead of audio files.
 *
 * Each sound is a few oscillators with a short envelope: a soft tick to lift, a glassy note to
 * land (lower for larger disks, like real rings), a dull knock when a move is refused, and a
 * rising chord for a solve. Nothing plays until the first click or key, as browsers require.
 */

type Tone = {
  frequency: number;
  type: OscillatorType;
  delay?: number;
  length: number;
  gain: number;
};

/** The game's sounds, made with the Web Audio API. */
export class Sound {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;
  private volume = 0.6;

  /** Sets the volume from 0 to 1. */
  setVolume(volume: number): void {
    this.volume = volume;
    if (this.master) this.master.gain.value = volume * 0.5;
  }

  /** A short tick when a disk is lifted. */
  lift(): void {
    this.play([{ frequency: 660, type: "sine", length: 0.08, gain: 0.25 }]);
  }

  /** A glassy note when a disk lands: the larger the disk, the lower the note. */
  land(disk: number, disks: number): void {
    const step = disks <= 1 ? 0 : (disks - 1 - disk) / (disks - 1);
    const frequency = 330 * 2 ** (step * 1.25);
    this.play([
      { frequency, type: "triangle", length: 0.32, gain: 0.4 },
      { frequency: frequency * 2.76, type: "sine", length: 0.18, gain: 0.08 },
    ]);
  }

  /** A dull knock when a move is refused. */
  refuse(): void {
    this.play([
      { frequency: 150, type: "square", length: 0.12, gain: 0.12 },
      { frequency: 110, type: "sine", length: 0.16, gain: 0.3, delay: 0.02 },
    ]);
  }

  /** A soft chime with a hint. */
  hint(): void {
    this.play([
      { frequency: 880, type: "sine", length: 0.25, gain: 0.18 },
      { frequency: 1320, type: "sine", length: 0.3, gain: 0.1, delay: 0.07 },
    ]);
  }

  /** A rising chord for a solve, brighter for a perfect one. */
  solve(perfect: boolean): void {
    const notes = perfect
      ? [523.25, 659.25, 783.99, 1046.5]
      : [523.25, 659.25, 783.99];
    this.play(
      notes.map((frequency, index) => ({
        frequency,
        type: "triangle" as OscillatorType,
        delay: index * 0.09,
        length: 0.7,
        gain: 0.28,
      })),
    );
  }

  private play(tones: Tone[]): void {
    if (!this.enabled || this.volume === 0) return;
    const context = this.ready();
    if (!context || !this.master) return;
    const now = context.currentTime;
    for (const tone of tones) {
      const start = now + (tone.delay ?? 0);
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = tone.type;
      oscillator.frequency.value = tone.frequency;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(tone.gain, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + tone.length);
      oscillator.connect(envelope).connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + tone.length + 0.05);
    }
  }

  /** Creates the audio context on first use, which is always after a click or key. */
  private ready(): AudioContext | null {
    if (!this.context) {
      if (typeof AudioContext === "undefined") return null;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume * 0.5;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }
}
