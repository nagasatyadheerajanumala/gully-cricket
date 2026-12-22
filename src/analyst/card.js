// Export only the visible recap. No account metadata, messages or video frames.
export function saveRecap({ fixture, state, clips, title }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 850 + clips.length * 158;
  const ctx = canvas.getContext("2d");
  const ink = "#102427",
    lime = "#c5f663",
    paper = "#f5f6e9",
    muted = "#b1cbc6";
  function text(line, x, y, size, color = paper, width = 928, weight = 600) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px system-ui";
    ctx.fillText(line, x, y, width);
  }
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#244348";
  ctx.lineWidth = 3;
  for (let r = 90; r <= 660; r += 60) {
    ctx.beginPath();
    ctx.arc(1030, 62, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  text("gully", 70, 92, 58, lime);
  text("MY MATCH RECAP", 676, 83, 28, muted, 340);
  text(fixture.title, 70, 184, 46);
  text(state.source, 70, 286, 72, lime);
  text(state.pressure, 70, 346, 34);
  const series = state.history,
    max = Math.max(1, ...series.map((o) => o.runs));
  const step = 920 / Math.max(series.length, 6);
  series.forEach((o, i) => {
    const h = (120 * o.runs) / max;
    ctx.fillStyle = o.wickets ? "#ff9e8b" : "#77c9ba";
    ctx.fillRect(72 + step * i, 510 - h, step - 9, Math.max(h, 3));
    text(o.runs, 72 + step * i, 500 - h, 21, paper, step - 8);
  });
  text("RUNS PER COMPLETED OVER   /   CORAL = WICKET", 70, 554, 22, muted);
  let line = "",
    y = 616;
  for (const word of title.split(" ")) {
    ctx.font = "500 27px system-ui";
    if (ctx.measureText(line + " " + word).width > 922) {
      text(line, 70, y, 27, paper, 930, 500);
      line = "";
      y += 36;
    }
    line += word + " ";
  }
  text(line, 70, y, 27, paper, 930, 500);
  const start = Math.max(738, y + 62);
  if (start > 740) {
    // Preserve long summaries by expanding the surface without scaling the artwork.
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext("2d").drawImage(canvas, 0, 0);
    canvas.height += start - 738;
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(copy, 0, 0);
  }
  clips.forEach((c, i) => {
    const at = start + i * 158;
    ctx.fillStyle = "#335154";
    ctx.fillRect(70, at, 930, 2);
    text(c.title, 70, at + 52, 32, lime, 320);
    text(c.source, 412, at + 52, 28, muted, 575);
    text(c.body, 70, at + 109, 34);
  });
  text(
    fixture.id === "local"
      ? "Gully Cricket    /    Imported scorebook"
      : "Gully Cricket  /  Cricsheet.org " +
          (fixture.video ? "1496937" : "1415755") +
          " adapted  /  CC BY 4.0",
    70,
    canvas.height - 46,
    23,
    muted,
  );
  const link = document.createElement("a");
  link.download = "gully-recap.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
