import type { PresentationSettings } from "./domain";
import { getPresentationScene, type PresentationScene } from "./presentation-scenes";

type Voice = "bell" | "wood" | "click" | "sweep" | "buzz";
type Cue = [time: number, voice: Voice, pitch: number, duration: number, endPitch?: number];

// Original sound cues timed to the introductions. Each plays once per reveal.
const scores: Record<PresentationScene, Cue[]> = {
  logo: [[0.38, "sweep", 580, .22, 1600], [.68, "wood", 120, .25], [.9, "bell", 880, .5]],
  eyes: [[.15, "bell", 560, .32], [1.95, "click", 1300, .12], [3.58, "click", 1700, .12]],
  curtain: [[1, "sweep", 380, 1.65, 1600], [1.95, "bell", 392, .7], [2.28, "bell", 523, .75], [2.64, "bell", 659, .85]],
  chain: [[.12, "wood", 155, .25], [.6, "click", 1900, .16], [1.11, "bell", 440, .6], [2.48, "bell", 660, .35, 990], [3.34, "bell", 783, .45]],
  ordering: [[.2, "wood", 280, .16], [.55, "wood", 340, .16], [.9, "wood", 390, .16], [3, "sweep", 460, .7, 1700], [4.23, "wood", 480, .27]],
  audio: [[.17, "buzz", 290, .28, 520], [.47, "bell", 523, .3], [.8, "bell", 392, .32], [1.23, "bell", 587, .6]],
  pencil: [[.19, "sweep", 2100, .92, 940], [1.45, "wood", 295, .2]],
  suspense: [[.2, "wood", 75, .37], [.66, "wood", 88, .3], [1.1, "sweep", 400, .58, 2100], [1.68, "bell", 660, .7]],
  anagram: [[.18, "wood", 260, .15], [.41, "wood", 330, .17], [.63, "wood", 225, .18], [.94, "wood", 440, .21], [1.52, "bell", 784, .46]],
  film: [[.12, "click", 880, .14], [.25, "click", 990, .14], [.38, "click", 1100, .14], [.51, "click", 1200, .14], [.9, "bell", 349, .7], [1.17, "bell", 523, .75]],
  dictionary: [[.19, "sweep", 1250, .42, 600], [.84, "sweep", 1600, .55, 820], [1.42, "wood", 390, .19]],
  puzzle: [[.28, "wood", 290, .25], [.59, "wood", 365, .25], [.88, "wood", 495, .28], [1.27, "bell", 660, .48]],
  translation: [[.22, "buzz", 400, .35, 250], [.81, "buzz", 350, .42, 635], [1.27, "bell", 760, .55]],
  spotlight: [[.22, "sweep", 650, .9, 1850], [1.12, "click", 1240, .25], [2.15, "bell", 930, .52]],
  list: [[.55, "wood", 370, .21], [.9, "wood", 466, .21], [1.23, "bell", 620, .52]],
  remix: [[.12, "wood", 99, .28], [.28, "buzz", 350, .28, 175], [.63, "wood", 125, .22], [.89, "buzz", 330, .26, 550], [1.25, "click", 1700, .23], [1.47, "bell", 659, .5]],
  book: [[.13, "sweep", 1750, .27, 600], [.48, "sweep", 1570, .27, 530], [.85, "bell", 494, .45], [1.12, "bell", 587, .52]],
  karaoke: [[.47, "wood", 180, .2], [.72, "bell", 440, .47], [1.19, "bell", 554, .55], [1.75, "bell", 659, .55], [2.3, "bell", 880, .75]],
  matching: [[.3, "wood", 220, .21], [.7, "wood", 290, .2], [1.17, "click", 1780, .18], [1.25, "bell", 622, .5]],
  steps: [[.24, "wood", 140, .22], [.69, "wood", 175, .22], [1.14, "wood", 220, .23], [1.6, "bell", 660, .46]],
  map: [[.2, "bell", 570, .27], [.82, "bell", 688, .25], [1.4, "bell", 775, .25], [2.27, "wood", 245, .19], [2.39, "bell", 1046, .6]],
  updown: [[.36, "buzz", 240, .45, 520], [1.03, "buzz", 520, .44, 225], [1.62, "wood", 175, .21]],
  price: [[.62, "click", 1250, .15], [.83, "wood", 280, .18], [1.15, "bell", 1250, .51], [1.24, "bell", 1650, .55]],
};

const sampleRate = 16000;
const rendered = new Map<PresentationScene, string>();

function renderCue(scene: PresentationScene): string {
  const cached = rendered.get(scene);
  if (cached) return cached;

  const cues = scores[scene];
  const length = Math.ceil(Math.max(...cues.map(([time, , , duration]) => time + duration)) * sampleRate);
  const mix = new Float32Array(length);
  for (const [time, voice, pitch, duration, endPitch = pitch] of cues) {
    const offset = Math.round(time * sampleRate);
    let noise = 0;
    for (let i = 0; i < Math.min(length - offset, Math.floor(duration * sampleRate)); i++) {
      const seconds = i / sampleRate;
      const progress = seconds / duration;
      const phase = 2 * Math.PI * seconds * (pitch + (endPitch - pitch) * progress / 2);
      noise = .56 * noise + .44 * (Math.random() * 2 - 1);
      const sine = Math.sin(phase);
      const wave = {
        bell: .7 * sine + .21 * Math.sin(phase * 2.01) + .09 * Math.sin(phase * 3.48),
        wood: .7 * sine + .3 * Math.sin(phase * 1.87),
        click: .6 * noise + .4 * sine,
        sweep: noise * (.75 + sine * .25),
        buzz: .7 * sine + .2 * Math.sin(phase * 2) + .1 * Math.sin(phase * 3),
      }[voice];
      const attack = Math.min(1, seconds / (voice === "sweep" ? duration * .36 : .012));
      const decay = (1 - progress) ** (voice === "click" || voice === "wood" ? 4 : 1.7);
      mix[offset + i] += wave * attack * decay * .25;
    }
  }

  // Mono PCM WAV, played by the same browser audio controls as uploaded files.
  const bytes = new Uint8Array(44 + length * 2);
  const header = new DataView(bytes.buffer);
  bytes.set(new TextEncoder().encode("RIFF"), 0);
  bytes.set(new TextEncoder().encode("WAVEfmt "), 8);
  bytes.set(new TextEncoder().encode("data"), 36);
  header.setUint32(4, bytes.length - 8, true);
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  header.setUint32(40, length * 2, true);
  mix.forEach((value, index) => {
    header.setInt16(44 + index * 2, Math.round(Math.max(-1, Math.min(1, value)) * 32767), true);
  });
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  const source = `data:audio/wav;base64,${btoa(binary)}`;
  rendered.set(scene, source);
  return source;
}

export function presentationAudioSource(title: string, mode: PresentationSettings["soundMode"], soundUrl: string) {
  if (mode === "silent") return "";
  if (mode === "file") return soundUrl;
  const scene = getPresentationScene(title);
  return scene ? renderCue(scene) : "";
}
