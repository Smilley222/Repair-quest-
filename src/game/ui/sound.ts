let context: AudioContext | undefined;
let muted = false;

export const isMuted = () => muted;
export const setMuted = (value: boolean) => {
  muted = value;
};

/** Plays short notes in turn. Call it from a tap or key press, or the browser will refuse. */
function play(notes: number[], type: OscillatorType, length: number, volume: number) {
  if (muted) return;
  try {
    context ??= new AudioContext();
    void context.resume();
    notes.forEach((note, i) => {
      const at = context!.currentTime + i * length * 0.8;
      const tone = context!.createOscillator();
      const gain = context!.createGain();
      tone.type = type;
      tone.frequency.value = note;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      tone.connect(gain).connect(context!.destination);
      tone.start(at);
      tone.stop(at + length);
    });
  } catch {
    // Sound is optional.
  }
}

export const sounds = {
  click: () => play([420], "triangle", 0.06, 0.08),
  scrub: () => play([180 + Math.random() * 90], "triangle", 0.05, 0.04),
  clean: () => play([523, 659, 784], "triangle", 0.14, 0.1),
  wrong: () => play([170, 120], "square", 0.16, 0.05),
  win: () => play([523, 659, 784, 1047], "triangle", 0.2, 0.12),
};
