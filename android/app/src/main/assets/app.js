// Runs before the site's own scripts. Gives them what a phone's browser has and
// Android's browser view does not: media controls and the back button.
(() => {
  const send = (action, body) =>
    fetch(`/__app/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Radiohead-App": "1" },
      body: JSON.stringify(body),
    });

  // ─── Media controls ───────────────────────────────────────
  const handlers = {};
  const media = { title: "", artist: "", album: "", artwork: "", state: "none", duration: 0, position: 0 };
  let waiting = false;
  const tell = () => {
    if (waiting) return;
    waiting = true;
    queueMicrotask(() => {
      waiting = false;
      send("media", media).catch(() => {});
    });
  };
  let metadata = null;
  const session = {
    get metadata() {
      return metadata;
    },
    set metadata(value) {
      metadata = value;
      const { title = "", artist = "", album = "", artwork = [] } = value ?? {};
      const picture = artwork[0] ? new URL(artwork[0].src, location.href) : null;
      Object.assign(media, { title, artist, album, artwork: picture ? picture.pathname + picture.search : "" });
      tell();
    },
    get playbackState() {
      return media.state;
    },
    set playbackState(value) {
      media.state = value;
      tell();
    },
    setActionHandler(action, handler) {
      handlers[action] = handler;
    },
    setPositionState({ duration = 0, position = 0 } = {}) {
      Object.assign(media, { duration, position });
      tell();
    },
  };
  Object.defineProperty(navigator, "mediaSession", { value: session, configurable: true });
  window.MediaMetadata = class {
    constructor(init) {
      Object.assign(this, init);
    }
  };

  // ─── Back button ──────────────────────────────────────────
  const open = [];
  window.CloseWatcher = class extends EventTarget {
    constructor() {
      super();
      this.onclose = null;
      open.push(this);
    }
    destroy() {
      const index = open.indexOf(this);
      if (index >= 0) open.splice(index, 1);
    }
    requestClose() {
      this.close();
    }
    close() {
      if (!open.includes(this)) return;
      this.destroy();
      const event = new Event("close");
      this.onclose?.(event);
      this.dispatchEvent(event);
    }
  };

  window.RadioheadApp = {
    version: APP_VERSION,
    send,
    /** From the notification, the lock screen or headphones */
    control: (action, seekTime) => handlers[action]?.({ action, seekTime }),
    /** Closes what is open on the page. False when there is nothing to close. */
    back() {
      const last = open.at(-1);
      last?.close();
      return !!last;
    },
  };
})();
