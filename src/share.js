import qrcode from "qrcode-generator";
const $ = (id) => document.getElementById(id);
const base = "https://nagasatyadheerajanumala.github.io/gully-cricket/";
export const marker = "🏏 My call: ";
export function standURL(room) {
  return base + "#" + room;
}

function drawQR(ctx, url, x, y, size) {
  const code = qrcode(0, "M");
  code.addData(url);
  code.make();
  const n = code.getModuleCount();
  const cell = Math.floor(size / (n + 8));
  const margin = Math.floor((size - cell * n) / 2);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "#081719";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (code.isDark(r, c))
        ctx.fillRect(x + margin + c * cell, y + margin + r * cell, cell, cell);
}

function drawCard(message, title, url) {
  const ctx = $("card").getContext("2d");
  ctx.fillStyle = "#0c2d29";
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = "#20463e";
  for (let radius = 265; radius < 1150; radius += 65) {
    ctx.beginPath();
    ctx.arc(988, 10, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = "#ff9073";
  ctx.beginPath();
  ctx.arc(969, 10, 192, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = "#ffe6bc";
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 6]);
  for (const x of [0, 16]) {
    ctx.beginPath();
    ctx.moveTo(785 + x, 0);
    ctx.quadraticCurveTo(946 + x, 26, 945 + x, 198);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  function line(text, y, size, color = "#f4f6e9", max = 920) {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px system-ui,sans-serif";
    ctx.fillText(text, 72, y, max);
  }
  line("gully cricket", 104, 54, "#c5f663");
  line(title, 221, 42);
  line(message.memory ? "MY RECAP" : "MY CALL", 303, 29, "#ffac93");
  const text = message.body.slice(marker.length);
  const segments = Array.from(
    new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text),
    (s) => s.segment,
  );
  let lines = [],
    size = 78;
  for (; size >= 24; size -= 2) {
    ctx.font = "bold " + size + "px system-ui,sans-serif";
    lines = [""];
    for (const part of segments) {
      const current = lines.at(-1);
      if (ctx.measureText(current + part).width > 920) {
        const space = current.lastIndexOf(" ");
        const split = space > current.length / 2 ? space + 1 : current.length;
        lines[lines.length - 1] = current.slice(0, split);
        lines.push(current.slice(split) + part);
      } else lines[lines.length - 1] += part;
    }
    if (lines.length * size * 1.21 <= 420) break;
  }
  lines.forEach((l, i) => line(l, 341 + size + i * size * 1.21, size));
  line(message.nick, 853, 40, "#c5f663", 640);
  line(
    message.at.toDate().toISOString().slice(0, 19).replace("T", " ") + " UTC",
    911,
    30,
    "#b0d3c4",
  );
  line("Scan to join the stand   →", 1000, 35);
  drawQR(ctx, url, 780, 787, 224);
}
export function share(room, title, message) {
  const url = standURL(room),
    card = $("card"),
    qr = $("qr");
  $("shareTitle").textContent = message
    ? message.memory
      ? "Share my recap"
      : "Share your call"
    : title;
  $("feedback").textContent = "";
  $("link").value = url;
  $("shareHelp").textContent = message
    ? "Your card includes your nickname, call, post time and a public stand invite. Results aren’t verified."
    : "Scan or send this link. Friends can join this public stand from any phone.";
  if (room === "demo")
    $("shareHelp").textContent =
      "Simulated match. This link starts a new demo.";
  else if (message?.memory)
    $("shareHelp").textContent =
      "Includes your nickname, recent activity, a personal highlight and the public room invite.";
  card.hidden = $("save").hidden = !message;
  qr.hidden = !!message;
  let file;
  if (message) {
    drawCard(message, room === "demo" ? "DEMO · " + title : title, url);
    const data = card.toDataURL("image/png");
    $("save").href = data;
    file = new File(
      [Uint8Array.from(atob(data.split(",")[1]), (c) => c.charCodeAt(0))],
      "gully-call.png",
      { type: "image/png" },
    );
  } else {
    qr.width = qr.height = 492;
    drawQR(qr.getContext("2d"), url, 0, 0, 492);
  }
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      $("feedback").textContent = "Stand link copied.";
    } catch {
      $("link").select();
      $("feedback").textContent = "Copy the selected link.";
    }
  };
  const payload = message
    ? { files: [file], title: "My Gully call" }
    : { title: "Gully Cricket", text: "Join me in " + title, url };
  $("native").hidden = !navigator.canShare?.(payload);
  $("native").onclick = async () => {
    try {
      await navigator.share(payload);
    } catch (e) {
      if (e.name !== "AbortError")
        $("feedback").textContent =
          "Sharing unavailable. Copy the link instead.";
    }
  };
  $("share").showModal();
}
$("close").onclick = () => $("share").close();
