// Small photo and short voice note, saved inside the diary entry itself
export const VOICE_SECONDS = 30;

export const isPhoto = (data) => typeof data === "string" && data.startsWith("data:image/");
export const isVoice = (data) => typeof data === "string" && data.startsWith("data:audio/");

// Makes a photo small. Re-drawing it also removes hidden details such as location.
export function shrinkPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      let size = 900, quality = 0.7, result = "";
      do {
        const scale = Math.min(1, size / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const pen = canvas.getContext("2d");
        pen.fillStyle = "#fff";
        pen.fillRect(0, 0, canvas.width, canvas.height);
        pen.drawImage(image, 0, 0, canvas.width, canvas.height);
        result = canvas.toDataURL("image/jpeg", quality);
        size *= 0.8;
        quality = Math.max(0.5, quality - 0.05);
      } while (result.length > 250000);
      resolve(result);
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("photo")); };
    image.src = url;
  });
}

// Starts recording. Returns { stop, cancel }; done(data) gets the finished recording.
export async function recordVoice(done, tick) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => stream.getTracks().forEach((track) => track.stop());
  let recorder;
  try {
    recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
  } catch (error) {
    release();
    throw error;
  }
  const parts = [];
  let cancelled = false;
  let left = VOICE_SECONDS;
  const stop = () => { if (recorder.state !== "inactive") recorder.stop(); };
  const timer = setInterval(() => { tick(--left); if (left <= 0) stop(); }, 1000);
  recorder.ondataavailable = (e) => parts.push(e.data);
  recorder.onstop = () => {
    clearInterval(timer);
    release();
    if (cancelled) return;
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.readAsDataURL(new Blob(parts, { type: recorder.mimeType.split(";")[0] || "audio/webm" }));
  };
  recorder.start();
  tick(left);
  return { stop, cancel: () => { cancelled = true; clearInterval(timer); stop(); release(); } };
}
