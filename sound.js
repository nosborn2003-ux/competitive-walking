// Sound effects, made from simple tones and noise without files, and which song
// from music.js plays.

const sound = (function () {
  const cfg = CONFIG.sound;
  let audio = null;
  let leftPage = false; // the page was off the screen since the last tap
  let output;
  let noise;
  let voiceWave;
  let muted = loadMuted();
  let songName = "title"; // the song for this moment, even while it can't play
  let stopSong = null;

  // Browsers only allow sound after a tap or click, and phones can switch it off
  // when you leave the page, so this runs every time a finger lifts.
  function unlock() {
    if (!audio) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio = new Audio();
      output = audio.createGain();
      output.gain.value = muted ? 0 : cfg.volume;
      // Softens the loudest moments, so many sounds at once don't crackle.
      output.connect(audio.createDynamicsCompressor()).connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      // The voices: mostly the low note, with only a little of the higher ones on top.
      const overtones = new Float32Array([0, 1, 0.55, 0.36, 0.22, 0.13, 0.08, 0.04]);
      voiceWave = audio.createPeriodicWave(new Float32Array(overtones.length), overtones);
      startSong(0);
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  }
  window.addEventListener("pointerup", (e) => {
    // iPhones often can't restart the old sound after you leave the page and come
    // back, even when they say it is running. So make it again from scratch.
    if (audio && leftPage && (e.pointerType !== "mouse" || audio.state !== "running")) {
      if (stopSong) stopSong();
      stopSong = null;
      audio.close().catch(() => {});
      audio = null;
    }
    leftPage = false;
    unlock();
  }, true);

  // Be quiet while the page is not on the screen.
  document.addEventListener("visibilitychange", () => {
    if (!audio) return;
    if (document.hidden) {
      leftPage = true;
      audio.suspend().catch(() => {});
    } else {
      unlock();
    }
  });

  // Change to a song from music.js, after wait seconds.
  function music(name, wait = 0) {
    songName = name;
    startSong(wait);
  }

  function startSong(wait) {
    if (stopSong) stopSong();
    stopSong = null;
    if (audio && !muted) stopSong = playSong(audio, output, SONGS[songName], cfg[songName + "Music"], wait);
  }

  // Sounds asked for while sound is off are skipped, or they would pile up and all
  // play at once later.
  function isOn() {
    return !muted && audio !== null && audio.state === "running";
  }

  // --- Building blocks. pan is -1 for left, 0 for the middle and 1 for right. ---

  // A volume that starts at once and fades out over the given time.
  function fade(volume, start, time, pan) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(Math.max(volume, 0.0001), start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + time);
    if (pan !== 0 && audio.createStereoPanner) {
      const side = audio.createStereoPanner();
      side.pan.value = pan;
      gain.connect(side).connect(output);
    } else {
      gain.connect(output);
    }
    return gain;
  }

  // A tone that slides from one pitch to another.
  function tone(from, to, volume, time, wait = 0, pan = 0) {
    const start = audio.currentTime + wait;
    const source = audio.createOscillator();
    source.type = "triangle";
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + time);
    source.connect(fade(volume, start, time, pan));
    source.start(start);
    source.stop(start + time);
  }

  // A short puff of noise. A higher pitch sounds sharper.
  function puff(pitch, volume, time) {
    const start = audio.currentTime;
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = pitch;
    source.connect(filter);
    filter.connect(fade(volume, start, time, 0));
    source.start(start, Math.random() * 0.2);
    source.stop(start + time);
  }

  // One wordless "wah": a soft tone that gets brighter and duller again, like a
  // mouth opening and closing.
  function wah(from, to, volume, time, wait, pan) {
    const start = audio.currentTime + wait;
    const end = start + time;
    const source = audio.createOscillator();
    source.setPeriodicWave(voiceWave);
    // The pitch rises a little into each syllable, then slides to where it ends.
    source.frequency.setValueAtTime(from * 0.92, start);
    source.frequency.linearRampToValueAtTime(from, start + time * 0.3);
    source.frequency.linearRampToValueAtTime(to, end);
    // A slight waver, because a perfectly steady pitch sounds like a machine.
    const waver = audio.createOscillator();
    const waverSize = audio.createGain();
    waver.frequency.value = 5 + Math.random() * 2;
    waverSize.gain.value = from * 0.015;
    waver.connect(waverSize).connect(source.frequency);

    const mouth = audio.createBiquadFilter();
    mouth.type = "lowpass";
    mouth.Q.value = 1;
    mouth.frequency.setValueAtTime(450, start);
    mouth.frequency.linearRampToValueAtTime(1500, start + time * 0.4);
    mouth.frequency.linearRampToValueAtTime(550, end);

    // Fade in and out, or every syllable would start with a click.
    const gain = fade(volume, start, time, pan);
    gain.gain.cancelScheduledValues(start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + time * 0.25);
    gain.gain.linearRampToValueAtTime(volume * 0.7, start + time * 0.6);
    gain.gain.linearRampToValueAtTime(0, end);

    source.connect(mouth).connect(gain);
    for (const part of [source, waver]) {
      part.start(start);
      part.stop(end);
    }
  }

  // --- You ---

  // speed is a part of your top speed, 0 to 1. Your two feet sound different.
  function footstep(speed, leftFoot) {
    if (isOn()) tickTock(cfg.footsteps * (0.3 + 0.7 * speed), leftFoot, 1, 0);
  }

  function tickTock(volume, leftFoot, pitch, pan) {
    const start = (leftFoot ? 620 : 460) * pitch;
    tone(start, start * 0.6, volume, 0.05, 0, pan);
  }

  // strength is how hard you hit, 0 to 1.
  function bump(strength) {
    if (!isOn() || strength < 0.01) return;
    const volume = cfg.bumps * Math.sqrt(strength);
    tone(240, 70, volume, 0.18);
    puff(400 + 1000 * strength, volume * 0.8, 0.12);
  }

  // --- The crowd ---

  // In seconds. Not the sound's own clock, because that starts over with new sound.
  function clockTime() {
    return performance.now() / 1000;
  }

  // Everyone keeps the same voice. person.voice is a number from 0 to 1.
  function voicePitch(person) {
    return 130 * Math.pow(2.4, person.voice);
  }

  // Which side someone is on, as you see them on the screen.
  function panOf(person, listener, viewHeading) {
    const dx = person.x - listener.x;
    const dy = person.y - listener.y;
    const right = dx * Math.cos(viewHeading) - dy * Math.sin(viewHeading);
    return clamp(right / Math.max(Math.hypot(dx, dy), 1), -1, 1) * 0.8;
  }

  // Someone you bumped into: two or three falling notes, higher after a harder hit.
  function complain(person, strength, listener, viewHeading) {
    if (!isOn() || strength < cfg.complainAbove || clockTime() < person.quietUntil) return;
    const pitch = voicePitch(person) * (1.3 + 0.5 * strength);
    const volume = cfg.complaints * (0.5 + 0.5 * strength);
    const pan = panOf(person, listener, viewHeading);
    const notes = Math.random() < 0.5 ? [1.25, 0.8] : [1, 1.3, 0.75];
    let wait = 0.1; // just after the bump, so both can be heard
    notes.forEach((note, i) => {
      const time = i === notes.length - 1 ? 0.32 : 0.16;
      wah(pitch * note, pitch * note * 0.8, volume, time, wait, pan);
      wait += time + 0.02;
    });
    person.quietUntil = clockTime() + 1;
  }

  // Footsteps and murmur of the people near you. Runs once per frame.
  function crowdAround(people, listener, viewHeading, dt) {
    if (!isOn()) return;
    const now = clockTime();
    const near = [];
    for (const person of people) {
      const leftFoot = Math.cos(person.stride) > 0;
      person.footLanded = leftFoot !== person.leftFoot;
      person.leftFoot = leftFoot;
      const distance = Math.hypot(person.x - listener.x, person.y - listener.y);
      if (distance < cfg.hearingDistance) near.push({ person, closeness: 1 - distance / cfg.hearingDistance });
    }
    near.sort((a, b) => b.closeness - a.closeness);

    near.forEach(({ person, closeness }, i) => {
      if (i >= cfg.crowdFootstepsFrom || !person.footLanded) return;
      tickTock(cfg.crowdFootsteps * closeness, person.leftFoot, 0.7 + 0.3 * person.voice,
        panOf(person, listener, viewHeading));
    });

    let talking = near.filter(({ person }) => now < person.quietUntil).length;
    for (const { person, closeness } of near) {
      if (talking >= cfg.murmurVoices) break;
      if (now < person.quietUntil || Math.random() > dt / cfg.murmurEvery) continue;
      murmur(person, cfg.murmur * closeness, panOf(person, listener, viewHeading));
      talking++;
    }
  }

  // A few short syllables that wander around the person's own pitch.
  function murmur(person, volume, pan) {
    const syllables = 2 + Math.floor(Math.random() * 4);
    let wait = 0;
    for (let i = 0; i < syllables; i++) {
      const pitch = voicePitch(person) * (0.85 + Math.random() * 0.4);
      const time = 0.13 + Math.random() * 0.09;
      wah(pitch, pitch * (0.9 + Math.random() * 0.2), volume, time, wait, pan);
      wait += time * 0.9; // syllables run into each other a little
    }
    person.quietUntil = clockTime() + wait;
  }

  // --- The start and finish screen ---

  function button() {
    unlock();
    if (audio && !muted) tone(520, 780, cfg.button, 0.09);
  }

  function finish() {
    if (!isOn()) return;
    [523, 659, 784, 1047].forEach((pitch, i) => {
      tone(pitch, pitch, cfg.finish, i === 3 ? 0.6 : 0.2, i * 0.11);
    });
  }

  const muteButton = document.getElementById("mute");
  function showMuted() {
    muteButton.textContent = muted ? "Sound: off" : "Sound: on";
  }
  showMuted();
  muteButton.addEventListener("click", () => {
    muted = !muted;
    if (audio) output.gain.value = muted ? 0 : cfg.volume;
    showMuted();
    startSong(0);
    button();
    saveMuted();
  });

  // Some browsers block storage. The button still works, but the choice is forgotten.
  function loadMuted() {
    try {
      return localStorage.getItem("muted") === "yes";
    } catch {
      return false;
    }
  }

  function saveMuted() {
    try {
      localStorage.setItem("muted", muted ? "yes" : "no");
    } catch {}
  }

  return { footstep, bump, complain, crowdAround, button, finish, music };
})();
