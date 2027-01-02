// Makes a picture of the week's bird on the phone, to send on WhatsApp. Only name, bird, grade and marks are shown
import { tr, lang } from "./lang.js";
import { el, button } from "./ui.js";
import { BIRDS, hat } from "./progress.js";

const load = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

async function picture({ name, level, points, includes, certificate, birthday }) {
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d");
  const sky = pen.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, "#ffdcc6");
  sky.addColorStop(1, "#efe6ff");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, size, size);
  if (certificate) {
    pen.strokeStyle = "#e9a13b";
    pen.lineWidth = 18;
    pen.strokeRect(34, 34, size - 68, size - 68);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="-2 -2 104 104"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a4f91"/><stop offset="1" stop-color="#2aa3e8"/></linearGradient></defs><rect x="-2" y="-2" width="104" height="104" rx="25" fill="url(#g)"/>${BIRDS[level][2]}${birthday ? hat(level) : ""}</svg>`;
  const art = await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  try { await document.fonts.load('800 60px "Nunito"'); await document.fonts.load('700 60px "Manjari"', "ചിറക്"); } catch { /* the phone's font is used */ }
  pen.textAlign = "center";
  pen.fillStyle = "#2e2a55";
  const write = (text, y, px, weight = 700) => {
    pen.font = `${weight} ${px}px "Nunito", "Manjari", sans-serif`;
    pen.fillText(text, size / 2, y, size - 120);
  };
  write(certificate ? tr("🏅 Chiraku certificate") : "Chiraku ചിറക്", 130, 56, 800);
  write(birthday ? tr("🎉 Happy birthday, {name}!", { name }) : name, 220, 76, 800);
  pen.drawImage(art, (size - 500) / 2, 265, 500, 500);
  write(tr(BIRDS[level][1]), 845, 64, 800);
  write(tr("This week: {n} marks", { n: points }), 915, 44);
  if (includes) write(tr("Includes: {list}", { list: includes }), 975, 34);
  write(tr("Grow a little, fly higher"), 1035, 34);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export async function openShare(host, info) {
  const blob = await picture(info);
  const file = new File([blob], "chiraku.png", { type: "image/png" });
  const text = [
    info.birthday ? tr("🎉 Happy birthday, {name}!", { name: info.name }) : "",
    tr(info.certificate ? "🏅 {name} reached the Chiraku bird!" : "🐦 {name}'s week in Chiraku", { name: info.name }),
    tr(BIRDS[info.level][1]) + ": " + tr("{n} marks", { n: info.points }),
    info.includes ? tr("Includes: {list}", { list: info.includes }) : "",
    tr("Grow a little, fly higher")
  ].filter(Boolean).join("\n");

  const shade = el("div", "", "shade");
  const box = el("div", "", "card sheet center");
  const url = URL.createObjectURL(blob);
  const image = el("img", "", "photo");
  image.src = url;
  image.alt = text;
  const status = el("p", "");
  status.setAttribute("role", "status");
  const close = () => { URL.revokeObjectURL(url); shade.remove(); };
  box.append(image);
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    box.append(button(tr("📤 Send (WhatsApp)"), () => navigator.share({ files: [file], text })
      .catch((e) => { if (e.name !== "AbortError") status.textContent = tr("Sharing did not work. Save the picture and attach it in WhatsApp."); })));
  } else {
    const chat = el("a", tr("Open WhatsApp with the words"), "linkButton");
    chat.href = "https://wa.me/?text=" + encodeURIComponent(text);
    chat.target = "_blank";
    chat.rel = "noopener";
    box.append(el("p", tr("Save the picture and attach it in WhatsApp.")), chat);
  }
  const save = el("a", tr("Save picture"), "linkButton");
  save.href = url;
  save.download = "chiraku.png";
  box.append(save, status, button(tr("Close"), close, "plain"));
  shade.append(box);
  host.append(shade);
}
