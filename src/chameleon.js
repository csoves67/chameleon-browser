
/* Chameleon: tint the toolbar to match the top of the page. */
{
  let style = null, busy = false, last = "";
  const css = (bg, fg) => `
    #navigator-toolbox, #nav-bar, #TabsToolbar, #PersonalToolbar {
      background-color: ${bg} !important; background-image: none !important;
      color: ${fg} !important; transition: background-color .35s ease !important;
    }
    #nav-bar toolbarbutton, #TabsToolbar toolbarbutton, .tab-text {
      color: ${fg} !important; fill: ${fg} !important;
    }
    .tab-background[selected] {
      background: color-mix(in srgb, ${fg} 14%, ${bg}) !important;
    }
    .urlbar-background, #urlbar-background {
      background-color: color-mix(in srgb, ${fg} 10%, ${bg}) !important;
    }
    #urlbar:not([open]), #urlbar:not([open]) .urlbar-input {
      color: ${fg} !important; fill: ${fg} !important;
    }`;
  const set = text => {
    if (!style) {
      style = document.createElementNS("http://www.w3.org/1999/xhtml", "style");
      document.documentElement.appendChild(style);
    }
    if (text !== last) style.textContent = last = text;
  };
  const tick = async () => {
    if (busy || document.hidden || !window.gBrowser?.selectedBrowser) return;
    busy = true;
    try {
      const b = gBrowser.selectedBrowser;
      const wg = b.browsingContext?.currentWindowGlobal;
      if (!wg || !["http", "https", "file"].includes(b.currentURI.scheme)) {
        set("");
        return;
      }
      const w = Math.max(1, Math.floor(b.clientWidth));
      const img = await wg.drawSnapshot(new DOMRect(0, 0, w, 6), 0.25, "white", true);
      const c = new OffscreenCanvas(img.width, img.height);
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      img.close();
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const counts = new Map();
      let best = "", max = 0;
      for (let i = 0; i < d.length; i += 4) {
        const k = `${d[i]},${d[i + 1]},${d[i + 2]}`, n = (counts.get(k) || 0) + 1;
        counts.set(k, n);
        if (n > max) { max = n; best = k; }
      }
      if (b !== gBrowser.selectedBrowser || !best) return;
      const [r, g, bl] = best.split(",").map(Number);
      set(css(`rgb(${best})`, 0.299 * r + 0.587 * g + 0.114 * bl < 140 ? "#ffffff" : "#15141a"));
    } catch (e) {
    } finally {
      busy = false;
    }
  };
  const id = setInterval(tick, 400);
  addEventListener("unload", () => clearInterval(id), { once: true });
}
