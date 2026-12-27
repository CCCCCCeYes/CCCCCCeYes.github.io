(() => {
  const mount = document.getElementById('music');
  if (!mount || mount.querySelector('#music-toggle')) return;
  const home = new URL('dusk.mp3', document.currentScript.src).href;
  const icon = d => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const play = icon('M7 4.8 19 12 7 19.2Z');
  const pause = icon('M8 5v14M16 5v14');
  const glyph = (path, label) => `${icon(path)}<span class="fp-tip" aria-hidden="true">${label}</span>`;
  mount.innerHTML = `
    <button type="button" id="music-toggle" class="fp-icon" aria-label="音乐播放器" aria-expanded="false" aria-controls="music-panel">
      ${glyph('M9 17.5V6l11-2.5v11.6M9 9.5 20 7M9 17.5a3.1 2.6 -18 1 1-6 1.6 3.1 2.6 -18 1 1 6-1.6M20 15a3.1 2.6 -18 1 1-6 1.6 3.1 2.6 -18 1 1 6-1.6','音乐播放器')}
    </button>
    <div id="music-panel" role="region" aria-label="音乐播放器" hidden>
      <div class="fp-row">
        <button type="button" id="music-play" class="fp-icon" aria-label="播放">${play}<span class="fp-tip" aria-hidden="true">播放</span></button>
        <div class="fp-name">
          <strong id="music-track" aria-live="polite">日暮</strong>
          <span id="music-source">本站原创</span>
        </div>
        <button type="button" class="fp-icon" id="music-close" aria-label="停止并关闭">${glyph('M6 6l12 12M18 6 6 18','停止并关闭')}</button>
      </div>
      <audio preload="none"></audio>
      <input id="music-seek" type="range" min="0" max="1" step="0.1" value="0" aria-label="播放进度" disabled>
      <div class="fp-row fp-time"><span id="music-elapsed">0:00</span><span id="music-total">–:––</span></div>
      <p id="music-error" role="alert" hidden></p>
      <div class="fp-row fp-options">
        <button type="button" id="music-choose">${icon('M3 18V6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 10h18')}选择本地音频</button>
        <input type="file" accept="audio/*" hidden>
        <button type="button" id="music-reset" hidden>切回《日暮》</button>
      </div>
      <p class="fp-hint">文件只在本机播放，不会上传。</p>
      <div class="fp-row fp-list">
        <button type="button" id="music-load" aria-expanded="false" aria-controls="music-remote">载入网易云歌单</button>
        <a href="https://music.163.com/playlist?id=7632582120" target="_blank" rel="noopener noreferrer">官网打开${icon('M6 18 18 6M7 6h11v11')}</a>
      </div>
      <div id="music-remote" hidden>
        <p class="fp-hint">若歌单空白或无法播放，请在网易云音乐官网打开。</p>
      </div>
    </div>`;
  const get = id => mount.querySelector('#music-' + id);
  const audio = mount.querySelector('audio');
  const file = mount.querySelector('input[type=file]');
  const toggle = get('toggle'), panel = get('panel'), playButton = get('play');
  const seek = get('seek'), remote = get('remote'), load = get('load'), error = get('error');
  let localURL = '', generation = 0;

  function showError(message) {
    error.textContent = message;
    error.hidden = !message;
  }
  function format(seconds) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }
  function progress() {
    const known = Number.isFinite(audio.duration) && audio.duration > 0;
    seek.disabled = !known;
    seek.max = known ? audio.duration : 1;
    seek.value = audio.currentTime;
    get('elapsed').textContent = format(audio.currentTime);
    get('total').textContent = known ? format(audio.duration) : '–:––';
    seek.setAttribute('aria-valuetext', format(audio.currentTime));
  }
  function update() {
    const playing = !audio.paused;
    const label = playing ? '暂停' : '播放';
    playButton.setAttribute('aria-label', label);
    playButton.innerHTML = (playing ? pause : play) + `<span class="fp-tip" aria-hidden="true">${label}</span>`;
    toggle.classList.toggle('fp-active', playing || !remote.hidden);
  }
  function playlist(open) {
    if (open === !remote.hidden) return;
    remote.hidden = !open;
    load.setAttribute('aria-expanded', String(open));
    load.textContent = open ? '关闭网易云歌单' : '载入网易云歌单';
    if (open) {
      audio.pause();
      const frame = document.createElement('iframe');
      frame.title = '网易云音乐歌单';
      frame.referrerPolicy = 'no-referrer';
      frame.src = 'https://music.163.com/outchain/player?type=0&id=7632582120&auto=0&height=240';
      remote.append(frame);
    } else {
      remote.querySelector('iframe')?.remove();
    }
    update();
  }
  function select(track) {
    generation++;
    playlist(false);
    audio.pause();
    if (localURL) URL.revokeObjectURL(localURL);
    localURL = track ? URL.createObjectURL(track) : '';
    audio.src = localURL || home;
    get('track').textContent = track ? track.name : '日暮';
    get('source').textContent = track ? '本地音频' : '本站原创';
    get('reset').hidden = !track;
    showError('');
    progress();
  }
  function failed() {
    showError(localURL ? '无法播放这个文件。请换一个音频文件，或切回《日暮》。'
      : '《日暮》加载失败。请重试播放，或选择本地音频。');
    update();
  }
  audio.src = home;
  for (const event of ['timeupdate', 'durationchange', 'emptied']) audio.addEventListener(event, progress);
  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, update);
  audio.addEventListener('error', failed);
  audio.addEventListener('playing', () => showError(''));
  seek.oninput = () => { audio.currentTime = Number(seek.value); };
  playButton.onclick = async () => {
    if (!audio.paused) return audio.pause();
    playlist(false);
    if (audio.error) audio.load();
    const current = generation;
    try { await audio.play(); }
    catch (e) { if (current === generation && e.name !== 'AbortError') failed(); }
  };
  get('choose').onclick = () => file.click();
  file.onchange = () => {
    if (file.files.length) select(file.files[0]);
    file.value = '';
  };
  get('reset').onclick = () => { select(null); playButton.focus(); };
  load.onclick = () => playlist(remote.hidden);

  // The top layer keeps the controls usable inside sticky, blurred or clipped headers.
  if (panel.showPopover) panel.popover = 'manual';
  function position() {
    if (panel.hidden) return;
    const anchor = toggle.getBoundingClientRect();
    const top = Math.max(8, anchor.bottom + 9);
    const left = Math.max(10, Math.min(anchor.right - panel.offsetWidth,
      document.documentElement.clientWidth - panel.offsetWidth - 10));
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
    panel.style.maxHeight = Math.max(64, innerHeight - top - 10) + 'px';
  }
  function expand(open) {
    if (open === !panel.hidden) return;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      panel.hidden = false;
      panel.showPopover?.();
      position();
    } else {
      const restoreFocus = panel.contains(document.activeElement);
      panel.hidePopover?.();
      panel.hidden = true;
      if (restoreFocus) toggle.focus({preventScroll: true});
    }
  }
  toggle.onclick = () => expand(panel.hidden);
  get('close').onclick = () => {
    audio.pause();
    if (audio.readyState) audio.currentTime = 0;
    playlist(false);
    expand(false);
  };
  document.addEventListener('pointerdown', e => {
    if (!mount.contains(e.target)) expand(false);
  });
  document.addEventListener('focusin', e => {
    if (!mount.contains(e.target)) expand(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!panel.hidden) {
      expand(false);
      toggle.focus({preventScroll: true});
    }
    if (toggle.matches(':hover, :focus')) toggle.classList.add('fp-dismissed');
  });
  for (const event of ['blur', 'pointerleave', 'click']) {
    toggle.addEventListener(event, () => toggle.classList.remove('fp-dismissed'));
  }
  window.addEventListener('resize', position);
})();
