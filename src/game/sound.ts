// 소리는 전부 여기서 Web Audio로 합성한다(D122). 파일이 없다. 곡을 바꾸려면 SONGS와 SFX만 고친다.
import { readCookie, writeCookie } from '../platform/cookie';

export type SongId = 'campus1' | 'campus2' | 'campus3' | 'campus4' | 'dodge' | 'timing' | 'order' | 'ending';
export type SfxId = 'click' | 'attack' | 'hit' | 'shard' | 'win' | 'lose';

interface Song {
  beat: number; // 8분음표 하나의 길이(초)
  lead: string; // 음 이름을 빈칸으로. '-'는 쉼
  bass: string; // lead 두 칸에 한 음
  wave: OscillatorType;
}

export const SONGS: Record<SongId, Song> = {
  // 학년마다 다른 곡(M6). 1학년은 밝게, 갈수록 차분하게
  campus1: {
    beat: 0.27, wave: 'triangle',
    lead: 'E5 - G5 - A5 G5 E5 - D5 - E5 G5 E5 - - - C5 - E5 - G5 E5 D5 - C5 - D5 E5 C5 - - -',
    bass: 'C3 G3 A2 E3 F2 C3 G2 D3 C3 G3 A2 E3 F2 G2 C3 -',
  },
  campus2: {
    beat: 0.25, wave: 'triangle',
    lead: 'D5 - F5 A5 G5 - F5 E5 D5 - E5 F5 E5 C5 - - D5 - F5 A5 C6 - A5 G5 F5 E5 C5 E5 D5 - - -',
    bass: 'D3 A2 G2 C3 D3 A2 C3 G2 D3 F3 A2 F3 G2 C3 D3 -',
  },
  campus3: {
    beat: 0.23, wave: 'sine',
    lead: 'F5 - A5 C6 B5 - G5 - E5 - G5 B5 A5 - - - D5 - F5 A5 G5 F5 E5 D5 C5 - E5 G5 F5 - - -',
    bass: 'F2 C3 G2 D3 E3 B2 A2 E3 D3 A2 G2 D3 C3 G2 F2 -',
  },
  campus4: {
    beat: 0.31, wave: 'triangle',
    lead: 'A4 - C5 E5 G5 - E5 - F5 - E5 C5 D5 - - - A4 - C5 E5 A5 - G5 E5 D5 - E5 B4 C5 - - -',
    bass: 'A2 E3 C3 G2 F2 C3 G2 D3 A2 E3 F2 C3 G2 B2 C3 -',
  },
  // 시험 방식마다 다른 곡
  dodge: {
    beat: 0.17, wave: 'square',
    lead: 'A4 A4 C5 A4 E5 - D5 C5 A4 A4 C5 D5 E5 - G5 E5 F5 - E5 D5 C5 - D5 C5 B4 - C5 D5 E5 - - -',
    bass: 'A2 A2 A2 A2 F2 F2 G2 G2 F2 F2 D2 D2 E2 E2 E2 G2',
  },
  timing: {
    beat: 0.19, wave: 'square',
    lead: 'E4 - E5 - E4 - D5 - E4 - C5 - D5 E5 - - A4 - A5 - A4 - G5 - F5 - E5 - D5 B4 - -',
    bass: 'E2 E2 E2 E2 C3 C3 D3 D3 A2 A2 A2 A2 F2 F2 E2 B2',
  },
  order: {
    beat: 0.24, wave: 'triangle',
    lead: 'A4 - - C5 E5 - D5 - B4 - - D5 F5 - E5 - C5 - - E5 G5 - F5 - E5 D5 C5 B4 A4 - - -',
    bass: 'A2 - E3 - G2 - D3 - C3 - G2 - E3 D3 A2 -',
  },
  ending: {
    beat: 0.38, wave: 'triangle',
    lead: 'C5 - E5 G5 C6 - B5 - A5 - G5 E5 G5 - - - F5 - A5 C6 B5 - G5 - E5 - D5 E5 C5 - - -',
    bass: 'C3 E3 A2 G2 F2 A2 C3 G2 F2 C3 G2 B2 A2 G2 C3 -',
  },
};

/** 음 이름과 시작(초), 길이, 파형 */
const SFX: Record<SfxId, { notes: [string, number, number][]; wave: OscillatorType }> = {
  click: { wave: 'triangle', notes: [['C6', 0, 0.05]] },
  attack: { wave: 'square', notes: [['E5', 0, 0.06], ['A5', 0.06, 0.1]] },
  hit: { wave: 'sawtooth', notes: [['E3', 0, 0.09], ['C3', 0.06, 0.12]] },
  shard: { wave: 'triangle', notes: [['G5', 0, 0.06], ['D6', 0.06, 0.12]] },
  win: { wave: 'triangle', notes: [['C5', 0, 0.12], ['E5', 0.12, 0.12], ['G5', 0.24, 0.12], ['C6', 0.36, 0.3]] },
  lose: { wave: 'triangle', notes: [['E4', 0, 0.2], ['C4', 0.2, 0.2], ['A3', 0.4, 0.4]] },
};

const STEPS: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

/** 'A4' = 440Hz. 쉼은 0 */
export const pitch = (name: string): number =>
  name === '-' ? 0 : 440 * 2 ** ((STEPS[name[0]] + 12 * (Number(name.slice(1)) - 4)) / 12);

/** 0 끔, 1 작게(처음 값), 2 보통, 3 크게 */
export const LEVELS = ['끔', '작게', '보통', '크게'] as const;
const GAIN = [0, 0.05, 0.1, 0.2];
const NAME = 'cbnu_snd';

export const parseLevel = (raw: string | null): number => (raw !== null && /^[0-3]$/.test(raw) ? Number(raw) : 1);

let level: number | undefined; // 쿠키가 꺼져 있어도 이번 접속에서는 유지한다
export const soundLevel = (): number => (level ??= parseLevel(readCookie(NAME)));
export const soundLabel = (): string => `소리: ${LEVELS[soundLevel()]}`;

interface Player { ctx: AudioContext; master: GainNode; music: GainNode }
let player: Player | undefined; // 첫 입력 전에는 만들지 않는다
let wanted: SongId = 'campus1';
let playing: { id: SongId; step: number; at: number } | undefined;

export function cycleSound(): void {
  level = (soundLevel() + 1) % LEVELS.length;
  writeCookie(NAME, String(level));
  if (player) player.master.gain.value = GAIN[level];
}

function tone(p: Player, out: AudioNode, freq: number, at: number, length: number, wave: OscillatorType, peak: number): void {
  if (!freq) return;
  const osc = p.ctx.createOscillator();
  const env = p.ctx.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  // 끝을 부드럽게 줄여 딱딱 끊기는 소리를 없앤다
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + 0.01);
  env.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** 네모·톱니파는 같은 크기라도 세게 들린다 */
const soft = (wave: OscillatorType): number => (wave === 'square' || wave === 'sawtooth' ? 0.35 : 1);

export function sfx(id: SfxId): void {
  if (!player || !soundLevel() || player.ctx.state !== 'running') return;
  const { notes, wave } = SFX[id];
  const now = player.ctx.currentTime;
  for (const [name, at, length] of notes) tone(player, player.master, pitch(name), now + at, length, wave, soft(wave));
}

/** 0.3초 앞까지의 음을 예약한다 */
function schedule(): void {
  if (!player || !soundLevel() || player.ctx.state !== 'running') return;
  const now = player.ctx.currentTime;
  if (playing?.id !== wanted || playing.at < now) {
    playing = { id: wanted, step: playing?.id === wanted ? playing.step : 0, at: now + 0.05 };
  }
  const song = SONGS[playing.id];
  const lead = song.lead.split(' ');
  const bass = song.bass.split(' ');
  while (playing.at < now + 0.3) {
    tone(player, player.music, pitch(lead[playing.step % lead.length]), playing.at, song.beat * 1.6, song.wave, soft(song.wave) * 0.7);
    if (playing.step % 2 === 0) {
      tone(player, player.music, pitch(bass[(playing.step / 2) % bass.length]), playing.at, song.beat * 1.9, 'triangle', 0.8);
    }
    playing.step += 1;
    playing.at += song.beat;
  }
}

export function music(id: SongId): void {
  if (id === wanted) return;
  wanted = id;
  // 앞 곡의 예약된 음은 음악 통로를 바꿔 끊는다
  if (!player) return;
  player.music.disconnect();
  player.music = player.ctx.createGain();
  player.music.connect(player.master);
}

/** 첫 클릭·키 입력에서 소리를 연다. 탭이 숨으면 멈추고 돌아오면 잇는다. */
export function initSound(): void {
  const unlock = () => {
    if (!player) {
      try {
        const ctx = new AudioContext();
        const master = ctx.createGain();
        master.gain.value = GAIN[soundLevel()];
        master.connect(ctx.destination);
        const bus = ctx.createGain();
        bus.connect(master);
        player = { ctx, master, music: bus };
        setInterval(schedule, 100);
      } catch {
        return; // 소리를 못 내는 브라우저
      }
    }
    if (!document.hidden) void player.ctx.resume();
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  document.addEventListener('visibilitychange', () => {
    void (document.hidden ? player?.ctx.suspend() : player?.ctx.resume());
  });
}
