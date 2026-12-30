// Música original de fiesta, sintetizada con Web Audio: sin archivos externos.
// Melodías: 8 corcheas por compás; "." silencio, "-" alarga la nota anterior.
type Part = { chords: string; lead: string };
export type Song = {
  bpm: number;
  swing: number;
  kick: string;
  snare: string;
  bass: string; // r raíz, o octava, q quinta, s séptima menor
  a: Part;
  b: Part;
  form: Section[];
  rock?: boolean; // banda de rock: guitarras, batería grande y bajo recto
};
// Cada sección dura 8 compases: la frase de 4, dos veces.
type Section = {
  part: "a" | "b";
  lead: ("marimba" | "whistle" | "brass" | "guitar")[];
  drums: "full" | "soft" | "break";
};

const party: Section[] = [
  { part: "a", lead: ["marimba"], drums: "full" },
  { part: "a", lead: ["whistle"], drums: "full" },
  { part: "b", lead: ["brass"], drums: "full" },
  { part: "a", lead: ["whistle", "marimba"], drums: "full" },
  { part: "b", lead: ["whistle", "brass"], drums: "full" },
  { part: "a", lead: ["marimba"], drums: "break" },
];
const chill: Section[] = [
  { part: "a", lead: ["marimba"], drums: "soft" },
  { part: "a", lead: ["marimba"], drums: "soft" },
  { part: "b", lead: ["whistle"], drums: "soft" },
  { part: "a", lead: ["whistle"], drums: "soft" },
  { part: "b", lead: ["marimba"], drums: "break" },
];

// Mismo orden y cantidad que `tracks` en shared/catalog.
export const raceSongs: Song[] = [
  {
    bpm: 136,
    swing: 0.12,
    kick: "x...x...x...x.x.",
    snare: "....x.......x...",
    bass: "r.o.q.or",
    a: {
      chords: "C Am F G",
      lead: "c5 . e5 g5 . a5 g5 . | a5 . e5 . c5 d5 e5 . | f5 . a5 c6 . a5 f5 . | g5 g5 . d5 f5 . d5 .",
    },
    b: {
      chords: "F G Em Am",
      lead: "a5 - . f5 a5 - c6 . | b5 - . g5 b5 - d6 . | e6 . d6 b5 . g5 b5 . | c6 - a5 - . e5 g5 .",
    },
    form: party,
  },
  {
    bpm: 134,
    swing: 0,
    kick: "x...x...x...x...",
    snare: "....x.......x..x",
    bass: "rrorqqos",
    a: {
      chords: "G C D C",
      lead: "d5 g5 . g5 b5 . a5 g5 | e5 . g5 . c6 - b5 a5 | f#5 a5 . a5 d6 . c6 a5 | g5 . e5 . g5 - . .",
    },
    b: {
      chords: "Em C G D",
      lead: "b5 . b5 . g5 e5 . . | c6 . c6 . g5 e5 . . | d6 . b5 g5 . b5 d6 . | f#5 - a5 - d6 - . .",
    },
    form: party,
  },
  {
    bpm: 138,
    swing: 0.18,
    kick: "x.....x.x.......",
    snare: "....x.......x...",
    bass: "r.q.o.q.",
    a: {
      chords: "Dm Gm A7 Dm",
      lead: "d5 . f5 . a5 g#5 a5 . | a#5 . g5 . d5 e5 g5 . | a5 . c#6 . e6 . c#6 a5 | d6 - a5 . f5 . d5 .",
    },
    b: {
      chords: "F C Gm A7",
      lead: "c6 a5 . f5 a5 . c6 . | g5 e5 . c5 e5 . g5 . | a#5 . a5 g5 . d5 g5 . | a5 - - . e5 g5 a5 .",
    },
    form: party,
  },
  {
    bpm: 128,
    swing: 0.22,
    kick: "x..x..x...x.x...",
    snare: "....x.......x...",
    bass: "r.or.sqo",
    a: {
      chords: "F A# F C",
      lead: ". a5 c6 . a5 . g5 f5 | . d5 f5 . a#5 - . . | . a5 c6 . d6 . c6 a5 | g5 . e5 g5 . c5 . .",
    },
    b: {
      chords: "Dm A# Gm C",
      lead: "f5 - f5 e5 f5 . a5 . | f5 - f5 d5 f5 . a#5 . | g5 . a#5 . d6 . a#5 g5 | c6 . g5 . e5 g5 c6 .",
    },
    form: party,
  },
  {
    bpm: 140,
    swing: 0,
    kick: "x...x...x...x...",
    snare: "....x.......x.x.",
    bass: "rorororo",
    a: {
      chords: "A E F#m D",
      lead: "a5 e5 a5 c#6 . b5 a5 . | g#5 e5 g#5 b5 . a5 g#5 . | a5 f#5 a5 c#6 . e6 c#6 . | d6 . a5 . f#5 a5 b5 .",
    },
    b: {
      chords: "D E C#m F#m",
      lead: "f#6 - d6 . a5 d6 f#6 . | e6 - b5 . g#5 b5 e6 . | c#6 . e6 . c#6 g#5 . . | a5 . c#6 . f#6 - e6 .",
    },
    form: party,
  },
];

export const themes: Record<
  "lobby" | "survival" | "final" | "results" | "air",
  Song
> =
  {
    // MB AIR WAR (hangar y vuelo): himno de rock aviador, composición propia.
    air: {
      bpm: 140,
      swing: 0,
      kick: "x.....x.x.x.....",
      snare: "....x.......x...",
      bass: "rrrrrrqo",
      rock: true,
      a: {
        chords: "D Am C G",
        lead: "d5 - - a5 - - f#5 g5 | a5 - - - . e5 a5 c6 | e6 - d6 - c6 - g5 a5 | b5 - - - d6 - b5 .",
      },
      b: {
        chords: "Bm G Em A",
        lead: "f#6 - - e6 d6 - b5 - | d6 - - - b5 g5 b5 d6 | e6 - - f#6 g6 - e6 - | e6 - c#6 - a5 - - .",
      },
      form: [
        { part: "a", lead: ["guitar"], drums: "full" },
        { part: "a", lead: ["guitar", "brass"], drums: "full" },
        { part: "b", lead: ["guitar"], drums: "full" },
        { part: "a", lead: ["brass"], drums: "break" },
        { part: "b", lead: ["guitar", "brass"], drums: "full" },
      ],
    },
    lobby: {
      bpm: 115,
      swing: 0.25,
      kick: "x.......x.x.....",
      snare: "....x.......x...",
      bass: "r..q.o..",
      a: {
        chords: "D# Cm G# A#",
        lead: "g5 . a#5 . d#5 - . . | g5 . c6 . d#5 - . . | g#5 . c6 . d#6 . c6 . | a#5 - . f5 d5 . f5 .",
      },
      b: {
        chords: "G# A# Gm Cm",
        lead: "c6 - g#5 - d#5 - g#5 . | d6 - a#5 - f5 - a#5 . | a#5 . d6 . g5 . a#5 . | c6 . g5 d#5 . c5 . .",
      },
      form: chill,
    },
    survival: {
      bpm: 146,
      swing: 0,
      kick: "x..x..x.x..x..x.",
      snare: "....x.......x...",
      bass: "rrorrsor",
      a: {
        chords: "Em C D B7",
        lead: "e5 e5 . g5 . e5 b5 . | c6 . b5 g5 . e5 g5 . | d5 d5 . f#5 . a5 d6 . | d#6 . b5 . f#5 . a5 b5",
      },
      b: {
        chords: "Am Em C B7",
        lead: "c6 - - a5 e6 - c6 . | b5 - - g5 e6 - b5 . | g5 c6 e6 . d6 c6 . . | b5 . d#6 . f#6 - . .",
      },
      form: party,
    },
    final: {
      bpm: 156,
      swing: 0,
      kick: "x...x...x...x.xx",
      snare: "....x.......x.x.",
      bass: "rorqrosq",
      a: {
        chords: "Am F G E7",
        lead: "a5 . c6 e6 . a6 e6 . | f5 . a5 c6 . f6 c6 . | g5 . b5 d6 . g6 d6 . | e6 . d6 b5 g#5 . b5 e6",
      },
      b: {
        chords: "Dm Am F E7",
        lead: "d6 - f6 . e6 d6 . . | c6 - e6 . d6 c6 . . | a5 c6 f6 . a5 c6 f6 . | g#5 . b5 . d6 . e6 -",
      },
      form: party,
    },
    results: {
      bpm: 124,
      swing: 0.15,
      kick: "x.......x.......",
      snare: "....x.......x.xx",
      bass: "r...q...",
      a: {
        chords: "C F G C",
        lead: "g5 c6 . c6 e6 - g6 . | f6 . c6 a5 . c6 f6 . | d6 . d6 b5 . d6 g6 . | e6 - c6 - g5 - . .",
      },
      b: {
        chords: "Am F Dm G",
        lead: "a5 . c6 . e6 - . . | a5 . c6 . f6 - . . | f6 e6 d6 . a5 . d6 . | g6 - . d6 b5 d6 g6 .",
      },
      form: [
        { part: "a", lead: ["brass"], drums: "full" },
        { part: "b", lead: ["marimba"], drums: "soft" },
        { part: "a", lead: ["whistle"], drums: "soft" },
      ],
    },
  };

const names = "c c# d d# e f f# g g# a a# b".split(" ");
const pitch = (name: string, octave: number) =>
  (octave + 1) * 12 + names.indexOf(name.toLowerCase());
type Note = { midi: number; length: number }; // length en corcheas
export function parseLead(lead: string) {
  const out: (Note | undefined)[] = [];
  let last: Note | undefined;
  for (const token of lead.split(/\s+/).filter((x) => x && x !== "|")) {
    if (token === "-") {
      if (last) last.length++;
      out.push(undefined);
      continue;
    }
    last =
      token === "."
        ? undefined
        : {
            midi: pitch(token.slice(0, -1), Number(token.slice(-1))),
            length: 1,
          };
    out.push(last);
  }
  return out;
}
function parseChord(chord: string) {
  const [, name, kind] = /^([A-G]#?)(m|7)?$/.exec(chord)!;
  const root = pitch(name!, 3);
  const tones = [0, kind === "m" ? 3 : 4, 7];
  if (kind === "7") tones.push(10);
  return { root, tones };
}
const parsed = new Map<Part, ReturnType<typeof parse>>();
function parse(part: Part) {
  return {
    chords: part.chords.split(" ").map(parseChord),
    lead: parseLead(part.lead),
  };
}

export type Output = { ctx: BaseAudioContext; out: AudioNode };
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseOf(ctx: BaseAudioContext) {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}
// Ataque corto y caída exponencial; `hold` es la parte sostenida.
function envelope(
  { ctx, out }: Output,
  t: number,
  peak: number,
  attack: number,
  hold: number,
  release: number,
) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.setValueAtTime(peak, t + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  gain.connect(out);
  return gain;
}
function osc(
  { ctx }: Output,
  type: OscillatorType,
  midi: number,
  t: number,
  end: number,
  to: AudioNode,
) {
  const tone = ctx.createOscillator();
  tone.type = type;
  tone.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  tone.connect(to);
  tone.start(t);
  tone.stop(end);
  return tone;
}
function noise(
  o: Output,
  t: number,
  type: BiquadFilterType,
  frequency: number,
  peak: number,
  length: number,
) {
  const src = o.ctx.createBufferSource(),
    filter = o.ctx.createBiquadFilter();
  src.buffer = noiseOf(o.ctx);
  filter.type = type;
  filter.frequency.value = frequency;
  src.connect(filter).connect(envelope(o, t, peak, 0.002, 0, length));
  src.start(t);
  src.stop(t + length + 0.01);
}
function kick(o: Output, t: number, peak: number) {
  const tone = osc(
    o,
    "sine",
    40,
    t,
    t + 0.2,
    envelope(o, t, peak, 0.003, 0.03, 0.14),
  );
  tone.frequency.setValueAtTime(170, t);
  tone.frequency.exponentialRampToValueAtTime(48, t + 0.1);
}
function snare(o: Output, t: number, peak: number) {
  noise(o, t, "bandpass", 1900, peak * 1.5, 0.13);
  osc(
    o,
    "triangle",
    55,
    t,
    t + 0.09,
    envelope(o, t, peak * 0.6, 0.002, 0, 0.08),
  );
}
// Bajo saltarín: el tono cae desde una octava arriba.
function bass(o: Output, t: number, midi: number, length: number) {
  const filter = o.ctx.createBiquadFilter(),
    end = t + length + 0.08;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1400, t);
  filter.frequency.exponentialRampToValueAtTime(260, t + length);
  filter.connect(envelope(o, t, 0.2, 0.008, length * 0.5, length * 0.5));
  for (const type of ["triangle", "square"] as const) {
    const tone = osc(o, type, midi, t, end, filter);
    const f = tone.frequency.value;
    tone.frequency.setValueAtTime(f * 1.5, t);
    tone.frequency.exponentialRampToValueAtTime(f, t + 0.04);
  }
}
function marimba(o: Output, t: number, midi: number, peak: number) {
  osc(o, "sine", midi, t, t + 0.34, envelope(o, t, peak, 0.004, 0, 0.3));
  osc(
    o,
    "sine",
    midi + 24,
    t,
    t + 0.09,
    envelope(o, t, peak * 0.32, 0.002, 0, 0.06),
  );
}
function whistle(o: Output, t: number, midi: number, length: number) {
  const end = t + length + 0.1;
  const tone = osc(
    o,
    "sine",
    midi,
    t,
    end,
    envelope(o, t, 0.085, 0.025, length * 0.7, 0.08),
  );
  const f = tone.frequency.value;
  tone.frequency.setValueAtTime(f * 0.94, t);
  tone.frequency.exponentialRampToValueAtTime(f, t + 0.05);
  const vibrato = o.ctx.createOscillator(),
    depth = o.ctx.createGain();
  vibrato.frequency.value = 6;
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(f * 0.014, t + Math.min(0.3, length));
  vibrato.connect(depth).connect(tone.frequency);
  vibrato.start(t);
  vibrato.stop(end);
}
function brass(
  o: Output,
  t: number,
  midis: number[],
  length: number,
  peak: number,
) {
  const filter = o.ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 2;
  filter.frequency.setValueAtTime(500, t);
  filter.frequency.linearRampToValueAtTime(3200, t + 0.045);
  filter.frequency.exponentialRampToValueAtTime(1300, t + length + 0.08);
  filter.connect(envelope(o, t, peak, 0.025, length * 0.65, 0.07));
  for (const midi of midis)
    for (const cents of [-9, 9])
      osc(o, "sawtooth", midi, t, t + length + 0.12, filter).detune.value =
        cents;
}

// Un ampli por destino: la distorsión se comparte y no se crea por nota.
type Amps = { lead: AudioNode; rhythm: AudioNode };
const amps = new WeakMap<AudioNode, Amps>();
function ampsOf({ ctx, out }: Output) {
  let pair = amps.get(out);
  if (pair) return pair;
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++)
    curve[i] = Math.tanh((i / 511.5 - 1) * 5);
  const amp = (tone: number, volume: number) => {
    const drive = ctx.createGain(),
      shaper = ctx.createWaveShaper(),
      cabinet = ctx.createBiquadFilter(),
      level = ctx.createGain();
    drive.gain.value = 1.6;
    shaper.curve = curve;
    shaper.oversample = "2x";
    cabinet.type = "lowpass";
    cabinet.frequency.value = tone;
    cabinet.Q.value = 1.2;
    level.gain.value = volume;
    drive.connect(shaper).connect(cabinet).connect(level).connect(out);
    return drive;
  };
  amps.set(out, (pair = { lead: amp(3600, 0.11), rhythm: amp(2300, 0.075) }));
  return pair;
}
function guitar(o: Output, t: number, midi: number, length: number) {
  const end = t + length + 0.12;
  const gate = envelope(
    { ctx: o.ctx, out: ampsOf(o).lead },
    t,
    0.55,
    0.012,
    length * 0.85,
    0.09,
  );
  const vibrato = o.ctx.createOscillator(),
    depth = o.ctx.createGain();
  vibrato.frequency.value = 5.5;
  depth.gain.setValueAtTime(0, t);
  depth.gain.setValueAtTime(0, t + Math.min(0.18, length));
  depth.gain.linearRampToValueAtTime(18, t + Math.min(0.45, length)); // cents
  vibrato.connect(depth);
  for (const cents of [-6, 6]) {
    const tone = osc(o, "sawtooth", midi, t, end, gate);
    tone.detune.setValueAtTime(cents - 80, t); // ataque con ligado
    tone.detune.linearRampToValueAtTime(cents, t + 0.04);
    depth.connect(tone.detune);
  }
  vibrato.start(t);
  vibrato.stop(end);
}
function powerChord(o: Output, t: number, root: number, length: number) {
  const gate = envelope(
    { ctx: o.ctx, out: ampsOf(o).rhythm },
    t,
    0.3,
    0.005,
    length * 0.7,
    length * 0.3,
  );
  for (const interval of [0, 7, 12])
    osc(o, "sawtooth", root + interval, t, t + length + 0.02, gate);
}
function pickBass(o: Output, t: number, midi: number, length: number) {
  const filter = o.ctx.createBiquadFilter(),
    end = t + length + 0.03;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.exponentialRampToValueAtTime(300, t + length);
  filter.connect(envelope(o, t, 0.17, 0.005, length * 0.65, length * 0.35));
  osc(o, "sawtooth", midi, t, end, filter);
  osc(o, "triangle", midi, t, end, filter);
}
function playRock(o: Output, song: Song, step: number, time: number) {
  const index = Math.floor(step / sectionSteps) % song.form.length,
    section = song.form[index]!,
    part = song[section.part];
  let data = parsed.get(part);
  if (!data) parsed.set(part, (data = parse(part)));
  const local = step % sectionSteps,
    bar = Math.floor(local / 16),
    beat = local % 16,
    eighth = beat / 2,
    s = stepSeconds(song),
    { root } = data.chords[bar % 4]!,
    low = ((root - 4) % 12) + 40,
    breaking = section.drums === "break",
    fill = bar === 7 && beat >= 8;

  if (fill) {
    if (beat % 4 === 0) kick(o, time, 0.45);
    snare(o, time, 0.09 + (beat - 8) * 0.022);
  } else {
    if (song.kick[beat] === "x") kick(o, time, 0.5);
    if (song.snare[beat] === "x") {
      snare(o, time, 0.2);
      noise(o, time, "bandpass", 2600, 0.14, 0.28); // cola de sala ochentera
    }
  }
  // También al volver al inicio del bucle, para que no se note la costura.
  if (local === 0 && step > 0) noise(o, time, "highpass", 4000, 0.13, 1.1);
  if (beat % 2) return;
  noise(o, time, "highpass", 8000, beat % 4 ? 0.035 : 0.055, 0.05);
  const offset = { r: 0, o: 12, q: 7, s: 10 }[
    song.bass[eighth % song.bass.length]!
  ];
  if (offset !== undefined) pickBass(o, time, low + offset, s * 1.8);
  // Acorde abierto al entrar el compás y golpes cortos; en el puente, solo uno.
  if (eighth === 0) powerChord(o, time, low + 12, s * (breaking ? 15 : 5.5));
  else if (!breaking && (eighth === 3 || eighth >= 5))
    powerChord(o, time, low + 12, s * 1.3);
  const note = data.lead[((bar % 4) * 8 + eighth) % data.lead.length];
  if (!note) return;
  const length = note.length * s * 2;
  for (const voice of section.lead) {
    if (voice === "guitar") guitar(o, time, note.midi, length);
    else brass(o, time, [note.midi - 12], length * 0.9, 0.05);
  }
}

export const stepSeconds = (song: Song) => 15 / song.bpm; // semicorchea
export const sectionSteps = 128;
/** Programa la semicorchea `step` de la canción en el instante `time`. */
export function playStep(o: Output, song: Song, step: number, time: number) {
  if (song.rock) return playRock(o, song, step, time);
  const index = Math.floor(step / sectionSteps) % song.form.length,
    section = song.form[index]!,
    part = song[section.part];
  let data = parsed.get(part);
  if (!data) parsed.set(part, (data = parse(part)));
  const local = step % sectionSteps,
    bar = Math.floor(local / 16),
    beat = local % 16,
    eighth = beat / 2,
    s = stepSeconds(song),
    t = time + (step % 2 ? s * song.swing : 0),
    { root, tones } = data.chords[bar % 4]!,
    soft = section.drums === "soft",
    breaking = section.drums === "break",
    fill = bar === 7 && beat >= 8; // redoble antes de cambiar de sección

  if (song.kick[beat] === "x" && !fill) kick(o, t, soft ? 0.24 : 0.4);
  if (fill) {
    if (beat === 8) kick(o, t, 0.34);
    snare(o, t, 0.07 + (beat - 8) * 0.018);
  } else if (song.snare[beat] === "x" && !breaking)
    snare(o, t, soft ? 0.08 : 0.17);
  if (breaking && (beat === 4 || beat === 12))
    noise(o, t, "bandpass", 1200, 0.2, 0.09);
  if (soft ? beat % 2 === 0 : true)
    noise(
      o,
      t,
      "highpass",
      7500,
      beat % 4 === 2 ? 0.075 : 0.028,
      beat % 4 === 2 ? 0.09 : 0.03,
    );
  if (local === 0 && index > 0) noise(o, t, "highpass", 4500, 0.09, 0.7);

  if (beat % 2) return;
  const offset = { r: 0, o: 12, q: 7, s: 10 }[
    song.bass[eighth % song.bass.length]!
  ];
  // Raíces entre Mi1 y Re#2 para que el bajo no salte de registro.
  if (offset !== undefined)
    bass(o, t, ((root - 4) % 12) + 40 + offset, s * 1.5);
  // Acordes a contratiempo.
  if (eighth % 2 && !breaking) {
    if (soft) for (const tone of tones) marimba(o, t, root + 12 + tone, 0.035);
    else
      brass(
        o,
        t,
        tones.map((x) => root + 12 + x),
        s * 0.9,
        0.022,
      );
  }
  const note = data.lead[((bar % 4) * 8 + eighth) % data.lead.length];
  // La segunda vuelta termina dejando sitio al redoble.
  if (!note || (bar === 7 && eighth >= 6)) return;
  const length = note.length * s * 2;
  for (const voice of section.lead) {
    if (voice === "marimba") marimba(o, t, note.midi, 0.13);
    else if (voice === "whistle") whistle(o, t, note.midi, length);
    else brass(o, t, [note.midi - 12], length * 0.9, 0.065);
  }
}

/** Bus de música: volumen bajo los efectos y compresor contra picos. */
export function musicBus(ctx: BaseAudioContext) {
  const input = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor(),
    level = ctx.createGain();
  limiter.threshold.value = -12;
  limiter.knee.value = 6;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.12;
  level.gain.value = 0.28;
  input.connect(limiter).connect(level).connect(ctx.destination);
  return { input, level };
}
