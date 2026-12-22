import { escapeHTML as esc, uid, today, afterDays, downloadFile } from './demo-shared.js';

const clone = (value) => JSON.parse(JSON.stringify(value));
const formValues = (form) => Object.fromEntries(new FormData(form));
const dateLabel = (value) => new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const clock = (seconds) => `${Math.floor(Math.max(0, seconds) / 60).toString().padStart(2, '0')}:${Math.floor(Math.max(0, seconds) % 60).toString().padStart(2, '0')}`;
const button = (text, action, extra = '') => `<button type="button" data-action="${action}" ${extra}>${text}</button>`;

function bitbinder(root, context) {
  const storage = context.store({
    jokes: [
      { id: 'elevator', title: 'Monday elevator', text: 'The elevator has a hold button. I need one for the rest of my day.', tags: 'everyday life', hit: false },
      { id: 'speaker', title: 'Smart speaker', text: 'I bought a smart speaker. Now we both pretend to understand the question.', tags: 'technology', hit: false },
      { id: 'calendar', title: 'Calendar reminders', text: 'My calendar sends reminders so I can worry about being late in advance.', tags: 'everyday life', hit: true },
    ], setTitle: 'Friday five minutes', set: ['elevator', 'calendar'],
  });
  let state = storage.load();
  let tab = 'library';
  let current = 'elevator';
  let query = '';
  let hitsOnly = false;
  let message = '';
  const abort = new AbortController();
  const save = () => storage.save(state);
  const currentJoke = () => state.jokes.find((joke) => joke.id === current);

  function library() {
    const matches = state.jokes.filter((joke) => (!hitsOnly || joke.hit) && `${joke.title} ${joke.text} ${joke.tags}`.toLowerCase().includes(query.toLowerCase()));
    return matches.length ? matches.map((joke) => `<article class="demo-card native-joke-card">
      <button class="native-item-title" type="button" data-action="edit" data-id="${esc(joke.id)}" aria-pressed="${current === joke.id}">${esc(joke.title)}</button>
      <p>${esc(joke.text)}</p><p class="demo-muted">${esc(joke.tags || 'No tags')}${joke.hit ? ' · Favorite' : ''}</p>
      <div class="demo-actions">${button(joke.hit ? 'Remove favorite' : 'Favorite', 'favorite', `data-id="${esc(joke.id)}" aria-label="${joke.hit ? 'Remove favorite' : 'Favorite'}: ${esc(joke.title)}"`)}${button(state.set.includes(joke.id) ? 'In set list' : 'Add to set', 'add-to-set', `data-id="${esc(joke.id)}" ${state.set.includes(joke.id) ? 'disabled' : ''} aria-label="Add to set: ${esc(joke.title)}"`)}</div>
    </article>`).join('') : '<p class="demo-empty">No jokes match. Try another word or add a new joke.</p>';
  }

  function render() {
    const joke = currentJoke() || { title: '', text: '', tags: '' };
    root.innerHTML = `<div class="demo-stack native-bitbinder">
      <div class="demo-tabs" aria-label="BitBinder screens">${button('Joke library', 'library', `aria-pressed="${tab === 'library'}"`)}${button(`Set list (${state.set.length})`, 'set', `aria-pressed="${tab === 'set'}"`)}</div>
      <p class="demo-status" role="status">${esc(message)}</p>
      ${tab === 'library' ? `<div class="demo-grid">
        <section class="demo-stack" aria-label="Joke library"><div class="demo-row"><label class="native-grow">Search jokes<input name="joke-search" type="search" value="${esc(query)}" placeholder="Title, text, or tag" maxlength="120"></label>${button('New joke', 'new')}</div><label class="native-check"><input type="checkbox" name="hits-only" ${hitsOnly ? 'checked' : ''}> Favorites only</label><div class="demo-stack" data-joke-list>${library()}</div></section>
        <section class="demo-card"><h2>${currentJoke() ? 'Edit joke' : 'New joke'}</h2><form data-form="joke" class="demo-stack"><label>Joke title<input name="title" value="${esc(joke.title)}" maxlength="100" required></label><label>Joke<textarea name="text" aria-label="Joke" rows="7" maxlength="5000" required>${esc(joke.text)}</textarea></label><label>Tags<input name="tags" value="${esc(joke.tags)}" maxlength="150" placeholder="For example: family, work"></label><div class="demo-actions"><button type="submit">Save joke</button>${currentJoke() ? button('Delete joke', 'delete', `data-id="${esc(current)}"`) : ''}</div></form></section>
      </div>` : `<section class="demo-card demo-stack"><h2>Your set</h2><label>Set name<input name="set-title" value="${esc(state.setTitle)}" maxlength="100"></label>
        <ol class="native-set-list">${state.set.map((id, index) => {
          const item = state.jokes.find((entry) => entry.id === id);
          return `<li class="demo-card"><h3>${index + 1}. ${esc(item.title)}</h3><p>${esc(item.text)}</p><div class="demo-actions">${button('Move up', 'up', `data-id="${esc(id)}" aria-label="Move ${esc(item.title)} up" ${index === 0 ? 'disabled' : ''}`)}${button('Move down', 'down', `data-id="${esc(id)}" aria-label="Move ${esc(item.title)} down" ${index === state.set.length - 1 ? 'disabled' : ''}`)}${button('Remove', 'remove', `data-id="${esc(id)}" aria-label="Remove ${esc(item.title)} from set"`)}</div></li>`;
        }).join('')}</ol>${state.set.length ? button('Download set list', 'download-set') : '<p class="demo-empty">Your set is empty. Add jokes from the library.</p>'}
      </section>`}</div>`;
  }

  root.addEventListener('input', (event) => {
    if (event.target.name === 'joke-search') { query = event.target.value; root.querySelector('[data-joke-list]').innerHTML = library(); }
    if (event.target.name === 'set-title') { state.setTitle = event.target.value; save(); }
  }, { signal: abort.signal });
  root.addEventListener('change', (event) => {
    if (event.target.name === 'hits-only') { hitsOnly = event.target.checked; root.querySelector('[data-joke-list]').innerHTML = library(); }
  }, { signal: abort.signal });
  root.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = formValues(event.target);
    if (!values.title.trim() || !values.text.trim()) { message = 'Add a title and joke before saving.'; render(); return; }
    if (!currentJoke()) { current = uid(); state.jokes.push({ id: current, hit: false }); }
    Object.assign(currentJoke(), { title: values.title.trim(), text: values.text.trim(), tags: values.tags.trim() });
    message = 'Joke saved in this demo.'; save(); render();
  }, { signal: abort.signal });
  root.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action]'); if (!control) return;
    const { action, id } = control.dataset;
    if (action === 'library' || action === 'set') tab = action;
    if (action === 'new') { current = null; message = ''; }
    if (action === 'edit') { current = id; message = ''; }
    if (action === 'favorite') { const item = state.jokes.find((joke) => joke.id === id); item.hit = !item.hit; message = item.hit ? 'Added to favorites.' : 'Removed from favorites.'; }
    if (action === 'add-to-set' && !state.set.includes(id)) { state.set.push(id); message = 'Joke added to your set list.'; }
    if (action === 'delete') { state.jokes = state.jokes.filter((joke) => joke.id !== id); state.set = state.set.filter((key) => key !== id); current = state.jokes[0]?.id || null; message = 'Joke removed from this demo.'; }
    if (action === 'remove') { state.set = state.set.filter((key) => key !== id); message = 'Joke removed from the set. It is still in your library.'; }
    if (action === 'up' || action === 'down') { const at = state.set.indexOf(id), to = at + (action === 'up' ? -1 : 1); if (to >= 0 && to < state.set.length) [state.set[at], state.set[to]] = [state.set[to], state.set[at]]; message = 'Set order updated.'; }
    if (action === 'download-set') { downloadFile('bitbinder-set-list.txt', `${state.setTitle || 'My set'}\n\n${state.set.map((id, i) => { const item = state.jokes.find((joke) => joke.id === id); return `${i + 1}. ${item.title}\n${item.text}`; }).join('\n\n')}`); message = 'Set list downloaded.'; }
    save(); render();
    if (action === 'new') root.querySelector('input[name="title"]').focus();
  }, { signal: abort.signal });
  render(); return () => abort.abort();
}

function gigCalendar(root, context) {
  const storage = context.store({ gigs: [
    { id: 'show-one', title: 'Friday Night Showcase', venue: 'The Sample Room', date: afterDays(3), time: '20:00', notes: 'Bring the new five-minute set.', public: true },
    { id: 'show-two', title: 'Sunday Afternoon Comedy', venue: 'Example Theatre', date: afterDays(7), time: '16:00', notes: 'Arrive 30 minutes before the show.', public: true },
    { id: 'show-three', title: 'Writing rehearsal', venue: 'Studio 4', date: afterDays(2), time: '18:30', notes: 'Private rehearsal.', public: false },
  ] });
  let state = storage.load(), tab = 'gigs', editing = null, chosen = state.gigs[0]?.id, message = '';
  const abort = new AbortController();
  const save = () => storage.save(state);
  const sorted = () => [...state.gigs].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  function monthGrid(date) {
    const first = new Date(date.slice(0, 7) + '-01T12:00:00');
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const title = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const cells = Array.from({ length: days }, (_, i) => {
      const day = afterDays(i, date.slice(0, 7) + '-01');
      const matches = sorted().filter(gig => gig.date === day);
      if (!matches.length) return `<span>${i + 1}</span>`;
      return button(i + 1, 'jump', `data-id="${esc(matches[0].id)}" aria-label="${esc(dateLabel(day))} · ${matches.length} ${matches.length === 1 ? 'gig' : 'gigs'}"`);
    });
    return `<section class="demo-card native-month"><div class="demo-row">
      ${button('‹', 'previous-month', 'aria-label="Previous month"')}
      <strong aria-live="polite">${title}</strong>
      ${button('›', 'next-month', 'aria-label="Next month"')}</div>
      <div class="native-days">${[...'SMTWTFS'].map(d => `<strong>${d}</strong>`).join('')}
      ${'<span></span>'.repeat(first.getDay())}${cells.join('')}</div></section>`;
  }
  let month = sorted()[0]?.date || today();
  const selected = () => state.gigs.find((gig) => gig.id === chosen) || state.gigs[0];
  const icsEscape = (value) => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  function exportCalendar() {
    const events = sorted().filter((gig) => gig.public).map((gig) => ['BEGIN:VEVENT', `UID:${gig.id}@4u-digital-demo.invalid`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`, `DTSTART:${gig.date.replaceAll('-', '')}T${gig.time.replace(':', '')}00`, `SUMMARY:${icsEscape(gig.title)}`, `LOCATION:${icsEscape(gig.venue)}`, `DESCRIPTION:${icsEscape('Sample event from the My Gig Calendar browser demo. No ticket or booking.')}\n`, 'END:VEVENT'].join('\r\n'));
    downloadFile('my-gig-calendar-sample.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//4u Digital//My Gig Calendar Demo//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
  }
  function flyer(gig) {
    return `<div class="native-flyer" data-flyer><p>MY GIG CALENDAR · SAMPLE SHOW</p><h3>${esc(gig.title)}</h3><p class="native-flyer-date">${esc(dateLabel(gig.date))} · ${esc(gig.time)}</p><p>${esc(gig.venue)}</p><div class="native-flyer-rule"></div><p>Fictional event for this interactive preview.</p></div>`;
  }
  function render() {
    const item = state.gigs.find((gig) => gig.id === editing) || { title: '', venue: '', date: afterDays(1), time: '19:00', notes: '', public: true };
    root.innerHTML = `<div class="demo-stack native-gigs"><div class="demo-tabs" aria-label="Calendar screens">${button('My gigs', 'gigs', `aria-pressed="${tab === 'gigs'}"`)}${button('Fan calendar', 'fan', `aria-pressed="${tab === 'fan'}"`)}${button('Flyer studio', 'flyer', `aria-pressed="${tab === 'flyer'}"`)}</div><p class="demo-status" role="status">${esc(message)}</p>
      ${tab === 'gigs' ? `<div class="demo-grid"><section class="demo-stack">${monthGrid(month)}<div class="demo-row"><h2>Upcoming gigs</h2>${button('Add a gig', 'new')}</div>${sorted().map((gig) => `<article class="demo-card"><p class="demo-muted">${esc(dateLabel(gig.date))} · ${esc(gig.time)}</p><h3>${esc(gig.title)}</h3><p>${esc(gig.venue)}</p><p>${esc(gig.notes)}</p><p class="demo-badge">${gig.public ? 'On sample fan calendar' : 'Private'}</p><div class="demo-actions">${button('Edit', 'edit', `data-id="${esc(gig.id)}" aria-label="Edit ${esc(gig.title)}"`)}${button('Make flyer', 'make-flyer', `data-id="${esc(gig.id)}" aria-label="Make flyer for ${esc(gig.title)}"`)}${button('Delete', 'delete', `data-id="${esc(gig.id)}" aria-label="Delete ${esc(gig.title)}"`)}</div></article>`).join('') || '<p class="demo-empty">No gigs yet. Add your first sample gig.</p>'}</section>
      <section class="demo-card"><h2>${editing ? 'Edit gig' : 'Add a gig'}</h2><form class="demo-stack" data-form="gig"><label>Show name<input name="title" maxlength="100" value="${esc(item.title)}" required></label><label>Venue<input name="venue" maxlength="100" value="${esc(item.venue)}" required></label><div class="demo-grid"><label>Date<input name="date" type="date" value="${esc(item.date)}" required></label><label>Time<input name="time" type="time" value="${esc(item.time)}" required></label></div><label>Private notes<textarea name="notes" aria-label="Private notes" rows="3" maxlength="1000">${esc(item.notes)}</textarea></label><label class="native-check"><input name="public" type="checkbox" ${item.public ? 'checked' : ''}> Include on the sample fan calendar</label><button type="submit">Save gig</button></form></section></div>` : ''}
      ${tab === 'fan' ? `<section class="demo-stack"><div class="demo-row"><div><h2>Your fan calendar</h2><p class="demo-muted">Preview only. These fictional events are not published anywhere.</p></div>${button('Download calendar', 'calendar-download', `${state.gigs.some(gig => gig.public) ? '' : 'disabled'}`)}</div><div class="demo-grid">${sorted().filter((gig) => gig.public).map((gig) => `<article class="demo-card"><p class="demo-muted">${esc(dateLabel(gig.date))} · ${esc(gig.time)}</p><h3>${esc(gig.title)}</h3><p>${esc(gig.venue)}</p>${button('View show flyer', 'make-flyer', `data-id="${esc(gig.id)}" aria-label="View show flyer: ${esc(gig.title)}"`)}</article>`).join('') || '<p class="demo-empty">No public sample gigs. Turn on the fan calendar option when editing a gig.</p>'}</div></section>` : ''}
      ${tab === 'flyer' ? `<section class="demo-grid"><div class="demo-card demo-stack"><h2>Make a show flyer</h2>${state.gigs.length ? `<label>Choose a gig<select name="flyer-gig" aria-label="Choose a gig">${sorted().map((gig) => `<option value="${esc(gig.id)}" ${gig.id === selected()?.id ? 'selected' : ''}>${esc(gig.title)}</option>`).join('')}</select></label><p>The flyer uses your saved show details.</p>${button('Download flyer', 'flyer-download')}<p class="demo-muted">Downloads an SVG image you can open in a browser.</p>` : `<p class="demo-empty">Add a gig to create a flyer.</p>${button('Add a gig', 'new')}`}</div>${selected() ? flyer(selected()) : ''}</section>` : ''}</div>`;
  }
  root.addEventListener('submit', (event) => {
    event.preventDefault(); const data = formValues(event.target);
    if (!data.title.trim() || !data.venue.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) return;
    const item = { id: editing || uid(), title: data.title.trim(), venue: data.venue.trim(), date: data.date, time: data.time, notes: data.notes.trim(), public: data.public === 'on' };
    state.gigs = state.gigs.filter(gig => gig.id !== item.id); state.gigs.push(item); editing = item.id; chosen = item.id; month = item.date; message = 'Gig saved in this demo.'; save(); render();
  }, { signal: abort.signal });
  root.addEventListener('change', (event) => { if (event.target.name === 'flyer-gig') { chosen = event.target.value; render(); } }, { signal: abort.signal });
  root.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action]'); if (!control) return;
    const { action, id } = control.dataset;
    if (action === 'previous-month' || action === 'next-month') {
      const date = new Date(month.slice(0, 7) + '-01T12:00:00');
      date.setMonth(date.getMonth() + (action === 'next-month' ? 1 : -1));
      month = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-01';
      root.querySelector('.native-month').outerHTML = monthGrid(month);
      root.querySelector(`[data-action="${action}"]`).focus({ preventScroll: true });
      return;
    }
    if (action === 'jump') {
      const target = [...root.querySelectorAll('[data-action="edit"]')].find(el => el.dataset.id === id);
      target?.closest('article').scrollIntoView({ block: 'center' });
      target?.focus({ preventScroll: true });
      return;
    }
    if (['gigs', 'fan', 'flyer'].includes(action)) { tab = action; message = ''; }
    if (action === 'new') { tab = 'gigs'; editing = null; message = ''; }
    if (action === 'edit') { tab = 'gigs'; editing = id; message = ''; }
    if (action === 'make-flyer') { tab = 'flyer'; chosen = id; message = ''; }
    if (action === 'delete') { state.gigs = state.gigs.filter(gig => gig.id !== id); if (editing === id) editing = null; message = 'Gig deleted from the demo.'; save(); }
    if (action === 'calendar-download') { exportCalendar(); message = 'Sample fan calendar downloaded.'; }
    if (action === 'flyer-download' && selected()) {
      const gig = selected();
      const lines = gig.title.match(/.{1,22}(?:\s|$)|.{1,22}/g) || [gig.title];
      const venues = gig.venue.match(/.{1,32}(?:\s|$)|.{1,32}/g) || [gig.venue];
      downloadFile('my-gig-calendar-flyer.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="#151515"/><rect x="55" y="55" width="970" height="1240" fill="none" stroke="#fff" stroke-width="2"/><g fill="#fff" font-family="Arial, sans-serif"><text x="100" y="170" font-size="26">MY GIG CALENDAR · SAMPLE SHOW</text>${lines.slice(0, 5).map((line, i) => `<text x="100" y="${360 + i * 100}" font-size="${Math.min(70, Math.floor(850 / Math.max(1, line.trim().length)))}" font-weight="700">${esc(line.trim())}</text>`).join('')}<text x="100" y="950" font-size="40">${esc(dateLabel(gig.date))} · ${esc(gig.time)}</text>${venues.slice(0, 4).map((line, i) => `<text x="100" y="${1008 + i * 40}" font-size="26">${esc(line.trim())}</text>`).join('')}<text x="100" y="1190" font-size="24">Fictional event · Interactive browser preview</text></g></svg>`, 'image/svg+xml'); message = 'Flyer downloaded.';
    }
    render(); if (action === 'new' || action === 'edit') root.querySelector('input[name="title"]').focus();
  }, { signal: abort.signal });
  render(); return () => abort.abort();
}

function openMicerTimer(root, context) {
  const storage = context.store({ duration: 300, remaining: 300000, running: false, deadline: 0 });
  let state = storage.load(), message = '';
  const abort = new AbortController();
  const remaining = () => state.running ? Math.max(0, state.deadline - Date.now()) : state.remaining;
  if (state.running && remaining() <= 0) { state.running = false; state.remaining = 0; state.deadline = 0; }
  function render() {
    root.innerHTML = `<div class="demo-stack native-timer"><section class="native-timer-face" aria-label="Stage countdown"><p data-timer-state>Ready</p><output class="native-clock" aria-label="Time remaining" role="timer" aria-live="off">${clock(Math.ceil(remaining() / 1000))}</output><p data-timer-cue></p></section>
      <p class="demo-status" role="status">${esc(message)}</p><div class="demo-actions native-timer-controls">${button('Start countdown', 'start')}${button('Pause', 'pause')}${button('Restart set', 'restart')}</div>
      <section class="demo-card demo-stack"><h2>Set length</h2><form class="demo-stack" data-form="duration"><div class="demo-grid"><label>Minutes<input name="minutes" type="number" min="0" max="120" step="1" value="${Math.floor(state.duration / 60)}" required></label><label>Seconds<input name="seconds" type="number" min="0" max="59" step="1" value="${state.duration % 60}" required></label></div><button type="submit">Set duration</button></form><div class="demo-actions">${[3, 5, 7].map(minutes => button(`${minutes} minutes`, 'preset', `data-seconds="${minutes * 60}"`)).join('')}${button('10-second preview', 'preset', 'data-seconds="10"')}</div><p class="demo-muted">The final minute turns yellow. The clock stops at zero. Changing the duration restarts the set.</p></section></div>`;
    update();
  }
  function update() {
    const milliseconds = remaining();
    if (state.running && milliseconds <= 0) { state.running = false; state.remaining = 0; state.deadline = 0; message = 'Time is up.'; storage.save(state); root.querySelector('[role="status"]').textContent = message; }
    const seconds = Math.ceil(milliseconds / 1000), finalMinute = seconds > 0 && seconds <= 60;
    root.querySelector('[role="timer"]').textContent = clock(seconds);
    root.querySelector('.native-timer-face').classList.toggle('native-final-minute', finalMinute);
    root.querySelector('[data-timer-state]').textContent = seconds === 0 ? 'TIME IS UP' : state.running ? 'ON STAGE' : milliseconds < state.duration * 1000 ? 'PAUSED' : 'READY';
    root.querySelector('[data-timer-cue]').textContent = seconds === 0 ? 'Bring the set to a close.' : finalMinute ? 'Final-minute cue' : 'You have time.';
    root.querySelector('[data-action="start"]').disabled = state.running || seconds === 0;
    root.querySelector('[data-action="start"]').textContent = milliseconds < state.duration * 1000 && seconds > 0 ? 'Resume countdown' : 'Start countdown';
    root.querySelector('[data-action="pause"]').disabled = !state.running;
  }
  function reset(seconds) { state = { duration: seconds, remaining: seconds * 1000, running: false, deadline: 0 }; message = `${clock(seconds)} is ready.`; storage.save(state); render(); }
  root.addEventListener('submit', (event) => { event.preventDefault(); const data = formValues(event.target); const seconds = Number(data.minutes) * 60 + Number(data.seconds); if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 7259) { root.querySelector('[role="status"]').textContent = 'Choose a duration longer than zero.'; return; } reset(seconds); }, { signal: abort.signal });
  root.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action]'); if (!control) return;
    const { action } = control.dataset;
    if (action === 'preset') return reset(Number(control.dataset.seconds));
    if (action === 'restart') return reset(state.duration);
    if (action === 'start' && !state.running && state.remaining > 0) { state.running = true; state.deadline = Date.now() + state.remaining; message = 'Countdown started.'; }
    if (action === 'pause' && state.running) { state.remaining = remaining(); state.running = false; state.deadline = 0; message = 'Countdown paused.'; }
    storage.save(state); root.querySelector('[role="status"]').textContent = message; update();
  }, { signal: abort.signal });
  render(); const timer = setInterval(update, 100); return () => { clearInterval(timer); abort.abort(); };
}

const screenplayTypes = ['scene', 'action', 'character', 'dialogue', 'parenthetical', 'transition'];
const typeLabels = { scene: 'Scene heading', action: 'Action', character: 'Character', dialogue: 'Dialogue', parenthetical: 'Parenthetical', transition: 'Transition' };
function freeScript(root, context) {
  const storage = context.store({ title: 'The Last Train', elements: [
    { id: 'scene-one', type: 'scene', text: 'INT. STATION CAFE - NIGHT' },
    { id: 'action-one', type: 'action', text: 'A paper cup rattles on the counter. Outside, the final train waits.' },
    { id: 'character-one', type: 'character', text: 'MARA' },
    { id: 'dialogue-one', type: 'dialogue', text: 'Tell me you have a plan.' },
    { id: 'character-two', type: 'character', text: 'ELI' },
    { id: 'dialogue-two', type: 'dialogue', text: 'I have a ticket. It is almost the same thing.' },
    { id: 'scene-two', type: 'scene', text: 'EXT. PLATFORM - NIGHT' },
    { id: 'action-two', type: 'action', text: 'They run toward a door that is already closing.' },
  ] });
  let state = storage.load(), focused = false, message = '', undo = [], redo = [];
  const abort = new AbortController();
  const save = () => storage.save(state);
  const snapshot = () => { undo.push(clone(state)); if (undo.length > 60) undo.shift(); redo = []; };
  function outline() { return state.elements.filter(element => element.type === 'scene').map((element) => button(esc(element.text || 'Untitled scene'), 'scene', `data-id="${esc(element.id)}"`)).join('') || '<p class="demo-muted">Add a scene heading to build your outline.</p>'; }
  function render(focusId, position) {
    root.innerHTML = `<div class="demo-stack native-freescript ${focused ? 'native-focus-mode' : ''}"><div class="demo-row"><label class="native-grow">Screenplay title<input name="screenplay-title" maxlength="100" value="${esc(state.title)}"></label>${button(focused ? 'Show outline' : 'Focus mode', 'focus', `aria-pressed="${focused}"`)}</div><div class="demo-actions">${button('Undo', 'undo', `${undo.length ? '' : 'disabled'}`)}${button('Redo', 'redo', `${redo.length ? '' : 'disabled'}`)}${button('Download Fountain', 'fountain')}${button('Download backup', 'backup')}</div><p class="demo-status" role="status">${esc(message)}</p><div class="native-writing-layout"><aside class="demo-card native-outline"><h2>Scenes</h2><div class="demo-stack" data-scene-outline>${outline()}</div><details><summary>Paste a draft</summary><form class="demo-stack" data-form="paste"><label>Plain-text screenplay<textarea name="draft" aria-label="Plain-text screenplay" rows="8" maxlength="40000" required></textarea></label><p class="demo-muted">Replaces this sample draft. Undo brings it back.</p><button type="submit">Import text</button></form></details></aside><section class="native-script-sheet" aria-label="Screenplay editor"><p class="demo-muted native-writing-help">Enter adds a line. Tab changes its type. Shift+Enter adds a line break. Shift+Tab leaves the text field.</p><div data-script-elements>${state.elements.map((element, index) => `<article class="native-script-element native-type-${element.type}" data-element="${esc(element.id)}"><div class="native-element-toolbar"><label>Line ${index + 1} type<select name="element-type" data-id="${esc(element.id)}" aria-label="Line ${index + 1} type">${screenplayTypes.map(type => `<option value="${type}" ${element.type === type ? 'selected' : ''}>${typeLabels[type]}</option>`).join('')}</select></label>${button('Remove line', 'remove-line', `data-id="${esc(element.id)}" aria-label="Remove line ${index + 1}" ${state.elements.length === 1 ? 'disabled' : ''}`)}</div><textarea data-id="${esc(element.id)}" name="script-line" aria-label="Line ${index + 1}: ${typeLabels[element.type]}" rows="${Math.min(8, Math.max(2, Math.ceil(element.text.length / 70)))}" maxlength="6000">${esc(element.text)}</textarea></article>`).join('')}</div><div class="demo-actions"><label>Add element type<select name="new-type" aria-label="Add element type">${screenplayTypes.map(type => `<option value="${type}" ${type === 'action' ? 'selected' : ''}>${typeLabels[type]}</option>`).join('')}</select></label>${button('Add line', 'add-line')}</div></section></div></div>`;
    if (focusId) { const field = [...root.querySelectorAll('textarea[name="script-line"]')].find(item => item.dataset.id === focusId); if (field) { field.focus(); const at = position ?? field.value.length; field.setSelectionRange(at, at); } }
  }
  function exportFountain() {
    const result = [`Title: ${state.title || 'Untitled screenplay'}`, '', ''];
    state.elements.forEach((element, index) => {
      let value = element.text;
      if (element.type === 'scene') { value = /^(INT\.?|EXT\.?|I\/E|INT\/EXT)/i.test(value) ? value.toUpperCase() : `.${value}`; result.push('', value, ''); }
      else if (element.type === 'character') result.push('', value.toUpperCase());
      else if (element.type === 'dialogue') result.push(value, ...(state.elements[index + 1]?.type === 'parenthetical' ? [] : ['']));
      else if (element.type === 'parenthetical') result.push(value.startsWith('(') ? value : `(${value})`);
      else if (element.type === 'transition') result.push('', `> ${value.toUpperCase()}`, '');
      else result.push('', value, '');
    });
    downloadFile('freescript-sample.fountain', result.join('\n').replace(/\n{4,}/g, '\n\n\n'), 'text/plain');
  }
  root.addEventListener('input', (event) => {
    if (event.target.name === 'screenplay-title') { snapshot(); state.title = event.target.value; save(); }
    if (event.target.name === 'script-line') { const element = state.elements.find(item => item.id === event.target.dataset.id); snapshot(); element.text = event.target.value; save(); root.querySelector('[data-scene-outline]').innerHTML = outline(); }
    const undoButton = root.querySelector('[data-action="undo"]'); if (undoButton) undoButton.disabled = !undo.length;
    const redoButton = root.querySelector('[data-action="redo"]'); if (redoButton) redoButton.disabled = !redo.length;
  }, { signal: abort.signal });
  root.addEventListener('change', (event) => {
    if (event.target.name !== 'element-type') return;
    const element = state.elements.find(item => item.id === event.target.dataset.id); snapshot(); element.type = event.target.value; save(); render(element.id);
  }, { signal: abort.signal });
  root.addEventListener('keydown', (event) => {
    if (event.target.name !== 'script-line' || event.shiftKey || event.ctrlKey || event.metaKey || !['Enter', 'Tab'].includes(event.key)) return;
    event.preventDefault(); const field = event.target, at = state.elements.findIndex(item => item.id === field.dataset.id), element = state.elements[at]; snapshot();
    if (event.key === 'Tab') { const position = field.selectionStart; element.type = screenplayTypes[(screenplayTypes.indexOf(element.type) + 1) % screenplayTypes.length]; save(); render(element.id, position); return; }
    const nextType = ({ scene: 'action', character: 'dialogue', parenthetical: 'dialogue', dialogue: 'action', action: 'action', transition: 'scene' })[element.type];
    const next = { id: uid(), type: nextType, text: element.text.slice(field.selectionEnd) }; element.text = element.text.slice(0, field.selectionStart); state.elements.splice(at + 1, 0, next); save(); render(next.id, 0);
  }, { signal: abort.signal });
  root.addEventListener('submit', (event) => {
    event.preventDefault(); const text = formValues(event.target).draft.trim(); if (!text) return;
    snapshot(); let previous = '';
    state.elements = text.split(/\n/).map(line => line.trim()).filter(Boolean).slice(0, 150).map(text => {
      const type = /^(INT\.?|EXT\.?|I\/E|INT\/EXT|\.)/i.test(text) ? 'scene' : /^\(.*\)$/.test(text) ? 'parenthetical' : /^[A-Z][A-Z\s.()'-]{1,35}$/.test(text) ? 'character' : ['character', 'parenthetical'].includes(previous) ? 'dialogue' : 'action'; previous = type; return { id: uid(), type, text: text.slice(0, 6000) };
    });
    message = 'Text imported. Review the line types; Undo restores the previous draft.'; save(); render();
  }, { signal: abort.signal });
  root.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action]'); if (!control) return;
    const { action, id } = control.dataset;
    if (action === 'scene') { const field = [...root.querySelectorAll('[name="script-line"]')].find(element => element.dataset.id === id); field?.focus(); field?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (action === 'focus') focused = !focused;
    if (action === 'add-line') { snapshot(); const element = { id: uid(), type: root.querySelector('[name="new-type"]').value, text: '' }; state.elements.push(element); save(); render(element.id); return; }
    if (action === 'remove-line' && state.elements.length > 1) { snapshot(); state.elements = state.elements.filter(element => element.id !== id); }
    if (action === 'undo' && undo.length) { redo.push(clone(state)); state = undo.pop(); message = 'Change undone.'; }
    if (action === 'redo' && redo.length) { undo.push(clone(state)); state = redo.pop(); message = 'Change restored.'; }
    if (action === 'fountain') { exportFountain(); message = 'Fountain screenplay downloaded.'; }
    if (action === 'backup') { downloadFile('freescript-sample.json', JSON.stringify({ format: '4u-digital-freescript-browser-preview', version: 1, ...state }, null, 2), 'application/json'); message = 'Browser preview backup downloaded.'; }
    save(); render();
  }, { signal: abort.signal });
  render(); return () => abort.abort();
}

function sobstage(root, context) {
  const storage = context.store({ channels: [
    { id: 'mic-one', name: 'Sample microphone 1', enabled: true, muted: false, gain: 70 },
    { id: 'mic-two', name: 'Sample microphone 2', enabled: true, muted: false, gain: 60 },
    { id: 'mic-three', name: 'Sample microphone 3', enabled: false, muted: false, gain: 65 },
    { id: 'mic-four', name: 'Sample microphone 4', enabled: false, muted: false, gain: 65 },
  ], takes: [{ id: 'sample-take', name: 'Rehearsal sample', duration: 42, date: today(), channels: [{ name: 'Sample microphone 1', gain: 70, muted: false }, { name: 'Sample microphone 2', gain: 60, muted: false }] }] });
  let state = storage.load(), recording = false, started = 0, selected = 'sample-take', message = '';
  const abort = new AbortController();
  const save = () => storage.save(state);
  const selectedTake = () => state.takes.find(take => take.id === selected);
  function render() {
    const take = selectedTake();
    root.innerHTML = `<div class="demo-stack native-sobstage"><p class="native-simulation-note">Simulated audio session. No microphone is accessed or audio recorded.</p><section class="demo-card"><div class="demo-row"><div><h2>Recording desk</h2><p class="demo-muted">Choose sample inputs, adjust the mix, then save a simulated take.</p></div><output class="native-recorder-clock" aria-label="Recording duration">00:00</output></div><p class="demo-status" role="status">${esc(message)}</p><div class="demo-actions">${button('Start sample recording', 'record', `${recording ? 'disabled' : ''}`)}${button('Stop and save take', 'stop', `${recording ? '' : 'disabled'}`)}</div></section>
      <div class="demo-grid">${state.channels.map((channel, index) => `<section class="demo-card native-channel" data-channel="${esc(channel.id)}"><label class="native-check"><input type="checkbox" name="enabled" data-id="${esc(channel.id)}" ${channel.enabled ? 'checked' : ''} ${recording ? 'disabled' : ''}> ${esc(channel.name)}</label><meter min="0" max="100" value="0" aria-label="Simulated level for ${esc(channel.name)}" data-meter="${index}"></meter><label>Gain <output data-gain="${esc(channel.id)}">${channel.gain}%</output><input type="range" name="gain" data-id="${esc(channel.id)}" min="0" max="100" value="${channel.gain}" aria-label="Gain for ${esc(channel.name)}"></label>${button(channel.muted ? 'Unmute' : 'Mute', 'mute', `data-id="${esc(channel.id)}" aria-pressed="${channel.muted}" aria-label="${channel.muted ? 'Unmute' : 'Mute'} ${esc(channel.name)}"`)}</section>`).join('')}</div>
      <section class="demo-grid"><div class="demo-stack"><h2>Saved takes</h2>${state.takes.map(item => `<article class="demo-card"><h3>${esc(item.name)}</h3><p>${esc(dateLabel(item.date))} · ${clock(item.duration)} · ${item.channels.length} sample tracks</p><div class="demo-actions">${button('Review take', 'review', `data-id="${esc(item.id)}" aria-label="Review take: ${esc(item.name)}"`)}${button('Delete take', 'delete', `data-id="${esc(item.id)}" aria-label="Delete take: ${esc(item.name)}"`)}</div></article>`).join('') || '<p class="demo-empty">No takes yet. Start a sample recording above.</p>'}</div><div class="demo-card">${take ? `<h2>Take details</h2><form class="demo-stack" data-form="take"><label>Take name<input name="take-name" value="${esc(take.name)}" maxlength="100" required></label><button type="submit">Rename take</button></form><p>Simulated duration: ${clock(take.duration)}</p><ul>${take.channels.map(channel => `<li>${esc(channel.name)} · Gain ${channel.gain}%${channel.muted ? ' · Muted' : ''}</li>`).join('')}</ul>${button('Download session details', 'download')}<p class="demo-muted">Downloads JSON describing this simulated session, without audio.</p>` : '<h2>Take details</h2><p class="demo-muted">Select a take to review its sample tracks.</p>'}</div></section></div>`;
    updateMeters();
  }
  function updateMeters() {
    root.querySelector('.native-recorder-clock').textContent = recording ? clock(Math.floor((Date.now() - started) / 1000)) : '00:00';
    root.querySelectorAll('[data-meter]').forEach((meter, index) => {
      const channel = state.channels[index]; const amplitude = .15 + .65 * Math.abs(Math.sin(Date.now() / 550 + index * 1.7));
      meter.value = channel.enabled && !channel.muted ? Math.round(amplitude * channel.gain) : 0;
    });
  }
  root.addEventListener('input', (event) => { if (event.target.name !== 'gain') return; const channel = state.channels.find(item => item.id === event.target.dataset.id); channel.gain = Number(event.target.value); root.querySelector(`[data-gain="${channel.id}"]`).textContent = `${channel.gain}%`; save(); updateMeters(); }, { signal: abort.signal });
  root.addEventListener('change', (event) => { if (event.target.name !== 'enabled') return; state.channels.find(item => item.id === event.target.dataset.id).enabled = event.target.checked; save(); updateMeters(); }, { signal: abort.signal });
  root.addEventListener('submit', (event) => { event.preventDefault(); const name = formValues(event.target)['take-name'].trim(); if (!name || !selectedTake()) return; selectedTake().name = name; message = 'Take renamed.'; save(); render(); }, { signal: abort.signal });
  root.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action]'); if (!control) return;
    const { action, id } = control.dataset;
    if (action === 'record' && !recording) { if (!state.channels.some(channel => channel.enabled)) { message = 'Choose at least one sample microphone.'; } else { recording = true; started = Date.now(); message = 'Simulated recording in progress.'; } }
    if (action === 'stop' && recording) { const take = { id: uid(), name: `Sample take ${state.takes.length + 1}`, duration: Math.max(1, Math.floor((Date.now() - started) / 1000)), date: today(), channels: clone(state.channels.filter(channel => channel.enabled).map(({ name, gain, muted }) => ({ name, gain, muted }))) }; state.takes.unshift(take); selected = take.id; recording = false; message = 'Simulated take saved. Review its tracks below.'; }
    if (action === 'mute') { const channel = state.channels.find(item => item.id === id); channel.muted = !channel.muted; message = channel.muted ? `${channel.name} muted.` : `${channel.name} unmuted.`; }
    if (action === 'review') { selected = id; message = 'Sample take selected.'; }
    if (action === 'delete') { state.takes = state.takes.filter(take => take.id !== id); if (selected === id) selected = state.takes[0]?.id; message = 'Sample take removed.'; }
    if (action === 'download' && selectedTake()) { downloadFile('sobstage-sample-session.json', JSON.stringify({ simulated: true, containsAudio: false, ...selectedTake() }, null, 2), 'application/json'); message = 'Simulated session details downloaded.'; }
    save(); render();
  }, { signal: abort.signal });
  render(); const meterTimer = setInterval(updateMeters, 160); return () => { clearInterval(meterTimer); abort.abort(); };
}

export const nativeDemos = {
  'The-Bit-Binder': bitbinder,
  MyGigCalendar: gigCalendar,
  'Open-Micer-Timer': openMicerTimer,
  FreeScript: freeScript,
  usbmic: sobstage,
};
