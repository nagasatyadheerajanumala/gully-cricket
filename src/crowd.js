// A short, locally synthesized crowd swell. Sound starts only after a click.
let context;
export function toggleCrowd() {
  if (context) {
    context.close();
    context = null;
    return false;
  }
  context = new AudioContext();
  context.resume();
  return true;
}
export function celebrate(strength) {
  if (document.querySelector("#chat.paused,#chat.concentrate")) return;
  const pulse = document.getElementById("pulse");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    pulse.animate(
      [{ backgroundColor: "#ff986844" }, { backgroundColor: "transparent" }],
      { duration: 1250 },
    );
    const pitch = document.querySelector(".demo .pitch");
    if (pitch) {
      pitch.animate(
        [
          { filter: "brightness(1)" },
          { filter: "brightness(1.55)" },
          { filter: "brightness(1)" },
        ],
        { duration: 1200 },
      );
    }
  }
  if (!context) return;
  const at = context.currentTime;
  const noise = context.createBuffer(
    1,
    context.sampleRate * 2,
    context.sampleRate,
  );
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const src = context.createBufferSource();
  src.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 680;
  filter.frequency.exponentialRampToValueAtTime(1400, at + 0.4);
  filter.frequency.exponentialRampToValueAtTime(600, at + 1.8);
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(
    Math.min(0.18, 0.07 + strength * 0.01),
    at + 0.23,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.95);
  src.connect(filter).connect(gain).connect(context.destination);
  src.start();
}
