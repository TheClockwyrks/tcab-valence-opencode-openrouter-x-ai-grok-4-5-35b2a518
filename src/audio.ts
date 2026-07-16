import { getAudioBuffer } from "./assets";

export class AudioBus {
  ctx: AudioContext | null = null;
  muted = false;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private unlocked = false;

  async ensure(): Promise<AudioContext> {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.35;
      this.sfxGain.gain.value = 0.6;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.unlocked = true;
    return this.ctx;
  }

  setMute(m: boolean) {
    this.muted = m;
    if (this.musicGain) this.musicGain.gain.value = m ? 0 : 0.35;
    if (this.sfxGain) this.sfxGain.gain.value = m ? 0 : 0.6;
  }

  toggleMute() {
    this.setMute(!this.muted);
  }

  play(name: string, vol = 1) {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const buf = getAudioBuffer(name);
    if (!buf || !this.sfxGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  async startMusic() {
    await this.ensure();
    if (!this.ctx || !this.musicGain) return;
    if (this.musicSource) {
      try {
        this.musicSource.stop();
      } catch {
        /* */
      }
    }
    const buf = getAudioBuffer("music");
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(this.musicGain);
    src.start();
    this.musicSource = src;
  }
}

export const audio = new AudioBus();
