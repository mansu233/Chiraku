// "Install app" button
const button = document.getElementById("install");
const help = document.getElementById("installHelp");
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let offer = null;

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

button.hidden = !!installed;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  offer = event;
});

button.onclick = async () => {
  if (offer) {
    offer.prompt();
    const { outcome } = await offer.userChoice;
    offer = null;
    if (outcome === "accepted") button.hidden = help.hidden = true;
    return;
  }
  help.hidden = false;
  help.textContent = /iphone|ipad/i.test(navigator.userAgent)
    ? "In Safari, tap Share, then Add to Home Screen."
    : "In Chrome, tap the ⋮ menu, then Add to Home screen or Install app. It may already be installed.";
};

window.addEventListener("appinstalled", () => { button.hidden = help.hidden = true; });
