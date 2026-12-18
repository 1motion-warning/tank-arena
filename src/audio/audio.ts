export type SfxName = 'fire' | 'hit' | 'boom' | 'pickup';

const LS_KEY = 'tank-arena.audio.v1';
const DEFAULT_VOLUME = 0.6;

interface AudioPrefs {
  muted: boolean;
  volume: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function loadPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<AudioPrefs>;
      return {
        muted: typeof p.muted === 'boolean' ? p.muted : false,
        volume: typeof p.volume === 'number' && Number.isFinite(p.volume)
          ? clamp(p.volume, 0, 1)
          : DEFAULT_VOLUME,
      };
    }
  } catch {
    // localStorage 不可用（隐私模式 / 非浏览器）时用默认值
  }
  return { muted: false, volume: DEFAULT_VOLUME };
}

let toastTimer: number | null = null;

/**
 * 程序化音效 + 程序化 BGM，零外部素材依赖。
 * 主增益链路：voice → sfxBus / bgmBus → master → compressor → destination。
 * 音量/静音用平滑过渡，末端压缩限幅，避免切换与叠加时的爆音。
 * 键位：M 静音开关，[ / ] 音量 -/+（步长 10%）；设置持久化到 localStorage。
 * 保持 unlock() / play() 接口不变，调用方无需改动。
 */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private prefs: AudioPrefs = loadPrefs();
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmNext = 0;
  private keysBound = false;
  private bgmOn = false;  // T-009b 修正：默认关，main.ts 在 phase 变 playing 时才开（避免菜单就响）

  constructor() {
    this.bindKeys();
  }

  /** 首次用户交互时调用：创建/恢复 AudioContext 并启动 BGM。可重复调用。 */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0; // 交给 applyVolume 平滑拉起，避免初始爆音
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 6;
      comp.ratio.value = 12;
      comp.attack.value = 0.003;
      comp.release.value = 0.25;
      master.connect(comp);
      comp.connect(ctx.destination);
      this.master = master;

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 1;
      sfxBus.connect(master);
      this.sfxBus = sfxBus;

      const bgmBus = ctx.createGain();
      bgmBus.gain.value = 0.45; // BGM 低于音效，不盖过提示音
      bgmBus.connect(master);
      this.bgmBus = bgmBus;

      this.applyVolume(true);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.bgmOn) this.startBgm();
  }

  /** 兼容原调用；未解锁时静默返回。 */
  play(name: SfxName): void {
    if (!this.ctx || !this.sfxBus || !this.master) return;
    if (name === 'fire') this.beep(300, 0.06, 'square', 0.05);
    else if (name === 'hit') this.beep(160, 0.05, 'square', 0.04);
    else if (name === 'pickup') {
      this.beep(600, 0.08, 'triangle', 0.06);
      this.beep(900, 0.1, 'triangle', 0.05, 0.07);
    } else if (name === 'boom') {
      this.noise(0.2, 0.12);
      this.beep(90, 0.18, 'sawtooth', 0.07);
    }
  }

  get muted(): boolean { return this.prefs.muted; }
  get volume(): number { return this.prefs.volume; }

  /** T-009b：按游戏阶段开关 BGM（仅 playing 播放）。未解锁时只记状态，unlock 后会按此启动。 */
  setBgm(on: boolean): void {
    if (this.bgmOn === on) return;
    this.bgmOn = on;
    if (!on) {
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    } else if (this.ctx) {
      this.startBgm();
    }
  }

  toggleMute(): void {
    this.prefs.muted = !this.prefs.muted;
    this.persist();
    this.applyVolume();
    this.toast(this.prefs.muted ? 'SOUND OFF (M)' : `SOUND ON ${Math.round(this.prefs.volume * 100)}%`);
  }

  setVolume(v: number): void {
    const next = clamp(Math.round(v * 10) / 10, 0, 1);
    if (next === this.prefs.volume) return;
    this.prefs.volume = next;
    if (this.prefs.muted && next > 0) this.prefs.muted = false;
    this.persist();
    this.applyVolume();
    this.toast(`VOLUME ${Math.round(next * 100)}%`);
  }

  private persist(): void {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(this.prefs));
    } catch {
      // 忽略写入失败
    }
  }

  private applyVolume(immediate = false): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const target = this.prefs.muted ? 0 : this.prefs.volume;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    if (immediate) master.gain.setValueAtTime(target, now);
    else master.gain.setTargetAtTime(target, now, 0.02);
  }

  private bindKeys(): void {
    if (this.keysBound || typeof window === 'undefined') return;
    this.keysBound = true;
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'm') this.toggleMute();
      else if (k === '[') this.setVolume(this.prefs.volume - 0.1);
      else if (k === ']') this.setVolume(this.prefs.volume + 0.1);
    });
  }

  private toast(text: string): void {
    if (typeof document === 'undefined') return;
    let el = document.getElementById('tank-audio-toast') as HTMLDivElement | null;
    if (!el) {
      el = document.createElement('div');
      el.id = 'tank-audio-toast';
      el.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;' +
        'font:600 12px ui-monospace,Menlo,Consolas,monospace;color:#111;' +
        'background:#fbfbf8;border:2px solid #111;padding:6px 10px;' +
        'pointer-events:none;opacity:0;transition:opacity .18s';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.opacity = '1';
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      if (el) el.style.opacity = '0';
    }, 1200);
  }

  private beep(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(g);
    g.connect(bus);
    src.start(t);
  }

  /** 前瞻式调度：提前 200ms 排好音符，避免 setInterval 抖动造成的节奏不稳。 */
  private startBgm(): void {
    if (this.bgmTimer !== null || !this.ctx) return;
    const melody = [440, 523.25, 659.25, 523.25, 440, 329.63, 392, 493.88]; // A 小调循环
    const step = 0.24;
    const tick = () => {
      const ctx = this.ctx;
      const bus = this.bgmBus;
      if (!ctx || !bus) return;
      const now = ctx.currentTime;
      // 标签页挂起后不要一次性补发大量音符
      if (this.bgmNext < now - 0.5) this.bgmNext = now + 0.05;
      while (this.bgmNext < now + 0.2) {
        const n = melody[this.bgmStep % melody.length];
        this.note(n, this.bgmNext, step * 0.85, 'triangle', 0.16, bus);
        if (this.bgmStep % 4 === 0) {
          this.note(n / 2, this.bgmNext, step * 1.8, 'sine', 0.14, bus);
        }
        this.bgmStep++;
        this.bgmNext += step;
      }
    };
    this.bgmNext = this.ctx.currentTime + 0.1;
    tick();
    this.bgmTimer = window.setInterval(tick, 60);
  }

  private note(
    freq: number, at: number, dur: number,
    type: OscillatorType, peak: number, bus: GainNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(bus);
    o.start(at);
    o.stop(at + dur + 0.02);
  }
}
