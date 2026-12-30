import {
  musicBus,
  playStep,
  raceSongs,
  sectionSteps,
  stepSeconds,
  themes,
} from "./music.js";

let context: AudioContext | undefined;
// Música y efectos se apagan por separado y se recuerdan en el dispositivo.
export type Channel = "music" | "sfx";
function saved(channel: Channel) {
  try {
    return localStorage.getItem("mb." + channel) !== "0";
  } catch {
    return true;
  }
}
const on = { music: saved("music"), sfx: saved("sfx") };
const listeners = new Set<() => void>();
export const channelOn = (channel: Channel) => on[channel];
export function onChannels(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
export function toggleChannel(channel: Channel) {
  on[channel] = !on[channel];
  try {
    localStorage.setItem("mb." + channel, on[channel] ? "1" : "0");
  } catch {}
  audio(channel === "sfx" && on.sfx);
  listeners.forEach((listener) => listener());
}
const enabled = () => on.music || on.sfx;
if (typeof document !== "undefined") {
  // iOS solo desbloquea el audio dentro de un gesto; también recupera
  // el contexto tras una llamada o al volver a la app.
  const unlock = () => {
    if (enabled() && !document.hidden && context?.state !== "running") audio();
  };
  for (const type of ["pointerup", "touchend", "keydown"])
    window.addEventListener(type, unlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void context?.suspend().catch(() => {});
    else if (enabled()) void context?.resume().catch(() => {});
  });
}
export function audio(preview = false) {
  if (!window.AudioContext) return;
  const session = (navigator as Navigator & { audioSession?: { type: string } })
    .audioSession;
  try {
    if (session) session.type = enabled() ? "playback" : "auto";
  } catch {
    /* API opcional */
  }
  if (!enabled()) {
    void context?.suspend().catch(() => {});
    return;
  }
  try {
    if (!context || context.state === "closed") context = new AudioContext();
    if (context.state !== "running") void context.resume().catch(() => {});
    // En Safari iniciar una fuente dentro del gesto, antes de esperar la sala.
    if (preview && on.sfx) chirp(context, 520, 940);
  } catch {
    /* Continuar sin audio si el dispositivo lo bloquea. */
  }
}
function chirp(ctx: AudioContext, start: number, end: number, peak = 0.24) {
  const t = ctx.currentTime,
    tone = ctx.createOscillator(),
    volume = ctx.createGain();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(start, t);
  tone.frequency.exponentialRampToValueAtTime(end, t + 0.16);
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(peak, t + 0.012);
  volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
  tone.connect(volume).connect(ctx.destination);
  tone.start(t);
  tone.stop(t + 0.28);
}
export function inviteSound() {
  if (!on.sfx || !context || context.state !== "running") return;
  chirp(context, 660, 990);
  window.setTimeout(() => context && chirp(context, 880, 1320), 190);
}
export function jumpSound() {
  if (on.sfx && context) chirp(context, 380, 980);
}
export function battleSound(kind: string) {
  if (!on.sfx || !context) return;
  if (kind === "pickup") chirp(context, 680, 1470);
  else if (kind === "hit") chirp(context, 155, 32);
  else chirp(context, kind === "hammer" ? 120 : kind === "bat" ? 490 : 260, 52);
}

// Render the transient, mechanical body and tail once per weapon.
type AirCue = "cannon" | "rocket" | "impact" | "blast";
const samples = new Map<AirCue, AudioBuffer>();
const nextCue = new Map<AirCue, number>();
function makeAirSample(ctx: AudioContext, kind: AirCue) {
  const rocket = kind === "rocket",
    blast = kind === "blast",
    gun = kind === "cannon";
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(
    1,
    Math.ceil(rate * (rocket ? 1.12 : blast ? 1.6 : gun ? 0.34 : 0.46)),
    rate,
  );
  const data = buffer.getChannelData(0);
  let low = 0,
    mid = 0,
    phase = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      n = Math.random() * 2 - 1;
    low += (n - low) * (1 - Math.exp((-2 * Math.PI * 230) / rate));
    mid += (n - mid) * (1 - Math.exp((-2 * Math.PI * 2400) / rate));
    phase +=
      (2 *
        Math.PI *
        ((blast ? 46 : gun ? 104 : 82) + 128 * Math.exp(-t * 65))) /
      rate;
    const snap = (n - mid) * Math.exp(-t * 155);
    const body =
      (Math.sin(phase) * 0.57 + low * 3) *
      Math.exp(-t * (blast ? 4 : gun ? 27 : 18));
    const tail =
      (low * 2.3 + mid * 0.44) * Math.exp(-t * (blast ? 3.7 : gun ? 17 : 12));
    const jet =
      (mid * 1.35 + low * 3.6) * (1 - Math.exp(-t * 26)) * Math.exp(-t * 4);
    const clack =
      gun && t > 0.042 ? (n - low) * 0.4 * Math.exp(-(t - 0.042) * 140) : 0;
    data[i] =
      Math.tanh(snap + body + clack + (rocket ? jet : tail)) *
      Math.min(1, i / 12, (data.length - i) / 400);
  }
  return buffer;
}
export function airSound(kind: AirCue, distance: number) {
  if (!on.sfx || !context || context.state !== "running") return;
  const ctx = context,
    t = ctx.currentTime;
  if (t < (nextCue.get(kind) ?? 0)) return;
  nextCue.set(kind, t + (kind === "cannon" ? 0.045 : 0.09));
  let buffer = samples.get(kind);
  if (!buffer) {
    buffer = makeAirSample(ctx, kind);
    samples.set(kind, buffer);
  }
  const src = ctx.createBufferSource(),
    gain = ctx.createGain();
  src.buffer = buffer;
  src.playbackRate.value = 0.94 + Math.random() * 0.12;
  gain.gain.value = (kind === "blast" ? 0.64 : 0.47) / (1 + distance / 105);
  src.connect(gain).connect(ctx.destination);
  src.start();
}

export function missileWarning() {
  if (!on.sfx || !context || context.state !== "running") return;
  const ctx = context;
  for (const offset of [0, 0.16]) {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + offset;
    tone.frequency.value = offset ? 1150 : 880;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
    gain.gain.linearRampToValueAtTime(0, t + 0.125);
    tone.connect(gain).connect(ctx.destination);
    tone.start(t);
    tone.stop(t + 0.13);
  }
}

// Fanfarrias de racha de AIR WAR: cada nivel sube más y cierra más lleno.
const fanfares = [
  [523, 784],
  [523, 659, 988],
  [392, 523, 659, 1047],
  [523, 659, 784, 1047, 1319],
];
export function streakSound(level: number) {
  if (!on.sfx || !context || context.state !== "running") return;
  const ctx = context,
    steps = fanfares[level - 1] ?? fanfares[0]!;
  steps.forEach((freq, i) => {
    const last = i === steps.length - 1,
      t = ctx.currentTime + i * 0.075,
      length = last ? 0.2 + level * 0.08 : 0.11;
    // La última nota suena en acorde desde el nivel 3.
    for (const f of last && level > 2 ? [freq, freq * 1.5, freq / 2] : [freq]) {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.type = level > 2 ? "sawtooth" : "square";
      tone.frequency.setValueAtTime(f, t);
      if (last) tone.frequency.linearRampToValueAtTime(f * 1.02, t + length);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      tone.connect(gain).connect(ctx.destination);
      tone.start(t);
      tone.stop(t + length + 0.01);
    }
  });
}
const notes = {
  safe: [660, 990],
  drop: [220, 55],
  win: [523, 1046],
  lose: [330, 147],
  step: [90, 45],
  land: [150, 50],
  roll: [260, 720],
  stun: [900, 70],
} as const;
let lastCue = 0;
export function raceCue(kind: keyof typeof notes) {
  if (!on.sfx || !context || context.state !== "running") return;
  const t = context.currentTime;
  if (t < lastCue && kind !== "win" && kind !== "lose" && kind !== "stun")
    return;
  lastCue = t + 0.09;
  const [a, b] = notes[kind];
  chirp(context, a, b, kind === "step" ? 0.022 : 0.12);
}
let selected = 0;
try {
  selected = Number(localStorage.getItem("mb.track")) % raceSongs.length || 0;
} catch {}
export const currentTrack = () => selected;
let previews = 0;
export function setTrack(n: number) {
  if (n % raceSongs.length !== selected) previews++;
  selected = n % raceSongs.length;
  try {
    localStorage.setItem("mb.track", String(selected));
  } catch {}
}
// Tema propio opcional para AIR WAR (ver public/music/LEEME.txt).
// undefined: sin comprobar o cargando; null: no hay, suena el sintetizado.
let airFile: AudioBuffer | null | undefined;
let airLoading = false;
async function loadAirFile(ctx: AudioContext) {
  if (airLoading) return;
  airLoading = true;
  try {
    const response = await fetch("/music/air.mp3");
    // Vite responde index.html con 200 si el archivo no existe.
    airFile =
      response.ok && response.headers.get("content-type")?.startsWith("audio/")
        ? await ctx.decodeAudioData(await response.arrayBuffer())
        : null;
  } catch {
    airFile = null;
  }
  airLoading = false;
}
// Bucle con Web Audio: al suspender el contexto queda en pausa donde iba.
function loopFile(ctx: AudioContext, buffer: AudioBuffer) {
  const source = ctx.createBufferSource(),
    level = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  level.gain.value = 0.3;
  source.connect(level).connect(ctx.destination);
  source.start();
  return () => {
    level.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    window.setTimeout(() => {
      source.stop();
      level.disconnect();
    }, 200);
  };
}
// Margen amplio: aguanta los tirones del hilo principal en móvil.
const lookahead = 0.2;
export function music(
  theme: "lobby" | "race" | "survival" | "final" | "results" | "air",
) {
  let step = 0,
    next = 0,
    preview = 0, // semicorcheas que quedan de muestra en la sala
    heard = previews,
    bus: ReturnType<typeof musicBus> | undefined,
    stopFile: (() => void) | undefined,
    done = false;
  const drop = () => {
    const old = bus;
    bus = undefined;
    if (!old) return;
    // Silencia también las notas ya programadas.
    old.level.gain.setTargetAtTime(0, old.level.context.currentTime, 0.03);
    window.setTimeout(() => old.level.disconnect(), 200);
  };
  function schedule() {
    const ctx = context;
    if (!on.music) {
      stopFile?.();
      stopFile = undefined;
      return drop();
    }
    if (theme === "air" && airFile !== null) {
      if (done || !ctx || ctx.state !== "running") return;
      if (airFile) stopFile ??= loopFile(ctx, airFile);
      else void loadAirFile(ctx);
      return;
    }
    if (!ctx || ctx.state !== "running" || document.hidden) return drop();
    if (theme === "lobby" && heard !== previews) {
      // Al cambiar de tema, la sala deja escuchar una sección.
      heard = previews;
      preview = sectionSteps;
      step = 0;
      drop();
    }
    if (!bus || bus.level.context !== ctx) {
      drop();
      bus = musicBus(ctx);
      next = ctx.currentTime + 0.05;
    }
    // Tras una pausa larga se retoma desde ahora, sin ráfaga de notas.
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + lookahead) {
      const song =
        theme === "race" || preview > 0 ? raceSongs[selected]! : themes[theme];
      playStep({ ctx, out: bus.input }, song, step++, next);
      next += stepSeconds(song);
      if (preview > 0 && --preview === 0) step = 0;
    }
  }
  const id = window.setInterval(schedule, 40);
  schedule();
  return () => {
    done = true;
    window.clearInterval(id);
    stopFile?.();
    drop();
  };
}
