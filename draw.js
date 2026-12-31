// A simple drawing pad for children
import { tr } from "./lang.js";
import { el, button } from "./ui.js";

const COLOURS = ["#13314b", "#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa", "#ffffff"];

export function drawingPad(onChange = () => {}) {
  const node = el("div", "", "pad");
  const canvas = el("canvas");
  canvas.width = canvas.height = 400;
  const pen = canvas.getContext("2d");
  let colour = COLOURS[0];
  let used = false;
  let last = null;
  let touched = false;

  function clear() {
    pen.fillStyle = "#ffffff";
    pen.fillRect(0, 0, 400, 400);
    used = false;
    touched = true;
  }
  function point(e) {
    const box = canvas.getBoundingClientRect();
    return [(e.clientX - box.left) * 400 / box.width, (e.clientY - box.top) * 400 / box.height];
  }
  function line(to) {
    pen.strokeStyle = colour;
    pen.lineWidth = colour === "#ffffff" ? 28 : 7; // white works as a rubber
    pen.lineCap = pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(...last);
    pen.lineTo(...to);
    pen.stroke();
    last = to;
    if (colour !== "#ffffff") used = true;
    touched = true;
    onChange();
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = point(e);
    line(last);
  };
  canvas.onpointermove = (e) => { if (last) line(point(e)); };
  canvas.onpointerup = canvas.onpointercancel = () => { last = null; };

  const colours = el("div", "", "colours");
  COLOURS.forEach((c, i) => {
    const b = button(c === "#ffffff" ? "🧽" : "", () => {
      colour = c;
      [...colours.children].forEach((other) => other.classList.toggle("picked", other === b));
    }, i ? "" : "picked");
    b.style.background = c;
    colours.append(b);
  });
  // Puts a saved drawing back on the pad
  function load(data) {
    if (typeof data !== "string" || !data.startsWith("data:image/")) return;
    used = true;
    const image = new Image();
    image.onload = () => pen.drawImage(image, 0, 0, 400, 400);
    image.src = data;
    saved = data;
  }
  let saved = "";
  clear();
  touched = false;
  node.append(colours, canvas, button(tr("Clear drawing"), () => { clear(); onChange(); }, "plain"));
  return { node, clear, load, picture: () => (used ? (touched ? canvas.toDataURL("image/png") : saved) : "") };
}

// Shows a saved drawing, only if it really is a picture
export function picture(data) {
  if (typeof data !== "string" || !data.startsWith("data:image/")) return null;
  const image = el("img", "", "drawing");
  image.src = data;
  image.alt = tr("Drawing");
  return image;
}
