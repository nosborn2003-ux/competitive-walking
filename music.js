// The background songs, written as notes and played with simple tones.
// Every bar has 16 steps. A note is "name.steps" and "-.steps" is a pause.
// Each song has 16 bars and then repeats. How loud they are is in config.js.

const SONGS = {
  // "Mall stroll", for the start and finish screen.
  title: {
    tempo: 112,
    volume: 0.7, // makes the songs equally loud
    chords: [
      "C3 E4 G4 B4", "A2 E4 G4 C5", "D3 F4 A4 C5", "G2 F4 A4 B4",
      "C3 E4 G4 B4", "A2 E4 G4 C5", "D3 F4 A4 C5", "C3 E4 G4 A4",
      "F2 E4 A4 C5", "F2 D4 G#4 C5", "E2 D4 G4 B4", "A2 E4 G4 C#5",
      "D3 F4 A4 C5", "G2 F4 A4 B4", "C3 E4 G4 B4", "G2 F4 G4 B4",
    ],
    melody: [
      "E5.3 G5.3 B5.2 A5.2 G5.6", "E5.3 C5.3 E5.6 -.4", "D5.3 F5.3 A5.2 G5.2 F5.6", "D5.3 B4.3 D5.6 -.4",
      "E5.3 G5.3 B5.2 C6.2 B5.6", "A5.3 G5.3 E5.6 -.4", "F5.2 E5.2 D5.4 F5.2 E5.2 D5.2 B4.2", "C5.10 -.6",
      "A5.4 C6.2 A5.6 G5.2 A5.2", "G#5.4 C6.2 G#5.6 -.4", "G5.4 B5.2 G5.6 E5.2 G5.2", "C#5.4 E5.2 G5.6 -.4",
      "F5.3 A5.3 F5.2 E5.2 D5.6", "B4.2 D5.2 F5.2 A5.2 G5.4 F5.4", "E5.10 G5.2 E5.2 C5.2", "D5.6 -.10",
    ],
    lead: { wave: "triangle", volume: 0.2, bright: 3000, hold: 0.95, waver: true },
    chord: { wave: "triangle", volume: 0.045, bright: 1500, steps: [0, 6, 12], length: 3 },
    bass: { wave: "triangle", volume: 0.26, bright: 700, pattern: [[0, 0, 5], [6, 0, 2], [8, 7, 5], [14, 7, 2]] },
    drums: { kick: "x.....x.x.....x.", snare: "", click: "x..x..x...x..x..", hat: "x.x.x.x.x.x.x.x." },
  },
  // "Power walk", during a run.
  game: {
    tempo: 124,
    volume: 1.1, // makes the songs equally loud
    chords: [
      "A1 E4 G4 C5", "A1 E4 G4 C5", "D2 F4 A4 C5", "E2 D4 G4 B4",
      "A1 E4 G4 C5", "A1 E4 G4 C5", "D2 F4 A4 C5", "E2 D4 G4 B4",
      "F1 F4 A4 C5", "G1 D4 G4 B4", "A1 E4 A4 C5", "A1 E4 G4 C5",
      "F1 F4 A4 C5", "G1 D4 G4 B4", "E2 D4 G#4 B4", "E2 D4 G#4 B4",
    ],
    melody: [
      "A4.2 C5.2 E5.3 D5.1 C5.2 D5.2 -.4", "A4.2 C5.2 D5.3 C5.1 A4.2 G4.2 A4.4",
      "D5.2 F5.2 A5.3 G5.1 F5.2 D5.2 -.4", "E5.2 D5.2 B4.3 D5.1 E5.4 -.4",
      "A4.2 C5.2 E5.3 D5.1 C5.2 D5.2 -.4", "A4.2 C5.2 E5.3 G5.1 A5.4 -.4",
      "A5.2 G5.2 F5.3 E5.1 F5.2 D5.2 -.4", "E5.2 D5.2 B4.3 G4.1 B4.4 -.4",
      "A5.6 G5.2 F5.4 C5.4", "B4.2 D5.2 G5.6 F5.2 D5.4", "E5.8 C5.2 D5.2 E5.4", "A5.6 E5.2 -.8",
      "A5.6 G5.2 F5.4 A5.4", "G5.6 F5.2 D5.4 G5.4", "G#5.4 B5.4 G#5.4 E5.4", "E5.2 D5.2 B4.2 G#4.2 E4.4 -.4",
    ],
    lead: { wave: "sawtooth", volume: 0.12, bright: 2200, hold: 0.8, waver: true },
    chord: { wave: "sawtooth", volume: 0.035, bright: 1400, steps: [2, 6, 10, 14], length: 1.2 },
    bass: { wave: "sawtooth", volume: 0.22, bright: 600,
      pattern: [[0, 0, 1.6], [2, 12, 1.6], [4, 0, 1.6], [6, 12, 1.6], [8, 0, 1.6], [10, 12, 1.6], [12, 0, 1.6], [14, 12, 1.6]] },
    drums: { kick: "x...x...x...x...", snare: "....x.......x...", click: "", hat: "..x...x...x...x." },
  },
};

const BAR = 16;

// Turns "C#5" into a number of half notes, where A4 is 69.
function noteNumber(name) {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
  return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + (sharp ? 1 : 0) + 12 * (Number(octave) + 1);
}

// The melody as a list of { bar, step, length, pitch }.
function readMelody(song) {
  const notes = [];
  song.melody.forEach((line, bar) => {
    let step = 0;
    for (const part of line.split(" ")) {
      const [name, length] = part.split(".");
      if (name !== "-") notes.push({ bar, step, length: Number(length), pitch: noteNumber(name) });
      step += Number(length);
    }
    if (step !== BAR) throw new Error(`music.js: bar ${bar + 1} has ${step} steps`);
  });
  return notes;
}

// Plays a song over and over into output, starting after wait seconds. Returns a
// function that stops it.
function playSong(audio, output, song, volume, wait) {
  const stepTime = 60 / song.tempo / 4;
  const melody = readMelody(song);
  const master = audio.createGain();
  master.gain.value = song.volume * volume;
  master.connect(output);

  const noise = audio.createBuffer(1, audio.sampleRate / 4, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const timeOf = (step) => step * stepTime;

  function playNote(voice, pitch, start, time) {
    const frequency = 440 * Math.pow(2, (pitch - 69) / 12);
    const source = audio.createOscillator();
    source.type = voice.wave;
    source.frequency.value = frequency;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(voice.bright, start);
    filter.frequency.linearRampToValueAtTime(voice.bright * 0.5, start + time);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(voice.volume, start + 0.012);
    gain.gain.linearRampToValueAtTime(voice.volume * 0.55, start + time * 0.8);
    gain.gain.linearRampToValueAtTime(0, start + time + 0.03);
    source.connect(filter).connect(gain).connect(master);
    if (voice.waver && time > 0.3) {
      const waver = audio.createOscillator();
      const size = audio.createGain();
      waver.frequency.value = 5.5;
      size.gain.setValueAtTime(0, start + 0.15);
      size.gain.linearRampToValueAtTime(frequency * 0.007, start + 0.3);
      waver.connect(size).connect(source.frequency);
      waver.start(start);
      waver.stop(start + time + 0.04);
    }
    source.start(start);
    source.stop(start + time + 0.04);
  }

  function playNoise(kind, pitch, volume, start, time) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = kind;
    filter.frequency.value = pitch;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + time);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
    source.stop(start + time);
  }

  function playThump(from, to, volume, start, time) {
    const source = audio.createOscillator();
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + time);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + time);
    source.connect(gain).connect(master);
    source.start(start);
    source.stop(start + time);
  }

  function playBar(bar, start) {
    for (const note of melody) {
      if (note.bar !== bar) continue;
      const from = timeOf(note.step);
      const time = (timeOf(note.step + note.length) - from) * song.lead.hold;
      playNote(song.lead, note.pitch, start + from, time);
    }
    const [root, ...rest] = song.chords[bar].split(" ").map(noteNumber);
    for (const [step, up, length] of song.bass.pattern) {
      playNote(song.bass, root + up, start + timeOf(step), length * stepTime);
    }
    for (const step of song.chord.steps) {
      for (const pitch of rest) playNote(song.chord, pitch, start + timeOf(step), song.chord.length * stepTime);
    }
    for (let step = 0; step < BAR; step++) {
      const at = start + timeOf(step);
      const { kick, snare, click, hat } = song.drums;
      if (kick[step] === "x") playThump(130, 45, 0.3, at, 0.14);
      if (snare[step] === "x") playNoise("bandpass", 1800, 0.22, at, 0.12);
      if (click[step] === "x") playThump(1100, 800, 0.05, at, 0.035);
      if (hat[step] === "x") playNoise("highpass", 7000, 0.035, at, 0.04);
    }
  }

  // Bars are handed over a little before they are due, so they are always on time.
  const barTime = BAR * stepTime;
  const begin = audio.currentTime + 0.08 + wait;
  let nextBar = 0;
  function plan() {
    // After a long pause, skip the bars that were missed.
    const now = Math.floor((audio.currentTime - begin) / barTime);
    if (nextBar < now) nextBar = now + 1;
    while (begin + nextBar * barTime < audio.currentTime + 1.5) {
      playBar(nextBar % song.melody.length, begin + nextBar * barTime);
      nextBar++;
    }
  }
  plan();
  const timer = setInterval(plan, 300);

  return function stop() {
    clearInterval(timer);
    master.gain.setTargetAtTime(0, audio.currentTime, 0.03);
    setTimeout(() => master.disconnect(), 300);
  };
}
