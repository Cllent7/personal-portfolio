const printButton = document.querySelector("[data-print]");
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener("click", () => window.print());

  // Printed links must still work when the page is previewed locally.
  const base = document.querySelector('link[rel="canonical"]').href;
  const links = [...document.querySelectorAll('.sheet a[href^="./"]')].map(a => [a, a.getAttribute("href")]);
  window.addEventListener("beforeprint", () => {
    for (const [link, path] of links) link.href = new URL(path, base);
  });
  window.addEventListener("afterprint", () => {
    for (const [link, path] of links) link.setAttribute("href", path);
  });
}

function showVideoLinks(trigger, message) {
  const container = trigger.closest(".clip");
  const note = document.createElement("p");
  note.textContent = message;
  const gallery = document.createElement("a");
  gallery.className = "button";
  gallery.href = "#gallery";
  gallery.textContent = "查看实机截图 ↓";
  const original = document.createElement("a");
  original.className = "text-link";
  original.href = trigger.href;
  original.textContent = "打开原片（" + trigger.dataset.codec + "）↗";
  original.target = "_blank";
  original.rel = "noopener noreferrer";
  container.classList.add("actions");
  container.replaceChildren(note, gallery, original);
}

for (const trigger of document.querySelectorAll(".clip-trigger")) {
  const video = document.createElement("video");
  if (trigger.dataset.codec === "HEVC" && !video.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"')) {
    showVideoLinks(trigger, "当前浏览器不支持 HEVC 视频，可查看截图或用支持 HEVC 的播放器打开原片。");
    continue;
  }
  trigger.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    video.setAttribute("aria-label", "实机演示视频");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.poster = trigger.dataset.poster;
    const fallback = document.createElement("a");
    fallback.href = trigger.href;
    fallback.className = "text-link";
    fallback.textContent = "在新页面打开视频";
    fallback.target = "_blank";
    fallback.rel = "noopener";
    function unavailable() {
      video.pause();
      showVideoLinks(trigger, "无法播放视频画面，请查看截图或单独打开原片。");
      video.removeAttribute("src");
      video.load();
    }
    video.addEventListener("error", unavailable, { once: true });
    // Some browsers accept the MP4 but decode only its audio track.
    video.addEventListener("loadeddata", () => {
      if (!video.videoWidth) unavailable();
    }, { once: true });
    trigger.hidden = true;
    trigger.after(video, fallback);
    video.src = trigger.href;
    video.focus();
    video.play().catch(() => {});
  });
}

const dialog = document.querySelector(".gallery-dialog");
if (dialog && typeof dialog.showModal === "function") {
  const image = document.createElement("img");
  for (const link of document.querySelectorAll(".gallery-grid a")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.alt = link.querySelector("img").alt;
      image.src = link.href;
      dialog.append(image);
      dialog.showModal();
    });
  }
  dialog.addEventListener("close", () => image.remove());
}
