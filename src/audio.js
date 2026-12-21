(() => {
  'use strict';
  let level = NORMAL_VOLUME;
  let context;
  let gain;
  let lastIssue = '';
  let port;
  let stopped = false;
  const routed = new WeakSet();
  const failed = new WeakSet();
  const cap = createVolumeCap(report);
  const GAIN_TIME_CONSTANT_SECONDS = 0.012;
  const events = ['play', 'playing', 'loadedmetadata', 'volumechange', 'encrypted'];
  const gestures = ['pointerdown', 'keydown', 'click'];

  function report(issue) {
    if (issue === lastIssue || !port) return;
    lastIssue = issue;
    try {
      port.postMessage(issue);
    } catch {
      // Firefox can close the frame before the disconnect event arrives.
    }
  }

  function canRoute(player) {
    if (player.mediaKeys || player.srcObject || failed.has(player) || !player.currentSrc)
      return false;
    try {
      const url = new URL(player.currentSrc);
      return (
        url.origin === location.origin || url.protocol === 'data:' || player.crossOrigin != null
      );
    } catch {
      return false;
    }
  }

  // The graph is shared by all eligible players in this document.
  function ensureAudioGraph() {
    if (context) return;
    context = new AudioContext();
    gain = context.createGain();
    gain.gain.value = level / NORMAL_VOLUME;
    gain.connect(context.destination);
    context.onstatechange = () => {
      if (level !== NORMAL_VOLUME && context.state === 'running') scan();
    };
    for (const type of gestures) document.addEventListener(type, resume, true);
  }

  function apply(player) {
    if (!(player instanceof HTMLMediaElement) || stopped) return;
    if (routed.has(player)) {
      if (!canRoute(player)) report('Player source changed. Reload if silent.');
      return;
    }
    if (level === NORMAL_VOLUME) {
      cap.release(player);
      return;
    }
    if (player.paused || player.readyState === 0) {
      if (cap.has(player)) cap.apply(player, level);
      return;
    }
    if (!canRoute(player)) {
      cap.apply(player, level);
      return;
    }
    try {
      ensureAudioGraph();
      if (context.state !== 'running') {
        cap.apply(player, level);
        report('Click the page to enable audio processing.');
        resume();
        return;
      }
      context.createMediaElementSource(player).connect(gain);
      routed.add(player);
      cap.release(player);
    } catch {
      failed.add(player);
      cap.apply(player, level);
    }
  }

  function scan(retry = false) {
    report('');
    document.querySelectorAll('audio,video').forEach((player) => {
      if (retry) cap.retry(player);
      apply(player);
    });
  }

  function onMedia(e) {
    if (e.isTrusted && level !== NORMAL_VOLUME) apply(e.target);
  }

  function resume() {
    if (context?.state === 'suspended')
      context.resume().catch(() => report('Click the page to resume audio.'));
  }

  function setVolume(value) {
    if (!isVolume(value) || level === value) return;
    const wasDefault = level === NORMAL_VOLUME;
    level = value;
    if (gain)
      gain.gain.setTargetAtTime(
        value / NORMAL_VOLUME,
        context.currentTime,
        GAIN_TIME_CONSTANT_SECONDS,
      );
    if (wasDefault) {
      for (const type of events) document.addEventListener(type, onMedia, true);
    } else if (value === NORMAL_VOLUME) {
      for (const type of events) document.removeEventListener(type, onMedia, true);
    }
    scan(true);
  }

  function connect() {
    const current = browser.runtime.connect({ name: 'audio' });
    port = current;
    current.onMessage.addListener((n) => {
      if (port === current) setVolume(n);
    });
    current.onDisconnect.addListener(() => {
      if (port !== current) return;
      port = null;
      setVolume(NORMAL_VOLUME);
      stopped = true;
      for (const type of gestures) document.removeEventListener(type, resume, true);
    });
  }

  window.addEventListener('pagehide', (e) => {
    if (!e.isTrusted) return;
    const old = port;
    port = null;
    old?.disconnect();
    setVolume(NORMAL_VOLUME);
    lastIssue = '';
  });
  window.addEventListener('pageshow', (e) => {
    if (e.isTrusted && e.persisted && !stopped && !port) connect();
  });
  connect();
})();
