import { escapeHTML as esc, afterDays } from './demo-shared.js';

// Original identity, photography and desktop artwork: taylordrew4u.com.
// Shows, tickets, drafts and scores are isolated samples. No remote calls.
const pages = [
  ['home', 'Home', 'monitor', 'HOME.HTM'],
  ['about', 'About', 'page', 'ABOUT.TXT'],
  ['shows', 'Shows', 'folder', 'SHOWS'],
  ['photos', 'Photos', 'folder', 'PHOTOS'],
  ['play', 'Play', 'joystick', 'PLAY.EXE'],
  ['contact', 'Contact', 'envelope', 'MAIL'],
];
const photos = [
  { file: 'taylor-portrait.webp', title: 'The solitary club', alt: 'Original portrait of Taylor Drew in a white shirt and blue overalls, framed with the caption President of the Solitary Club.' },
  { file: 'taylor-onstage.webp', title: 'On stage', alt: 'Taylor Drew holding a microphone while performing stand-up.' },
  { file: 'taylor-photo-1.jpg', title: 'Black and white portrait', alt: 'Original black and white portrait of Taylor Drew with short blonde hair and tattooed arms crossed over her shoulders.' },
  { file: 'taylor-photo-2.jpg', title: 'Portrait', alt: 'Original color portrait of Taylor Drew in a white top, with short blonde hair and a silver necklace.' },
];
const sampleDraft = () => ({ name: 'Alex Example', subject: 'Sample booking inquiry', message: 'Hi Taylor, I’m exploring a sample comedy booking for an event. This is a portfolio demonstration.' });
const dateLabel = value => new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const lcd = value => String(Math.max(0, Math.min(999, Number(value) || 0))).padStart(3, '0');

function mount(root, context) {
  const storage = context.store(() => ({
    view: 'home',
    selectedShow: '',
    ticket: null,
    draft: sampleDraft(),
    preview: false,
    best: 0,
    scores: [{ name: 'DEM', score: 12 }, { name: 'MIC', score: 8 }, { name: 'SET', score: 5 }],
    shows: [
      { id: 'showcase', title: 'Sample Friday showcase', venue: 'Example Comedy Room', date: afterDays(7), time: '8:00 PM', description: 'A fictional stand-up showcase to try the show listing and ticket flow.' },
      { id: 'late-set', title: 'Sample late-night set', venue: 'Demo Stage', date: afterDays(14), time: '9:30 PM', description: 'A fictional late set with sample ticket choices.' },
      { id: 'weekend', title: 'Sample weekend comedy', venue: 'Example Club', date: afterDays(21), time: '7:00 PM', description: 'A fictional weekend show for exploring this website demo.' },
    ],
  }));
  const state = storage.load();
  if (!pages.some(([key]) => key === state.view)) state.view = 'home';
  let windowOpen = true;
  let maximized = false;
  let menuOpen = false;
  let photoIndex = 0;
  let photoTrigger = null;
  let clockTimer = null;
  let spawnTimer = null;
  let disposed = false;
  const game = { status: 'idle', score: 0, remaining: 30000, endAt: 0, active: -1, last: -1, shushed: -1, line: 'Press Start when you are ready.' };
  const asset = name => `${context.assetsBase}demos/comedy/${name}`;
  const save = () => storage.save(state);
  const icon = name => `<img class="cd-icon" src="${esc(asset(`${name}.svg`))}" alt="" width="32" height="32">`;
  const pageButtons = (shortcuts = false) => pages.map(([key, label, art]) => `<button type="button" data-cd-view="${key}"${state.view === key ? ' aria-current="page"' : ''}>${shortcuts ? icon(art) : ''}<span>${label}</span></button>`).join('');
  const goButton = (view, label) => `<button type="button" data-cd-view="${view}">${label}</button>`;
  const heading = (text, kicker = '') => `${kicker ? `<p class="cd-eyebrow">${kicker}</p>` : ''}<h2 class="cd-heading" data-cd-heading tabindex="-1">${text}</h2>`;
  const photoButton = (index, className = '') => `<button type="button" class="cd-photo-button ${className}" data-cd-photo="${index}" aria-label="Open photo: ${esc(photos[index].title)}"><img src="${esc(asset(photos[index].file))}" alt="${esc(photos[index].alt)}" decoding="async"><span>Open photo</span></button>`;

  function home() {
    return `<div class="cd-home-grid"><div>${heading('Taylor<br>Drew', 'Stand-up comedian')}<p class="cd-lead">New York City. Comedy Store, New York Comedy Club, The Stand.</p><div class="cd-actions">${goButton('shows', 'See sample shows')}${goButton('about', 'About Taylor')}</div><section class="cd-assistant"><h3>T.A.Y.L.O.R. Assistant</h3><p>Hi, Taylor’s visitor.<br>I know too much. What do you need?</p><div class="cd-assistant-actions">${goButton('about', 'Who is Taylor?')}${goButton('play', 'Play the game')}${goButton('contact', 'Try a booking message')}</div></section></div><figure class="cd-photo-window"><figcaption>taylor-drew.webp — preview</figcaption>${photoButton(0)}<span class="cd-photo-file">Original website photo</span></figure></div>`;
  }

  function about() {
    return `${heading('Taylor Drew', 'About')}<div class="cd-about-grid"><div class="cd-prose"><p>Taylor Drew is a stand-up comedian based in New York City. She has performed at the Comedy Store in Los Angeles, New York Comedy Club and The Stand, and works clubs across the city.</p><p>She created and hosts Pins &amp; Needles Comedy, a New York stand-up show, and judges League of Comics.</p><h3>Selected credits</h3><ul><li>The Comedy Store — Los Angeles</li><li>New York Comedy Club — New York</li><li>The Stand — New York</li><li>Pins &amp; Needles Comedy — creator and host</li></ul><details><summary>How do I explore this website?</summary><p>Browse photos, try the sample shows, play the game or preview a booking message. The original photos and website design are Taylor’s; event dates and ticket actions here are fictional.</p></details><div class="cd-actions">${goButton('photos', 'Open photo album')}${goButton('contact', 'Try a booking message')}</div></div>${photoButton(1, 'cd-about-photo')}</div>`;
  }

  function shows() {
    const selected = state.shows.find(show => show.id === state.selectedShow);
    if (!selected) return `${heading('Shows &amp; tickets', 'Sample calendar')}<p class="cd-note">These fictional dates let you try the website. They are not Taylor’s announced shows.</p><div class="cd-show-list">${state.shows.map(show => `<article class="cd-show" data-cd-show-id="${esc(show.id)}"><time datetime="${esc(show.date)}">${dateLabel(show.date)}<span>${esc(show.time)}</span></time><div><h3>${esc(show.title)}</h3><p>${esc(show.venue)}</p></div><button type="button" data-cd-show="${esc(show.id)}">Preview tickets</button></article>`).join('')}</div>`;
    const ticket = state.ticket?.showId === selected.id ? state.ticket : null;
    return `${heading(esc(selected.title), 'Sample show')}<p class="cd-lead">${dateLabel(selected.date)} · ${esc(selected.time)}<br>${esc(selected.venue)}</p><p>${esc(selected.description)}</p>${ticket ? `<section class="cd-message-card"><h3>Sample ticket created.</h3><p role="status">${ticket.quantity} sample ${ticket.quantity === 1 ? 'ticket' : 'tickets'}. No payment, reservation or email was created.</p><p class="cd-ticket-ref">DEMO · ${esc(selected.id.toUpperCase())}</p><button type="button" data-cd-cancel-ticket>Cancel sample ticket</button></section>` : `<form class="cd-form cd-message-card" data-cd-form="ticket" aria-label="Sample ticket request"><label>Sample tickets<select name="quantity" aria-label="Sample tickets">${[1, 2, 3, 4].map(number => `<option value="${number}">${number}</option>`).join('')}</select></label><button type="submit">Create sample ticket</button><p class="cd-note">Try it without payment or personal details.</p></form>`}<div class="cd-actions"><button type="button" data-cd-back-shows>Back to sample shows</button></div>`;
  }

  function gallery() {
    return `${heading('Photos', 'Photo album')}<p>Original photos from Taylor’s website. Open any photo to browse the album.</p><div class="cd-photo-grid">${photos.map((photo, index) => `<figure>${photoButton(index)}<figcaption>${esc(photo.title)}</figcaption></figure>`).join('')}</div>`;
  }

  function scoreRows() {
    return state.scores.slice(0, 5).map((row, index) => `<li><span>${index + 1}.</span><strong>${esc(row.name)}</strong><span>${lcd(row.score)}</span></li>`).join('');
  }

  function play() {
    return `${heading('Shush the heckler', 'For no reason')}<p>Hecklers pop up in the crowd. Click them before they get a word in. Thirty seconds, one mic.</p><div class="cd-game-layout"><section class="cd-game" aria-label="Shush the heckler game"><div class="cd-game-stats"><span>Shushed<strong class="cd-lcd" data-cd-score aria-label="Hecklers shushed">${lcd(game.score)}</strong></span><span>Seconds<strong class="cd-lcd" data-cd-time aria-label="Seconds remaining">${lcd(Math.ceil(game.remaining / 1000))}</strong></span><span>Your best<strong class="cd-lcd" data-cd-best aria-label="Your best score">${lcd(state.best)}</strong></span></div><div class="cd-crowd" role="group" aria-label="The crowd">${Array.from({ length: 12 }, (_, index) => `<button type="button" class="cd-seat" data-cd-seat="${index}" aria-label="Seat ${index + 1} — quiet"><span class="cd-seat-number">${index + 1}</span><span data-cd-seat-word>Quiet</span></button>`).join('')}</div><p class="cd-game-line" data-cd-game-line role="status">${esc(game.line)}</p><div class="cd-actions"><button type="button" data-cd-game-start>${game.status === 'idle' ? 'Start the set' : 'Restart set'}</button><button type="button" data-cd-game-pause${['running', 'paused'].includes(game.status) ? '' : ' disabled'}>${game.status === 'paused' ? 'Resume set' : 'Pause set'}</button></div><p class="cd-note">Keyboard: Tab or arrow keys to choose a seat; Enter or Space to shush. Pause whenever you need.</p></section><aside class="cd-scoreboard"><h3>High scores</h3><ol data-cd-scores>${scoreRows()}</ol><p class="cd-note">Sample board. Completed sets appear as YOU and stay in this tab.</p></aside></div>`;
  }

  function contact() {
    const draft = state.draft;
    return `${heading('New message', 'Contact')}<p>Try a booking message with sample details.</p>${state.preview ? `<section class="cd-message-card" data-cd-message-preview><h3>Message preview</h3><p role="status">Saved only in this demo tab. No message was sent.</p><dl class="cd-message-fields"><div><dt>To</dt><dd>Taylor Drew (demo)</dd></div><div><dt>From</dt><dd>${esc(draft.name || 'Demo visitor')}</dd></div><div><dt>Subject</dt><dd>${esc(draft.subject)}</dd></div></dl><p class="cd-message-body">${esc(draft.message)}</p><button type="button" data-cd-edit-draft>Edit draft</button></section>` : `<form class="cd-form" data-cd-form="message" aria-label="Sample booking message"><p class="cd-to">To: <strong>Taylor Drew (demo)</strong></p><label>Sample name (optional)<input name="name" aria-label="Sample name (optional)" maxlength="80" autocomplete="off" value="${esc(draft.name)}"></label><label>Subject<input name="subject" aria-label="Subject" required maxlength="140" autocomplete="off" value="${esc(draft.subject)}"></label><label>Message<textarea name="message" aria-label="Message" required maxlength="2000" rows="5">${esc(draft.message)}</textarea></label><div class="cd-actions"><button type="submit">Preview message</button><button type="button" data-cd-reset-draft>Reset sample message</button></div><p class="cd-note">No email address or phone number is needed. This creates a local preview.</p></form>`}`;
  }

  function render(focus = false) {
    menuOpen = false;
    const page = pages.find(([key]) => key === state.view) || pages[0];
    const content = { home, about, shows, photos: gallery, play, contact }[state.view]();
    root.innerHTML = `<div class="comedy-demo" data-cd-page="${state.view}"><div class="cd-desktop"><nav class="cd-shortcuts" aria-label="Desktop shortcuts">${pageButtons(true)}</nav><div class="cd-window-area"><section class="cd-window${maximized ? ' is-maximized' : ''}" aria-label="Taylor Drew website window"${windowOpen ? '' : ' hidden'}><header class="cd-titlebar"><span class="cd-window-title">${icon(page[2])}<span>TAYLOR DREW — ${page[1].toLowerCase()}</span></span><div class="cd-window-buttons"><button type="button" data-cd-window="minimize" aria-label="Minimize website window">_</button><button type="button" data-cd-window="maximize" aria-label="${maximized ? 'Restore window size' : 'Maximize website window'}" aria-pressed="${maximized}">□</button><button type="button" data-cd-window="close" class="cd-close" aria-label="Close website window">×</button></div></header><div class="cd-window-body"><nav class="cd-sidebar" aria-label="Website sections"><span class="cd-nav-label">navigate</span>${pageButtons()}<span class="cd-sidebar-place">New York City</span></nav><section class="cd-document" aria-label="${esc(page[1])}">${content}</section></div><footer class="cd-statusbar"><span>C:\\TAYLOR\\${page[3]}</span><span>ready</span></footer></section><section class="cd-window-rest"${windowOpen ? ' hidden' : ''}><h2>Window closed</h2><p>Choose a desktop shortcut or open the window again.</p><button type="button" data-cd-window="restore">Open website window</button></section></div></div><nav class="cd-startmenu" id="cd-startmenu" aria-label="Start menu" hidden><p>TAYLOR DREW</p>${pageButtons(true)}</nav><footer class="cd-taskbar"><button type="button" class="cd-start" data-cd-start aria-expanded="false" aria-controls="cd-startmenu">start</button><button type="button" class="cd-task" data-cd-window="restore">${icon(page[2])}<span>${windowOpen ? 'TAYLOR DREW' : 'Restore website'}</span></button><span class="cd-taskbar-note">Comedy OS</span></footer><dialog class="cd-photo-dialog" aria-labelledby="cd-photo-title"><header class="cd-titlebar"><h2 id="cd-photo-title">Photo viewer</h2><button type="button" data-cd-close-photo class="cd-close" aria-label="Close photo viewer">×</button></header><div class="cd-photo-stage" data-cd-photo-stage><img data-cd-viewer-image src="${esc(asset(photos[0].file))}" alt="${esc(photos[0].alt)}"></div><div class="cd-photo-toolbar"><button type="button" data-cd-photo-prev>Previous photo</button><span data-cd-photo-count aria-live="polite"></span><button type="button" data-cd-photo-next>Next photo</button></div><div class="cd-photo-caption"><p data-cd-photo-caption></p><button type="button" data-cd-photo-zoom aria-pressed="false">Zoom in</button><p class="cd-note">Arrow keys browse. Escape closes.</p></div></dialog></div>`;
    if (state.view === 'play') paintGame();
    if (focus) root.querySelector(windowOpen ? '[data-cd-heading]' : '[data-cd-window="restore"]')?.focus({ preventScroll: true });
  }

  function setMenu(open) {
    menuOpen = open;
    root.querySelector('.cd-startmenu').hidden = !open;
    root.querySelector('[data-cd-start]').setAttribute('aria-expanded', String(open));
    if (open) root.querySelector('.cd-startmenu button')?.focus({ preventScroll: true });
  }

  function navigate(view) {
    if (!pages.some(([key]) => key === view)) return;
    if (state.view === 'play' && view !== 'play') pauseGame();
    state.view = view;
    windowOpen = true;
    save();
    render(true);
  }

  function paintPhoto() {
    const photo = photos[photoIndex];
    const image = root.querySelector('[data-cd-viewer-image]');
    image.src = asset(photo.file);
    image.alt = photo.alt;
    root.querySelector('#cd-photo-title').textContent = `${photo.title} — preview`;
    root.querySelector('[data-cd-photo-count]').textContent = `${photoIndex + 1} of ${photos.length}`;
    root.querySelector('[data-cd-photo-caption]').textContent = photo.alt;
    const stage = root.querySelector('[data-cd-photo-stage]');
    stage.dataset.zoomed = 'false';
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
    const zoom = root.querySelector('[data-cd-photo-zoom]');
    zoom.textContent = 'Zoom in';
    zoom.setAttribute('aria-pressed', 'false');
  }

  function closePhoto() {
    root.querySelector('.cd-photo-dialog')?.close();
    photoTrigger?.focus({ preventScroll: true });
  }

  function clearGameTimers() {
    clearInterval(clockTimer);
    clearTimeout(spawnTimer);
    clockTimer = null;
    spawnTimer = null;
  }

  function paintGame() {
    if (disposed || state.view !== 'play') return;
    const setText = (selector, value) => {
      const node = root.querySelector(selector);
      if (node && node.textContent !== value) node.textContent = value;
    };
    setText('[data-cd-score]', lcd(game.score));
    setText('[data-cd-time]', lcd(Math.ceil(game.remaining / 1000)));
    setText('[data-cd-best]', lcd(state.best));
    setText('[data-cd-game-line]', game.line);
    setText('[data-cd-game-start]', game.status === 'idle' ? 'Start the set' : 'Restart set');
    const pause = root.querySelector('[data-cd-game-pause]');
    if (pause) {
      pause.disabled = !['running', 'paused'].includes(game.status);
      pause.textContent = game.status === 'paused' ? 'Resume set' : 'Pause set';
    }
    root.querySelectorAll('[data-cd-seat]').forEach(seat => {
      const index = Number(seat.dataset.cdSeat);
      const active = game.status === 'running' && game.active === index;
      const shushed = game.shushed === index;
      seat.classList.toggle('is-up', active);
      seat.classList.toggle('is-shushed', shushed);
      seat.setAttribute('aria-label', active ? `Shush heckler in seat ${index + 1}` : `Seat ${index + 1} — ${shushed ? 'shushed' : 'quiet'}`);
      seat.querySelector('[data-cd-seat-word]').textContent = active ? 'Boo!' : shushed ? 'Shh.' : 'Quiet';
    });
  }

  function finishGame() {
    clearGameTimers();
    game.status = 'finished';
    game.remaining = 0;
    game.active = -1;
    game.shushed = -1;
    game.line = `Set finished. You shushed ${game.score} ${game.score === 1 ? 'heckler' : 'hecklers'}. Your score is saved in this tab.`;
    state.best = Math.max(Number(state.best) || 0, game.score);
    state.scores = [{ name: 'YOU', score: game.score }, ...state.scores].sort((a, b) => b.score - a.score).slice(0, 10);
    save();
    paintGame();
    const board = root.querySelector('[data-cd-scores]');
    if (board) board.innerHTML = scoreRows();
  }

  function spawnHeckler() {
    if (game.status !== 'running' || disposed) return;
    game.shushed = -1;
    let next = Math.floor(Math.random() * 12);
    if (next === game.last) next = (next + 1) % 12;
    game.active = next;
    game.last = next;
    paintGame();
    const pace = Math.max(700, 1400 - ((30000 - game.remaining) / 30000) * 600);
    spawnTimer = setTimeout(spawnHeckler, pace);
  }

  function runGame() {
    clearGameTimers();
    game.status = 'running';
    game.endAt = Date.now() + game.remaining;
    game.line = 'Find the orange heckler. Shush them before they move.';
    spawnHeckler();
    clockTimer = setInterval(() => {
      game.remaining = Math.max(0, game.endAt - Date.now());
      if (!game.remaining) finishGame();
      else paintGame();
    }, 100);
    paintGame();
  }

  function pauseGame() {
    if (game.status !== 'running') return;
    game.remaining = Math.max(0, game.endAt - Date.now());
    if (!game.remaining) return finishGame();
    clearGameTimers();
    game.status = 'paused';
    game.active = -1;
    game.shushed = -1;
    game.line = 'Set paused. Resume when you are ready.';
    paintGame();
  }

  function onClick(event) {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.hasAttribute('data-cd-start')) return setMenu(!menuOpen);
    if (menuOpen) setMenu(false);
    if (button.dataset.cdView) return navigate(button.dataset.cdView);
    if (button.dataset.cdWindow) {
      const action = button.dataset.cdWindow;
      if (action === 'maximize') maximized = !maximized;
      else {
        windowOpen = action === 'restore';
        if (!windowOpen) pauseGame();
      }
      render(true);
      return;
    }
    if (button.hasAttribute('data-cd-photo')) {
      photoIndex = Math.max(0, Math.min(photos.length - 1, Number(button.dataset.cdPhoto) || 0));
      photoTrigger = button;
      paintPhoto();
      root.querySelector('.cd-photo-dialog').showModal();
      return;
    }
    if (button.hasAttribute('data-cd-close-photo')) return closePhoto();
    if (button.hasAttribute('data-cd-photo-prev') || button.hasAttribute('data-cd-photo-next')) {
      photoIndex = (photoIndex + (button.hasAttribute('data-cd-photo-next') ? 1 : -1) + photos.length) % photos.length;
      paintPhoto();
      return;
    }
    if (button.hasAttribute('data-cd-photo-zoom')) {
      const stage = root.querySelector('[data-cd-photo-stage]');
      const zoom = stage.dataset.zoomed !== 'true';
      stage.dataset.zoomed = String(zoom);
      button.setAttribute('aria-pressed', String(zoom));
      button.textContent = zoom ? 'Fit photo' : 'Zoom in';
      return;
    }
    if (button.dataset.cdShow) {
      state.selectedShow = button.dataset.cdShow;
      save();
      render(true);
      return;
    }
    if (button.hasAttribute('data-cd-back-shows')) {
      state.selectedShow = '';
      save();
      render(true);
      return;
    }
    if (button.hasAttribute('data-cd-cancel-ticket')) {
      state.ticket = null;
      save();
      render(true);
      return;
    }
    if (button.hasAttribute('data-cd-edit-draft')) {
      state.preview = false;
      save();
      render(true);
      return;
    }
    if (button.hasAttribute('data-cd-reset-draft')) {
      state.draft = sampleDraft();
      save();
      render(true);
      return;
    }
    if (button.hasAttribute('data-cd-game-start')) {
      game.score = 0;
      game.remaining = 30000;
      game.shushed = -1;
      runGame();
      return;
    }
    if (button.hasAttribute('data-cd-game-pause')) {
      if (game.status === 'running') pauseGame();
      else if (game.status === 'paused') runGame();
      return;
    }
    if (button.hasAttribute('data-cd-seat')) {
      const seat = Number(button.dataset.cdSeat);
      if (game.status !== 'running' || seat !== game.active) return;
      if (Date.now() >= game.endAt) return finishGame();
      game.score += 1;
      game.shushed = seat;
      game.active = -1;
      game.line = 'Shh. Find the next heckler.';
      clearTimeout(spawnTimer);
      spawnTimer = setTimeout(spawnHeckler, 220);
      paintGame();
    }
  }

  function onSubmit(event) {
    const form = event.target;
    if (!form.dataset.cdForm) return;
    event.preventDefault();
    if (form.dataset.cdForm === 'message') {
      for (const key of ['subject', 'message']) {
        const field = form.elements.namedItem(key);
        field.setCustomValidity(field.value.trim() ? '' : `Enter a ${key} for this sample message.`);
      }
    }
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    if (form.dataset.cdForm === 'ticket') state.ticket = { showId: state.selectedShow, quantity: Math.max(1, Math.min(4, Number(data.get('quantity')) || 1)) };
    if (form.dataset.cdForm === 'message') {
      state.draft = { name: String(data.get('name') || '').trim(), subject: String(data.get('subject') || '').trim(), message: String(data.get('message') || '').trim() };
      if (!state.draft.subject || !state.draft.message) return;
      state.preview = true;
    }
    save();
    render(true);
  }

  function onInput(event) {
    const form = event.target.closest('[data-cd-form="message"]');
    if (form && ['name', 'subject', 'message'].includes(event.target.name)) {
      event.target.setCustomValidity('');
      state.draft[event.target.name] = event.target.value;
      save();
    }
  }

  function onKeyDown(event) {
    const dialog = root.querySelector('.cd-photo-dialog');
    if (dialog?.open) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePhoto();
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        photoIndex = (photoIndex + (event.key === 'ArrowRight' ? 1 : -1) + photos.length) % photos.length;
        paintPhoto();
      }
      return;
    }
    if (event.key === 'Escape' && menuOpen) {
      setMenu(false);
      root.querySelector('[data-cd-start]')?.focus();
    }
    const seat = event.target.closest('[data-cd-seat]');
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 };
    if (seat && Object.hasOwn(steps, event.key)) {
      event.preventDefault();
      const index = (Number(seat.dataset.cdSeat) + steps[event.key] + 12) % 12;
      root.querySelector(`[data-cd-seat="${index}"]`)?.focus();
    }
  }

  function onVisibility() {
    if (document.hidden) pauseGame();
  }

  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  root.addEventListener('input', onInput);
  root.addEventListener('keydown', onKeyDown);
  document.addEventListener('visibilitychange', onVisibility);
  render();
  return () => {
    disposed = true;
    clearGameTimers();
    root.removeEventListener('click', onClick);
    root.removeEventListener('submit', onSubmit);
    root.removeEventListener('input', onInput);
    root.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVisibility);
    root.querySelector('.cd-photo-dialog[open]')?.close();
  };
}

export const comedyDemos = { taylordrewwebsite: mount };
