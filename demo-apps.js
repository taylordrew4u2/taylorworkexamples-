import { escapeHTML, money, uid, today, afterDays, downloadFile } from "./demo-shared.js";

const esc = escapeHTML;
const formatMoney = (cents) => money(cents / 100);
const button = (label, action, id = "", secondary = true) => '<button type="button" class="' + (secondary ? "demo-button-secondary" : "demo-button") + '" data-action="' + action + '"' + (id ? ' data-id="' + esc(id) + '"' : "") + ">" + esc(label) + "</button>";
const options = (items, selected) => items.map(([value, label]) => '<option value="' + esc(value) + '"' + (String(value) === String(selected) ? " selected" : "") + ">" + esc(label) + "</option>").join("");
const field = (label, name, value = "", extra = "") => '<label class="demo-label">' + esc(label) + '<input name="' + name + '" value="' + esc(value) + '" ' + extra + "></label>";
const tabs = (items, active) => '<nav class="demo-tabs" aria-label="Demo sections">' + items.map(([id, label]) => '<button type="button" data-tab="' + id + '" aria-pressed="' + (id === active) + '">' + label + "</button>").join("") + "</nav>";
const notice = (text) => '<p class="demo-status" role="status" aria-live="polite">' + esc(text) + "</p>";
const dateLabel = (value) => new Date(value + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const csvCell = (value) => {
  const text = String(value ?? "");
  return '"' + (/^[=+@\-\t\r]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"';
};
const csv = (rows) => rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
const parseCents = (value) => {
  const text = String(value).trim();
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
};
function formError(form, message) {
  const target = form.querySelector("[data-form-error]");
  target.textContent = message;
  target.hidden = false;
  target.focus();
}
const errorBox = '<p data-form-error role="alert" tabindex="-1" hidden></p>';

function showrunnerDemo(root, context) {
  const storage = context.store(() => ({
    title: "Sample Show at the Orbit Room",
    date: afterDays(7),
    venue: "The Orbit Room · fictional venue",
    performers: [
      { id: "p-maya", name: "Maya Chen", minutes: 8, role: "Host" },
      { id: "p-jordan", name: "Jordan Lee", minutes: 8, role: "Comic" },
      { id: "p-riley", name: "Riley Brooks", minutes: 10, role: "Comic" },
      { id: "p-alex", name: "Alex Rivera", minutes: 15, role: "Headliner" },
    ],
    cues: [
      { id: "c-doors", name: "Doors and house music", minutes: 20 },
      { id: "c-maya", name: "Maya Chen · Host", minutes: 8, performerId: "p-maya" },
      { id: "c-jordan", name: "Jordan Lee", minutes: 8, performerId: "p-jordan" },
      { id: "c-riley", name: "Riley Brooks", minutes: 10, performerId: "p-riley" },
      { id: "c-alex", name: "Alex Rivera · Headliner", minutes: 15, performerId: "p-alex" },
    ],
  }));
  let state = storage.load();
  let tab = "lineup";
  let message = "";
  let activeCue = 0;
  let seconds = state.cues[0].minutes * 60;
  let running = false;
  let deadline = 0;
  let audioContext;
  let audioPlaying = false;
  let audioTimeout;
  let disposed = false;
  const clock = () => Math.floor(seconds / 60).toString().padStart(2, "0") + ":" + (seconds % 60).toString().padStart(2, "0");
  const save = () => storage.save(state);
  function updateClock() {
    const display = root.querySelector("[data-show-clock]");
    if (display) display.textContent = clock();
    const status = root.querySelector("[data-clock-state]");
    if (status) status.textContent = running ? "Timer running" : seconds === 0 ? "Cue complete" : "Timer paused";
  }
  function chooseCue(index) {
    activeCue = Math.max(0, Math.min(index, state.cues.length - 1));
    running = false;
    seconds = (state.cues[activeCue]?.minutes || 0) * 60;
  }
  function render() {
    const total = state.cues.reduce((sum, cue) => sum + cue.minutes, 0);
    root.innerHTML = '<div class="demo-stack app-demo showrunner-demo"><section class="demo-card app-overview"><div><p class="demo-muted">Producer workspace</p><h2>' + esc(state.title) + "</h2><p>" + dateLabel(state.date) + " · " + esc(state.venue) + '</p></div><div class="app-metrics"><span><strong>' + state.performers.length + '</strong> performers</span><span><strong>' + total + '</strong> minutes</span></div></section>' +
      tabs([["lineup", "Lineup"], ["schedule", "Running order"], ["live", "Run show"]], tab) + notice(message) +
      (tab === "lineup" ? renderLineup() : tab === "schedule" ? renderSchedule() : renderLive()) + "</div>";
  }
  function renderLineup() {
    return '<div class="demo-grid"><section class="demo-card"><h3>Tonight’s lineup</h3><ol class="app-list">' + state.performers.map((person) => '<li class="app-list-item"><div><strong>' + esc(person.name) + '</strong><p class="demo-muted">' + esc(person.role) + " · " + person.minutes + ' min</p></div><div class="demo-actions">' + button("Edit " + person.name, "edit-performer", person.id) + button("Remove " + person.name, "remove-performer", person.id) + "</div></li>").join("") + '</ol><details><summary>Edit show details</summary><form data-form="show" class="demo-stack">' + field("Show name", "title", state.title, 'required maxlength="100"') + field("Show date", "date", state.date, 'required type="date"') + field("Venue", "venue", state.venue, 'required maxlength="100"') + '<button type="submit">Save show</button></form></details></section><section class="demo-card"><h3>Add a performer</h3><form data-form="performer" class="demo-stack">' + field("Performer name", "name", "", 'required maxlength="70" autocomplete="off"') + field("Set length in minutes", "minutes", "8", 'type="number" min="1" max="180" step="1" required') + '<label class="demo-label">Role<select name="role" aria-label="Role"><option>Comic</option><option>Host</option><option>Headliner</option><option>Guest</option></select></label><button type="submit">Add performer</button><p class="demo-muted">The performer is also added to your running order.</p></form></section></div>';
  }
  function renderSchedule() {
    return '<div class="demo-grid"><section class="demo-card"><h3>Running order</h3>' + (state.cues.length ? '<ol class="app-list">' + state.cues.map((cue, index) => '<li class="app-list-item"><div><strong>' + esc(cue.name) + '</strong><p class="demo-muted">' + cue.minutes + ' minutes</p></div><div class="demo-actions">' + '<button type="button" data-action="cue-up" data-id="' + esc(cue.id) + '"' + (index === 0 ? " disabled" : "") + ' aria-label="Move ' + esc(cue.name) + ' up">Move up</button><button type="button" data-action="cue-down" data-id="' + esc(cue.id) + '"' + (index === state.cues.length - 1 ? " disabled" : "") + ' aria-label="Move ' + esc(cue.name) + ' down">Move down</button>' + button("Remove cue", "remove-cue", cue.id) + "</div></li>").join("") + "</ol>" : '<p class="demo-empty">Add a cue to start building your show.</p>') + '</section><section class="demo-card"><h3>Add a cue</h3><form data-form="cue" class="demo-stack">' + field("Cue name", "name", "", 'required maxlength="100"') + field("Cue length in minutes", "minutes", "5", 'required type="number" min="1" max="180" step="1"') + '<button type="submit">Add cue</button></form><div class="demo-actions">' + button("Download running order", "download-show") + '</div></section></div>';
  }
  function renderLive() {
    if (!state.cues.length) return '<section class="demo-card"><h3>Your running order is empty</h3><p>Add at least one cue to run the show.</p><button type="button" data-tab="schedule">Add a cue</button></section>';
    const cue = state.cues[activeCue];
    return '<div class="demo-grid"><section class="demo-card app-live"><p class="demo-muted">Cue ' + (activeCue + 1) + " of " + state.cues.length + '</p><h3>' + esc(cue.name) + '</h3><output class="app-clock" data-show-clock aria-label="Time remaining">' + clock() + '</output><p data-clock-state>' + (running ? "Timer running" : seconds === 0 ? "Cue complete" : "Timer paused") + '</p><div class="demo-actions">' + button(running ? "Pause timer" : "Start timer", "timer-toggle", "", false) + button("Reset timer", "timer-reset") + '</div><div class="demo-actions"><button type="button" data-action="previous-cue"' + (activeCue === 0 ? " disabled" : "") + '>Previous cue</button><button type="button" data-action="next-cue"' + (activeCue === state.cues.length - 1 ? " disabled" : "") + '>Next cue</button></div><p class="demo-muted">Up next: ' + esc(state.cues[activeCue + 1]?.name || "End of show") + '</p></section><section class="demo-card"><h3>Walk-on soundboard</h3><p>Try a short sample sound. Your device controls the volume.</p><div class="app-soundboard">' + state.performers.map((person) => button("Play cue for " + person.name, "play-sound", person.id)).join("") + '</div><p class="demo-muted">This demo plays a generated cue, not a performer’s music.</p><h3>Jump to a cue</h3><label class="demo-label">Current cue<select data-cue-select aria-label="Current cue">' + options(state.cues.map((item, index) => [index, item.name]), activeCue) + "</select></label></section></div>";
  }
  function editPerformer(id) {
    const person = state.performers.find((entry) => entry.id === id);
    if (!person) return;
    const card = root.querySelector('[data-form="performer"]').closest("section");
    card.innerHTML = '<h3>Edit performer</h3><form data-form="performer" data-edit="' + esc(id) + '" class="demo-stack">' + field("Performer name", "name", person.name, 'required maxlength="70"') + field("Set length in minutes", "minutes", person.minutes, 'type="number" min="1" max="180" step="1" required') + '<label class="demo-label">Role<select name="role" aria-label="Role">' + options(["Comic", "Host", "Headliner", "Guest"].map((role) => [role, role]), person.role) + '</select></label><button type="submit">Save performer</button>' + button("Cancel edit", "cancel-edit") + "</form>";
    card.querySelector("input").focus();
  }
  async function playSound(person) {
    if (audioPlaying) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error("unavailable");
      audioContext ||= new Audio();
      await audioContext.resume();
      audioPlaying = true;
      const start = audioContext.currentTime;
      [261.63, 329.63, 392].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.frequency.value = frequency;
        oscillator.type = "sine";
        gain.gain.setValueAtTime(0, start + index * 0.14);
        gain.gain.linearRampToValueAtTime(0.12, start + index * 0.14 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + index * 0.14 + 0.38);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(start + index * 0.14);
        oscillator.stop(start + index * 0.14 + 0.4);
      });
      message = "Playing a sample walk-on cue for " + person.name + ".";
      const status = root.querySelector(".demo-status");
      if (status) status.textContent = message;
      audioTimeout = setTimeout(() => { audioPlaying = false; }, 750);
    } catch {
      audioPlaying = false;
      message = "Audio is unavailable in this browser. The running order and timer still work.";
      render();
    }
  }
  function onClick(event) {
    const control = event.target.closest("button");
    if (!control || !root.contains(control)) return;
    if (control.dataset.tab) { tab = control.dataset.tab; message = ""; render(); return; }
    const action = control.dataset.action;
    const id = control.dataset.id;
    if (action === "edit-performer") { editPerformer(id); return; }
    if (action === "cancel-edit") { render(); return; }
    if (action === "remove-performer") {
      const person = state.performers.find((item) => item.id === id);
      state.performers = state.performers.filter((item) => item.id !== id);
      state.cues = state.cues.filter((item) => item.performerId !== id);
      chooseCue(0); message = person.name + " removed from this demo show."; save();
    } else if (action === "cue-up" || action === "cue-down") {
      const index = state.cues.findIndex((item) => item.id === id);
      const target = index + (action === "cue-up" ? -1 : 1);
      if (index < 0 || target < 0 || target >= state.cues.length) return;
      [state.cues[index], state.cues[target]] = [state.cues[target], state.cues[index]];
      chooseCue(0); message = "Running order updated."; save();
    } else if (action === "remove-cue") {
      state.cues = state.cues.filter((item) => item.id !== id); chooseCue(0); message = "Cue removed."; save();
    } else if (action === "timer-toggle") {
      if (running) { seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); running = false; }
      else { if (!seconds) seconds = state.cues[activeCue].minutes * 60; deadline = Date.now() + seconds * 1000; running = true; }
    } else if (action === "timer-reset") chooseCue(activeCue);
    else if (action === "next-cue") chooseCue(activeCue + 1);
    else if (action === "previous-cue") chooseCue(activeCue - 1);
    else if (action === "play-sound") { playSound(state.performers.find((person) => person.id === id)); return; }
    else if (action === "download-show") {
      downloadFile("sample-running-order.csv", csv([["Sample show", state.title], ["Cue", "Minutes"], ...state.cues.map((cue) => [cue.name, cue.minutes])]), "text/csv;charset=utf-8");
      message = "Sample running order downloaded.";
    } else return;
    render();
  }
  function onSubmit(event) {
    const form = event.target.closest("form");
    if (!form || !root.contains(form)) return;
    event.preventDefault();
    const data = new FormData(form);
    if (form.dataset.form === "show") {
      state.title = String(data.get("title")).trim();
      state.date = String(data.get("date"));
      state.venue = String(data.get("venue")).trim();
      message = "Show details saved.";
    } else if (form.dataset.form === "performer") {
      const name = String(data.get("name")).trim();
      const minutes = Number(data.get("minutes"));
      if (!name || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) return;
      const role = String(data.get("role"));
      if (form.dataset.edit) {
        const person = state.performers.find((item) => item.id === form.dataset.edit);
        Object.assign(person, { name, minutes, role });
        state.cues.filter((cue) => cue.performerId === person.id).forEach((cue) => { cue.name = name; cue.minutes = minutes; });
        message = name + " updated.";
      } else {
        const id = uid();
        state.performers.push({ id, name, minutes, role });
        state.cues.push({ id: uid(), name, minutes, performerId: id });
        message = name + " added to the lineup and running order.";
      }
      chooseCue(0);
    } else if (form.dataset.form === "cue") {
      const name = String(data.get("name")).trim();
      const minutes = Number(data.get("minutes"));
      if (!name || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) return;
      state.cues.push({ id: uid(), name, minutes });
      chooseCue(0); message = name + " added to the running order.";
    } else return;
    save(); render();
  }
  const onChange = (event) => {
    if (event.target.matches("[data-cue-select]")) { chooseCue(Number(event.target.value)); render(); }
  };
  const timer = setInterval(() => {
    if (!running) return;
    seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (seconds === 0) { running = false; message = "Cue complete. Choose the next cue when you are ready."; render(); }
    else updateClock();
  }, 200);
  root.addEventListener("click", onClick);
  root.addEventListener("submit", onSubmit);
  root.addEventListener("change", onChange);
  render();
  return () => {
    if (disposed) return;
    disposed = true;
    clearInterval(timer); clearTimeout(audioTimeout);
    if (audioContext && audioContext.state !== "closed") audioContext.close().catch(() => {});
    root.removeEventListener("click", onClick); root.removeEventListener("submit", onSubmit); root.removeEventListener("change", onChange);
  };
}

function tripDemo(root, context) {
  const storage = context.store(() => ({
    start: afterDays(30),
    members: ["Alex Rivera", "Jordan Lee", "Morgan Diaz", "Maya Chen"],
    itinerary: [
      { id: "arrival", day: 0, time: "16:00", title: "Arrive at the cabin", location: "Example lake house", notes: "Meet on the front porch." },
      { id: "dinner", day: 0, time: "19:00", title: "Welcome dinner", location: "Kitchen", notes: "Bring your favorite snack." },
      { id: "walk", day: 1, time: "10:00", title: "Morning lakeside walk", location: "Trail entrance", notes: "An easy walk with the group." },
      { id: "checkout", day: 2, time: "11:00", title: "Clean up and check out", location: "Cabin", notes: "Leave the place as we found it." },
    ],
    beds: [
      { id: "bed-1", room: "Lake room", kind: "Queen bed", occupant: "Jordan Lee" },
      { id: "bed-2", room: "Garden room", kind: "Single bed", occupant: "" },
      { id: "bed-3", room: "Garden room", kind: "Single bed", occupant: "Morgan Diaz" },
      { id: "bed-4", room: "Loft", kind: "Single bed", occupant: "" },
    ],
    meals: [
      { id: "pasta", slot: "Friday dinner", title: "Tomato pasta", note: "Vegan option available", votes: 2 },
      { id: "tacos", slot: "Friday dinner", title: "Build-your-own tacos", note: "Gluten-free tortillas available", votes: 1 },
      { id: "pancakes", slot: "Saturday breakfast", title: "Pancakes and fruit", note: "Choose your toppings", votes: 1 },
      { id: "oats", slot: "Saturday breakfast", title: "Overnight oats", note: "Plant-based milk", votes: 2 },
    ],
    votes: {},
    packing: [
      { id: "coffee", title: "Bring coffee and tea", done: false },
      { id: "speaker", title: "Bring a small speaker", done: true },
      { id: "games", title: "Bring a board game", done: false },
    ],
    expenses: [{ id: "groceries", title: "Shared groceries", amount: 12000, payer: "Jordan Lee" }],
    posts: [{ id: "post-welcome", author: "Maya Chen", text: "I can bring a big salad for Friday. Any preferences?", liked: false }],
    paid: false,
  }));
  let state = storage.load();
  let tab = "overview";
  let message = "";
  const person = "Alex Rivera";
  const save = () => storage.save(state);
  const total = () => state.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const dayOptions = () => [0, 1, 2].map((offset) => [offset, dateLabel(afterDays(offset, state.start))]);
  function render() {
    root.innerHTML = '<div class="demo-stack app-demo trip-demo"><section class="demo-card app-overview"><div><p class="demo-muted">You are trying the app as Alex Rivera</p><h2>Demo Cabin Weekend</h2><p>' + dateLabel(state.start) + " – " + dateLabel(afterDays(2, state.start)) + '</p></div><div class="app-metrics"><span><strong>4</strong> travelers</span><span><strong>' + state.beds.filter((bed) => !bed.occupant).length + '</strong> open beds</span></div></section>' +
      tabs([["overview", "Overview"], ["itinerary", "Itinerary"], ["rooms", "Rooms"], ["meals", "Meals"], ["expenses", "Expenses"], ["board", "Group board"]], tab) + notice(message) +
      ({ overview: renderOverview, itinerary: renderItinerary, rooms: renderRooms, meals: renderMeals, expenses: renderExpenses, board: renderBoard }[tab]()) + "</div>";
  }
  function renderOverview() {
    return '<div class="demo-grid"><section class="demo-card"><h3>A weekend away, together</h3><p>Plan the days, choose a bed, and decide what to eat. Everyone shares one trip workspace.</p><dl class="app-facts"><div><dt>Your status</dt><dd>' + (state.paid ? "Sample payment recorded" : "Approved member") + '</dd></div><div><dt>Your room</dt><dd>' + esc(state.beds.find((bed) => bed.occupant === person)?.room || "Choose a bed in Rooms") + '</dd></div><div><dt>Shared expenses</dt><dd>' + formatMoney(total()) + "</dd></div></dl>" + button(state.paid ? "Undo sample payment" : "Simulate trip payment", "payment") + '<p class="demo-muted">The payment button changes sample trip status only. No money moves.</p></section><section class="demo-card"><h3>Who is bringing what?</h3><ul class="app-checklist">' + state.packing.map((item) => '<li><label><input type="checkbox" data-packing="' + esc(item.id) + '"' + (item.done ? " checked" : "") + "> <span>" + esc(item.title) + "</span></label></li>").join("") + '</ul><form data-form="packing" class="demo-stack">' + field("Add a contribution", "title", "", 'required maxlength="100" placeholder="Bring extra towels"') + '<button type="submit">Add contribution</button></form></section></div>';
  }
  function renderItinerary() {
    const sorted = [...state.itinerary].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
    return '<div class="demo-grid"><section class="demo-card"><h3>Your itinerary</h3>' + (sorted.length ? '<ol class="app-list">' + sorted.map((item) => '<li class="app-list-item"><div><p class="demo-muted">' + dateLabel(afterDays(item.day, state.start)) + " · " + esc(item.time) + '</p><strong>' + esc(item.title) + '</strong><p>' + esc(item.location) + '</p>' + (item.notes ? '<p class="demo-muted">' + esc(item.notes) + "</p>" : "") + '</div>' + button("Remove " + item.title, "remove-itinerary", item.id) + "</li>").join("") + "</ol>" : '<p class="demo-empty">No activities yet. Add the first one.</p>') + '</section><section class="demo-card"><h3>Add an activity</h3><form data-form="itinerary" class="demo-stack">' + field("Activity", "title", "", 'required maxlength="100"') + '<label class="demo-label">Day<select name="day" aria-label="Day">' + options(dayOptions(), 0) + "</select></label>" + field("Time", "time", "12:00", 'type="time" required') + field("Location", "location", "", 'required maxlength="100"') + '<label class="demo-label">Notes <span class="demo-muted">(optional)</span><textarea aria-label="Notes (optional)" name="notes" maxlength="500"></textarea></label><button type="submit">Add activity</button></form></section></div>';
  }
  function renderRooms() {
    return '<section class="demo-card"><h3>Choose where you sleep</h3><p>Choose an open bed. Your previous bed becomes available when you switch.</p><div class="demo-grid">' + state.beds.map((bed) => '<article class="demo-card"><h4>' + esc(bed.room) + '</h4><p>' + esc(bed.kind) + '</p><p class="demo-badge">' + esc(bed.occupant || "Available") + '</p>' + (bed.occupant === person ? button("Release this bed", "release-bed", bed.id) : !bed.occupant ? button("Claim bed in " + bed.room, "claim-bed", bed.id, false) : '<p class="demo-muted">Already chosen by a sample traveler.</p>') + "</article>").join("") + "</div></section>";
  }
  function renderMeals() {
    const slots = [...new Set(state.meals.map((meal) => meal.slot))];
    return '<div class="demo-grid"><section class="demo-card"><h3>Vote on meals</h3><p>One vote per meal slot. Choose another idea to change your vote.</p>' + slots.map((slot) => '<section class="app-meal-slot"><h4>' + esc(slot) + '</h4><ul class="app-list">' + state.meals.filter((meal) => meal.slot === slot).map((meal) => {
      const selected = state.votes[slot] === meal.id;
      return '<li class="app-list-item"><div><strong>' + esc(meal.title) + '</strong><p class="demo-muted">' + esc(meal.note) + '</p><p>' + (meal.votes + (selected ? 1 : 0)) + ' votes</p></div><button type="button" data-action="vote-meal" data-id="' + meal.id + '" aria-pressed="' + selected + '">' + (selected ? "Remove vote for " : "Vote for ") + esc(meal.title) + "</button></li>";
    }).join("") + "</ul></section>").join("") + '</section><section class="demo-card"><h3>Suggest a meal</h3><form data-form="meal" class="demo-stack"><label class="demo-label">Meal slot<select name="slot" aria-label="Meal slot">' + options(slots.map((slot) => [slot, slot]), slots[0]) + "</select></label>" + field("Meal idea", "title", "", 'required maxlength="100"') + field("Dietary notes", "note", "", 'maxlength="150" placeholder="Optional"') + '<button type="submit">Suggest meal</button></form></section></div>';
  }
  function renderExpenses() {
    return '<div class="demo-grid"><section class="demo-card"><h3>Shared expenses</h3><p class="app-total">' + formatMoney(total()) + '</p><p class="demo-muted">Split across four sample travelers: about ' + formatMoney(Math.round(total() / 4)) + ' each.</p><ul class="app-list">' + state.expenses.map((expense) => '<li class="app-list-item"><div><strong>' + esc(expense.title) + '</strong><p class="demo-muted">Paid by ' + esc(expense.payer) + '</p></div><div><strong>' + formatMoney(expense.amount) + '</strong>' + button("Remove " + expense.title, "remove-expense", expense.id) + "</div></li>").join("") + '</ul></section><section class="demo-card"><h3>Add an expense</h3><form data-form="trip-expense" class="demo-stack">' + errorBox + field("Expense description", "title", "", 'required maxlength="100"') + field("Amount in dollars", "amount", "", 'required type="number" min="0.01" max="9999999" step="0.01" inputmode="decimal"') + '<label class="demo-label">Paid by<select name="payer" aria-label="Paid by">' + options(state.members.map((member) => [member, member]), person) + '</select></label><button type="submit">Add expense</button></form></section></div>';
  }
  function renderBoard() {
    return '<div class="demo-grid"><section class="demo-card"><h3>Group board</h3><div class="demo-stack">' + state.posts.map((post) => '<article class="demo-card"><strong>' + esc(post.author) + '</strong><p class="app-user-copy">' + esc(post.text) + '</p><button type="button" data-action="like-post" data-id="' + post.id + '" aria-pressed="' + post.liked + '">' + (post.liked ? "Remove like" : "Like this post") + "</button></article>").join("") + '</div></section><section class="demo-card"><h3>Post to the group</h3><form data-form="post" class="demo-stack"><label class="demo-label">Your message<textarea aria-label="Your message" name="text" required maxlength="1000" rows="5"></textarea></label><button type="submit">Post message</button><p class="demo-muted">Only this demo session sees your post.</p></form></section></div>';
  }
  function onClick(event) {
    const control = event.target.closest("button");
    if (!control || !root.contains(control)) return;
    if (control.dataset.tab) { tab = control.dataset.tab; message = ""; render(); return; }
    const action = control.dataset.action;
    const id = control.dataset.id;
    if (action === "claim-bed") {
      const bed = state.beds.find((entry) => entry.id === id);
      if (!bed || bed.occupant) return;
      state.beds.forEach((entry) => { if (entry.occupant === person) entry.occupant = ""; });
      bed.occupant = person; message = "You claimed the bed in " + bed.room + ".";
    } else if (action === "release-bed") {
      const bed = state.beds.find((entry) => entry.id === id);
      if (!bed || bed.occupant !== person) return;
      bed.occupant = ""; message = "Your bed is available again.";
    } else if (action === "vote-meal") {
      const meal = state.meals.find((entry) => entry.id === id);
      if (state.votes[meal.slot] === id) delete state.votes[meal.slot];
      else state.votes[meal.slot] = id;
      message = "Your meal vote has been updated.";
    } else if (action === "remove-itinerary") { state.itinerary = state.itinerary.filter((item) => item.id !== id); message = "Activity removed."; }
    else if (action === "remove-expense") { state.expenses = state.expenses.filter((item) => item.id !== id); message = "Expense removed."; }
    else if (action === "like-post") { const post = state.posts.find((item) => item.id === id); post.liked = !post.liked; message = post.liked ? "Post liked." : "Like removed."; }
    else if (action === "payment") { state.paid = !state.paid; message = state.paid ? "Demo payment recorded. No money moved." : "Sample payment undone."; }
    else return;
    save(); render();
  }
  function onSubmit(event) {
    const form = event.target.closest("form");
    if (!form || !root.contains(form)) return;
    event.preventDefault();
    const data = new FormData(form);
    const text = (name) => String(data.get(name) || "").trim();
    if (form.dataset.form === "packing") { if (!text("title")) return; state.packing.push({ id: uid(), title: text("title"), done: false }); message = "Contribution added."; }
    else if (form.dataset.form === "itinerary") {
      if (!text("title") || !text("location")) return;
      state.itinerary.push({ id: uid(), day: Number(data.get("day")), time: text("time"), title: text("title"), location: text("location"), notes: text("notes") });
      message = text("title") + " added to the itinerary.";
    } else if (form.dataset.form === "meal") { if (!text("title")) return; state.meals.push({ id: uid(), slot: text("slot"), title: text("title"), note: text("note"), votes: 0 }); message = "Meal idea added."; }
    else if (form.dataset.form === "trip-expense") {
      const amount = parseCents(data.get("amount"));
      if (amount === null || amount <= 0) { formError(form, "Enter an amount greater than zero, with up to two decimal places."); return; }
      if (!text("title")) { formError(form, "Add an expense description."); return; }
      state.expenses.push({ id: uid(), title: text("title"), amount, payer: text("payer") }); message = "Expense added to the sample trip.";
    } else if (form.dataset.form === "post") { if (!text("text")) return; state.posts.push({ id: uid(), author: person, text: text("text"), liked: false }); message = "Your message was added to this demo."; }
    else return;
    save(); render();
  }
  function onChange(event) {
    if (!event.target.matches("[data-packing]")) return;
    const item = state.packing.find((entry) => entry.id === event.target.dataset.packing);
    item.done = event.target.checked; save();
    root.querySelector(".demo-status").textContent = item.done ? item.title + " is covered." : item.title + " is available again.";
  }
  root.addEventListener("click", onClick); root.addEventListener("submit", onSubmit); root.addEventListener("change", onChange);
  render();
  return () => { root.removeEventListener("click", onClick); root.removeEventListener("submit", onSubmit); root.removeEventListener("change", onChange); };
}

function equalShares(cents, members) {
  const base = Math.floor(cents / members.length);
  const remainder = cents % members.length;
  return members.map((id, index) => ({ id, cents: base + (index < remainder ? 1 : 0) }));
}

function householdBalances(state) {
  const balances = state.members.map((member) => ({ ...member, paid: 0, share: 0, net: 0 }));
  const byId = new Map(balances.map((member) => [member.id, member]));
  state.expenses.forEach((expense) => {
    byId.get(expense.payer).paid += expense.amount;
    byId.get(expense.payer).net += expense.amount;
    expense.shares.forEach((share) => {
      byId.get(share.id).share += share.cents;
      byId.get(share.id).net -= share.cents;
    });
  });
  state.payments.forEach((payment) => {
    byId.get(payment.from).net += payment.amount;
    byId.get(payment.to).net -= payment.amount;
  });
  return balances;
}

function settlementPlan(state) {
  const balances = householdBalances(state);
  const creditors = balances.filter((member) => member.net > 0).map((member) => ({ id: member.id, amount: member.net }));
  const debtors = balances.filter((member) => member.net < 0).map((member) => ({ id: member.id, amount: -member.net }));
  const transfers = [];
  while (creditors.length && debtors.length) {
    creditors.sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));
    debtors.sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));
    const creditor = creditors[0];
    const debtor = debtors[0];
    const amount = Math.min(creditor.amount, debtor.amount);
    transfers.push({ from: debtor.id, to: creditor.id, amount });
    creditor.amount -= amount; debtor.amount -= amount;
    if (!creditor.amount) creditors.shift();
    if (!debtor.amount) debtors.shift();
  }
  return transfers;
}

function billDemo(root, context) {
  const storage = context.store(() => {
    const members = [{ id: "jordan", name: "Jordan" }, { id: "maya", name: "Maya" }, { id: "sam", name: "Sam" }, { id: "alex", name: "Alex" }];
    return {
      members,
      expenses: [
        { id: "grocery", title: "Groceries", category: "Food", amount: 12680, payer: "maya", shares: equalShares(12680, members.map((member) => member.id)), split: "equal" },
        { id: "internet", title: "Internet", category: "Bills", amount: 8000, payer: "jordan", shares: equalShares(8000, members.map((member) => member.id)), split: "equal" },
        { id: "supplies", title: "Household supplies", category: "Home", amount: 3200, payer: "sam", shares: equalShares(3200, members.map((member) => member.id)), split: "equal" },
      ],
      payments: [],
    };
  });
  let state = storage.load();
  let tab = "balances";
  let message = "";
  let search = "";
  const save = () => storage.save(state);
  const nameOf = (id) => state.members.find((member) => member.id === id)?.name || "";
  const total = () => state.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  function render() {
    root.innerHTML = '<div class="demo-stack app-demo bill-demo"><section class="demo-card app-overview"><div><p class="demo-muted">Sample household</p><h2>The apartment</h2><p>Jordan, Maya, Sam and Alex</p></div><div class="app-metrics"><span><strong>' + formatMoney(total()) + '</strong> shared expenses</span><span><strong>' + state.expenses.length + '</strong> expenses</span></div></section>' +
      tabs([["balances", "Balances"], ["expenses", "Expenses"], ["settle", "Settle up"]], tab) + notice(message) +
      ({ balances: renderBalances, expenses: renderExpenses, settle: renderSettle }[tab]()) + "</div>";
  }
  function renderBalances() {
    const balances = householdBalances(state);
    return '<section class="demo-card"><h3>Who owes what?</h3><div class="demo-grid app-balance-grid">' + balances.map((member) => '<article class="demo-card" data-balance="' + (member.net > 0 ? "owed" : member.net < 0 ? "owes" : "settled") + '"><h4>' + esc(member.name) + '</h4><p class="app-total">' + formatMoney(Math.abs(member.net)) + '</p><p>' + (member.net > 0 ? "is owed back" : member.net < 0 ? "still owes" : "all settled") + '</p><dl class="app-facts"><div><dt>Paid for expenses</dt><dd>' + formatMoney(member.paid) + '</dd></div><div><dt>Expense share</dt><dd>' + formatMoney(member.share) + "</dd></div></dl></article>").join("") + '</div><div class="demo-actions"><button type="button" data-tab="expenses">Add an expense</button><button type="button" data-tab="settle">See repayment plan</button></div><p class="demo-muted">Amounts use cents throughout, so split totals stay exact.</p></section>';
  }
  function expenseList() {
    const filtered = state.expenses.filter((expense) => (expense.title + " " + expense.category + " " + nameOf(expense.payer)).toLowerCase().includes(search.toLowerCase()));
    return filtered.length ? '<ul class="app-list">' + filtered.map((expense) => '<li class="app-list-item"><div><strong>' + esc(expense.title) + '</strong><p class="demo-muted">' + esc(expense.category) + " · Paid by " + esc(nameOf(expense.payer)) + '</p><details><summary>View split</summary><ul>' + expense.shares.map((share) => "<li>" + esc(nameOf(share.id)) + ": " + formatMoney(share.cents) + "</li>").join("") + '</ul></details></div><div><strong>' + formatMoney(expense.amount) + '</strong>' + button("Remove " + expense.title, "remove-bill", expense.id) + "</div></li>").join("") + "</ul>" : '<p class="demo-empty">' + (state.expenses.length ? "No matching expenses. Try another search." : "No expenses yet. Add one to try splitting a bill.") + "</p>";
  }
  function renderExpenses() {
    return '<div class="demo-grid"><section class="demo-card"><h3>Expenses</h3><label class="demo-label">Search expenses<input type="search" data-bill-search value="' + esc(search) + '" placeholder="Description, category, or payer"></label><div data-expense-list>' + expenseList() + '</div><div class="demo-actions">' + button("Download sample expenses", "download-bills") + '</div></section><section class="demo-card"><h3>Add an expense</h3><form data-form="bill" class="demo-stack">' + errorBox +
      field("Expense description", "title", "", 'required maxlength="100"') +
      field("Amount in dollars", "amount", "", 'required type="number" min="0.01" max="9999999" step="0.01" inputmode="decimal"') +
      '<label class="demo-label">Paid by<select name="payer" aria-label="Paid by">' + options(state.members.map((member) => [member.id, member.name]), "jordan") + '</select></label><label class="demo-label">Category<select name="category" aria-label="Category"><option>Food</option><option>Bills</option><option>Home</option><option>Other</option></select></label><label class="demo-label">Split method<select name="split" aria-label="Split method"><option value="equal">Equal shares</option><option value="exact">Exact amounts</option><option value="percent">Percentages</option></select></label><fieldset class="app-split-members"><legend>Who shares this expense?</legend>' +
      state.members.map((member) => '<div class="app-split-row"><label class="app-checkbox"><input type="checkbox" name="member" value="' + member.id + '" checked> ' + esc(member.name) + '</label><label class="demo-label" data-share-field="' + member.id + '" hidden><span data-share-label>' + esc(member.name) + '’s share</span><input name="share-' + member.id + '" type="number" min="0" step="0.01" inputmode="decimal" disabled></label></div>').join("") +
      '</fieldset><p class="demo-muted" data-split-help>Any extra cent goes to the first selected person.</p><button type="submit">Save expense</button></form></section></div>';
  }
  function renderSettle() {
    const plan = settlementPlan(state);
    return '<div class="demo-grid"><section class="demo-card"><h3>Your repayment plan</h3><p>Record sample repayments to see the balances update.</p>' + (plan.length ? '<ul class="app-list">' + plan.map((payment, index) => '<li class="app-list-item"><div><strong>' + esc(nameOf(payment.from)) + " pays " + esc(nameOf(payment.to)) + '</strong><p class="app-total">' + formatMoney(payment.amount) + '</p></div>' + button("Record sample payment", "settle-payment", String(index), false) + "</li>").join("") + "</ul>" : '<div class="demo-empty"><h4>Everyone is settled.</h4><p>No repayments remain in this sample household.</p></div>') + '<p class="demo-muted">These are demo records. No money is sent and no payment app opens.</p></section><section class="demo-card"><h3>Payment history</h3>' + (state.payments.length ? '<ul class="app-list">' + [...state.payments].reverse().map((payment) => '<li class="app-list-item"><div><strong>' + esc(nameOf(payment.from)) + " to " + esc(nameOf(payment.to)) + '</strong><p>' + formatMoney(payment.amount) + " · Sample repayment</p></div>" + button("Undo sample payment", "undo-payment", payment.id) + "</li>").join("") + "</ul>" : '<p class="demo-empty">No sample repayments recorded yet.</p>') + "</section></div>";
  }
  function updateSplitForm(form) {
    const split = form.elements.split.value;
    form.querySelectorAll("[data-share-field]").forEach((label) => {
      const member = label.dataset.shareField;
      const included = form.querySelector('input[name="member"][value="' + member + '"]').checked;
      const input = label.querySelector("input");
      label.hidden = split === "equal" || !included;
      input.disabled = label.hidden;
      input.required = !label.hidden;
      input.max = split === "percent" ? "100" : "9999999";
      input.setAttribute("aria-label", nameOf(member) + (split === "percent" ? " percentage" : " exact amount"));
      label.querySelector("[data-share-label]").textContent = nameOf(member) + (split === "percent" ? " percentage" : " amount in dollars");
      if (split === "percent" && input.dataset.mode !== "percent") input.value = "25";
      else if (split === "exact" && input.dataset.mode !== "exact") input.value = "";
      input.dataset.mode = split;
    });
    form.querySelector("[data-split-help]").textContent = split === "percent" ? "Percentages must add up to 100. Any rounding cents are allocated so the total stays exact." : split === "exact" ? "The selected amounts must add up to the full expense." : "Any extra cent goes to the first selected person.";
  }
  function onSubmit(event) {
    const form = event.target.closest('[data-form="bill"]');
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    const amount = parseCents(data.get("amount"));
    const title = String(data.get("title")).trim();
    const members = data.getAll("member").filter((id) => state.members.some((member) => member.id === id));
    if (!title) { formError(form, "Add a description for this expense."); return; }
    if (amount === null || amount <= 0) { formError(form, "Enter a positive amount with up to two decimal places."); return; }
    if (!members.length) { formError(form, "Choose at least one person to share this expense."); return; }
    const split = data.get("split");
    let shares;
    if (split === "equal") shares = equalShares(amount, members);
    else if (split === "exact") {
      shares = members.map((id) => ({ id, cents: parseCents(data.get("share-" + id)) }));
      if (shares.some((share) => share.cents === null)) { formError(form, "Enter a valid amount for every selected person."); return; }
      if (shares.reduce((sum, share) => sum + share.cents, 0) !== amount) { formError(form, "Exact shares must add up to " + formatMoney(amount) + "."); return; }
    } else if (split === "percent") {
      const percentages = members.map((id) => ({ id, basis: parseCents(data.get("share-" + id)) }));
      if (percentages.some((part) => part.basis === null || part.basis > 10000) || percentages.reduce((sum, part) => sum + part.basis, 0) !== 10000) { formError(form, "Percentages must add up to exactly 100%."); return; }
      shares = percentages.map((part) => ({ id: part.id, cents: Math.floor(amount * part.basis / 10000), remainder: (amount * part.basis) % 10000 }));
      let remaining = amount - shares.reduce((sum, part) => sum + part.cents, 0);
      const order = [...shares].sort((a, b) => b.remainder - a.remainder || members.indexOf(a.id) - members.indexOf(b.id));
      for (let i = 0; remaining > 0; i++, remaining--) order[i % order.length].cents++;
      shares = shares.map(({ id, cents }) => ({ id, cents }));
    } else return;
    state.expenses.unshift({ id: uid(), title, amount, payer: data.get("payer"), category: data.get("category"), shares, split });
    message = title + " added. Household balances updated.";
    search = ""; save(); render();
  }
  function onClick(event) {
    const control = event.target.closest("button");
    if (!control || !root.contains(control)) return;
    if (control.dataset.tab) { tab = control.dataset.tab; message = ""; render(); return; }
    const action = control.dataset.action;
    if (action === "remove-bill") {
      state.expenses = state.expenses.filter((expense) => expense.id !== control.dataset.id); message = "Expense removed. Balances updated.";
    } else if (action === "settle-payment") {
      const payment = settlementPlan(state)[Number(control.dataset.id)];
      if (!payment) return;
      state.payments.push({ ...payment, id: uid() });
      message = "Sample repayment recorded: " + nameOf(payment.from) + " to " + nameOf(payment.to) + ", " + formatMoney(payment.amount) + ".";
    } else if (action === "undo-payment") {
      state.payments = state.payments.filter((payment) => payment.id !== control.dataset.id); message = "Sample repayment undone. Balances updated.";
    } else if (action === "download-bills") {
      downloadFile("billspilt-sample-expenses.csv", csv([["Sample expense", "Category", "Amount USD", "Paid by", "Split method"], ...state.expenses.map((expense) => [expense.title, expense.category, (expense.amount / 100).toFixed(2), nameOf(expense.payer), expense.split])]), "text/csv;charset=utf-8");
      message = "Sample expense CSV downloaded.";
    } else return;
    save(); render();
  }
  function onChange(event) {
    const form = event.target.closest('[data-form="bill"]');
    if (form && (event.target.name === "split" || event.target.name === "member")) updateSplitForm(form);
  }
  function onInput(event) {
    if (!event.target.matches("[data-bill-search]")) return;
    search = event.target.value;
    root.querySelector("[data-expense-list]").innerHTML = expenseList();
  }
  root.addEventListener("click", onClick); root.addEventListener("submit", onSubmit); root.addEventListener("change", onChange); root.addEventListener("input", onInput);
  render();
  return () => { root.removeEventListener("click", onClick); root.removeEventListener("submit", onSubmit); root.removeEventListener("change", onChange); root.removeEventListener("input", onInput); };
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const BOROUGHS = ["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"];
const boroughClass = (borough) => borough.toLowerCase().replaceAll(" ", "-");
function micSeed() {
  const rooms = [
    ["Manhattan", "Example Midtown Room"], ["Brooklyn", "Example Bushwick Room"], ["Queens", "Example Astoria Room"],
    ["Bronx", "Example Bronx Room"], ["Staten Island", "Example North Shore Room"],
  ];
  const listings = [];
  DAYS.forEach((day, index) => {
    for (let slot = 0; slot < 3; slot++) {
      const [borough, venue] = rooms[(index + slot) % rooms.length];
      listings.push({ id: "mic-" + index + "-" + slot, title: [day + " Five", "New Material " + day, "Late Set " + day][slot], venue, borough, day: index, time: ["17:00", "19:00", "21:30"][slot], cost: slot === 0 ? 0 : 500, signup: slot === 1 ? "Online" : "In person", minutes: 5, notes: "Fictional sample listing. This is not a real event.", saved: false });
    }
  });
  return { listings, submissions: [] };
}

function micDemo(root, context) {
  const storage = context.store(micSeed);
  let state = storage.load();
  let filters = { search: "", borough: "all", day: "all", cost: "all", signup: "all", saved: false };
  let page = 0;
  let view = "both";
  let zoom = 1;
  let message = "";
  let activeTab = "directory";
  let returnFocus;
  const save = () => storage.save(state);
  const timeLabel = (time) => {
    const [hour, minutes] = time.split(":").map(Number);
    return (hour % 12 || 12) + ":" + String(minutes).padStart(2, "0") + (hour < 12 ? " AM" : " PM");
  };
  function matching(borough = filters.borough) {
    return state.listings.filter((mic) =>
      (!filters.search || (mic.title + " " + mic.venue + " " + mic.borough).toLowerCase().includes(filters.search.toLowerCase())) &&
      (borough === "all" || mic.borough === borough) &&
      (filters.day === "all" || mic.day === Number(filters.day)) &&
      (filters.cost === "all" || filters.cost === "free" && mic.cost === 0 || filters.cost === "five" && mic.cost <= 500) &&
      (filters.signup === "all" || mic.signup === filters.signup) &&
      (!filters.saved || mic.saved)
    ).sort((a, b) => a.day - b.day || a.time.localeCompare(b.time) || a.title.localeCompare(b.title));
  }
  function render() {
    root.innerHTML = '<div class="demo-stack app-demo mic-demo"><section class="demo-card app-overview"><div><p class="demo-muted">Fictional New York City listings</p><h2>Find a mic.</h2><p>Search by day, borough, fee and signup method.</p></div><div class="demo-actions">' + button("Add a sample mic", "add-mic", "", false) + button("Review submissions", "review-submissions") + '</div></section>' + notice(message) +
      (activeTab === "submissions" ? renderSubmissions() : renderDirectory()) + '<dialog class="app-dialog" data-mic-dialog aria-labelledby="mic-dialog-title"><div data-dialog-content></div></dialog></div>';
    root.querySelector("[data-mic-dialog]").addEventListener("close", () => { if (returnFocus?.isConnected) returnFocus.focus(); });
  }
  function renderDirectory() {
    return '<section class="demo-card"><div class="app-filter-grid"><label class="demo-label">Search mics or venues<input type="search" data-filter="search" value="' + esc(filters.search) + '" placeholder="Name, venue, or borough"></label><label class="demo-label">Day<select data-filter="day" aria-label="Day">' + options([["all", "All days"], ...DAYS.map((day, index) => [index, day])], filters.day) + '</select></label><label class="demo-label">Borough<select data-filter="borough" aria-label="Borough">' + options([["all", "All boroughs"], ...BOROUGHS.map((borough) => [borough, borough])], filters.borough) + '</select></label><label class="demo-label">Entry fee<select data-filter="cost" aria-label="Entry fee">' + options([["all", "Any fee"], ["free", "Free"], ["five", "$5 or less"]], filters.cost) + '</select></label><label class="demo-label">Signup<select data-filter="signup" aria-label="Signup">' + options([["all", "Any signup"], ["In person", "In person"], ["Online", "Online"]], filters.signup) + '</select></label></div><div class="demo-row app-directory-toolbar"><label class="app-checkbox"><input type="checkbox" data-filter="saved"' + (filters.saved ? " checked" : "") + '> Saved only</label><div class="demo-actions">' + button("Reset filters", "reset-filters") + button("Download sample listings", "export-mics") + '</div></div><div class="demo-actions" aria-label="Directory view">' + ["list", "map", "both"].map((item) => '<button type="button" data-action="directory-view" data-id="' + item + '" aria-pressed="' + (view === item) + '">' + ({ list: "List", map: "Map", both: "Both" }[item]) + "</button>").join("") + '</div><div data-mic-results>' + renderResults() + "</div></section>";
  }
  function renderMap() {
    const rows = matching("all");
    return '<section class="app-borough-map" aria-label="Illustrative borough map"><div class="demo-row"><h3>Sample locations</h3><div class="demo-actions"><button type="button" data-action="zoom-out" aria-label="Zoom out"' + (zoom === 1 ? " disabled" : "") + '>−</button><button type="button" data-action="zoom-in" aria-label="Zoom in"' + (zoom === 2 ? " disabled" : "") + '>+</button>' + button("Show all boroughs", "map-reset") + '</div></div><div class="app-map-window"><div class="app-map-drawing" data-zoom="' + zoom + '"><svg viewBox="0 0 600 440" role="img" aria-label="Schematic map of New York City boroughs"><path class="map-land" d="M335 28L392 32L429 88L391 138L348 136L318 93Z M313 111L339 133L281 284L258 270Z M356 156L465 117L550 161L524 255L414 280L346 232Z M294 277L344 237L417 280L410 357L319 392L271 344Z M105 286L180 288L201 352L163 406L83 392L63 341Z"/><path class="map-river" d="M300 110L254 273M342 146L300 265M266 289L217 359"/></svg>' + BOROUGHS.map((borough) => {
      const count = rows.filter((mic) => mic.borough === borough).length;
      return '<button type="button" class="app-map-pin pin-' + boroughClass(borough) + '" data-action="filter-borough" aria-pressed="' + (filters.borough === borough) + '" data-id="' + esc(borough) + '" aria-label="Filter ' + esc(borough) + ': ' + count + ' sample mics"><strong>' + esc(borough) + '</strong><span>' + count + "</span></button>";
    }).join("") + '</div></div><p class="demo-muted">Illustrative borough view. These sample locations are not a navigational map.</p></section>';
  }
  function renderResults() {
    const rows = matching();
    const pages = Math.max(1, Math.ceil(rows.length / 6));
    page = Math.max(0, Math.min(page, pages - 1));
    const list = rows.slice(page * 6, page * 6 + 6);
    return '<p class="app-result-count" role="status" aria-live="polite">' + rows.length + (rows.length === 1 ? " sample mic" : " sample mics") + '</p><div class="app-directory-layout view-' + view + '">' + (view !== "list" ? renderMap() : "") +
      (view !== "map" ? '<section aria-label="Matching sample mics">' + (list.length ? '<ul class="app-list">' + list.map((mic) => '<li class="app-list-item"><div><p class="demo-muted">' + DAYS[mic.day] + " · " + timeLabel(mic.time) + '</p><h3>' + esc(mic.title) + '</h3><p>' + esc(mic.venue) + " · " + esc(mic.borough) + '</p><p class="demo-muted">' + (mic.cost === 0 ? "Free" : formatMoney(mic.cost)) + " · " + mic.minutes + " minutes · " + esc(mic.signup) + ' signup</p><div class="demo-actions">' + button("Details for " + mic.title, "mic-details", mic.id) + '<button type="button" data-action="save-mic" data-id="' + mic.id + '" aria-pressed="' + mic.saved + '">' + (mic.saved ? "Unsave " : "Save ") + esc(mic.title) + "</button></div></div></li>").join("") + '</ul><div class="demo-row app-pagination"><button type="button" data-action="mic-previous"' + (page === 0 ? " disabled" : "") + '>Previous page</button><span>Page ' + (page + 1) + " of " + pages + '</span><button type="button" data-action="mic-next"' + (page >= pages - 1 ? " disabled" : "") + '>Next page</button></div>' : '<div class="demo-empty"><h3>No matching mics.</h3><p>Change your filters or add a sample listing.</p>' + button("Show all sample mics", "reset-filters") + "</div>") + "</section>" : "") + "</div>";
  }
  function renderSubmissions() {
    return '<section class="demo-card"><div class="demo-row"><h3>Sample correction queue</h3>' + button("Back to directory", "back-directory") + '</div><p>Review the corrections made in this demo. Approving one updates its sample listing’s notes.</p>' + (state.submissions.length ? '<ul class="app-list">' + state.submissions.map((submission) => '<li class="app-list-item"><div><strong>' + esc(submission.title) + '</strong><p class="app-user-copy">' + esc(submission.text) + '</p><p class="demo-badge">' + esc(submission.status) + '</p></div>' + (submission.status === "Pending review" ? '<div class="demo-actions">' + button("Approve sample correction", "approve-correction", submission.id, false) + button("Dismiss correction", "dismiss-correction", submission.id) + "</div>" : "") + "</li>").join("") + "</ul>" : '<p class="demo-empty">No corrections yet. Open a listing and choose “Suggest a correction” to try it.</p>') + "</section>";
  }
  function showDialog(title, body) {
    const dialog = root.querySelector("[data-mic-dialog]");
    root.querySelector("[data-dialog-content]").innerHTML = '<div class="demo-row"><h3 id="mic-dialog-title">' + esc(title) + "</h3>" + button("Close", "close-dialog") + "</div>" + body;
    returnFocus = document.activeElement;
    dialog.showModal();
  }
  function micDetails(id) {
    const mic = state.listings.find((entry) => entry.id === id);
    if (!mic) return;
    showDialog(mic.title, '<div class="demo-stack"><p>' + esc(mic.venue) + " · " + esc(mic.borough) + '</p><dl class="app-facts"><div><dt>When</dt><dd>' + DAYS[mic.day] + " at " + timeLabel(mic.time) + '</dd></div><div><dt>Entry fee</dt><dd>' + (mic.cost === 0 ? "Free" : formatMoney(mic.cost)) + '</dd></div><div><dt>Stage time</dt><dd>' + mic.minutes + ' minutes</dd></div><div><dt>Signup</dt><dd>' + esc(mic.signup) + '</dd></div></dl><p class="app-user-copy">' + esc(mic.notes) + '</p><p class="demo-muted">This is a fictional listing. No seat or stage time can be reserved.</p>' + button("Suggest a correction", "suggest-correction", id) + "</div>");
  }
  function addMic() {
    const weekday = (new Date(today() + "T12:00:00").getDay() + 6) % 7;
    showDialog("Add a sample mic", '<form data-form="mic" class="demo-stack">' + errorBox + field("Mic name", "title", "", 'required maxlength="100"') + field("Venue name", "venue", "", 'required maxlength="100"') + '<label class="demo-label">Borough<select name="borough" aria-label="Borough">' + options(BOROUGHS.map((borough) => [borough, borough]), "Brooklyn") + '</select></label><label class="demo-label">Day<select name="day" aria-label="Day">' + options(DAYS.map((day, index) => [index, day]), weekday) + "</select></label>" + field("Start time", "time", "19:00", 'required type="time"') + field("Entry fee in dollars", "cost", "0", 'required type="number" min="0" max="1000" step="0.01" inputmode="decimal"') + '<label class="demo-label">Signup method<select name="signup" aria-label="Signup method"><option>In person</option><option>Online</option></select></label>' + field("Stage time in minutes", "minutes", "5", 'required type="number" min="1" max="60" step="1"') + '<button type="submit">Add sample listing</button><p class="demo-muted">The listing exists only in your demo session.</p></form>');
  }
  function onClick(event) {
    const control = event.target.closest("button");
    if (!control || !root.contains(control)) return;
    const action = control.dataset.action;
    const id = control.dataset.id;
    if (action === "mic-details") { micDetails(id); return; }
    if (action === "add-mic") { addMic(); return; }
    if (action === "close-dialog") { root.querySelector("[data-mic-dialog]").close(); return; }
    if (action === "suggest-correction") {
      const mic = state.listings.find((entry) => entry.id === id);
      root.querySelector("[data-dialog-content]").innerHTML = '<div class="demo-row"><h3 id="mic-dialog-title">Suggest a correction</h3>' + button("Close", "close-dialog") + '</div><p>' + esc(mic.title) + '</p><form data-form="correction" data-id="' + mic.id + '" class="demo-stack"><label class="demo-label">What should change?<textarea aria-label="What should change?" name="text" required minlength="5" maxlength="1000" rows="5"></textarea></label><button type="submit">Submit sample correction</button><p class="demo-muted">This goes to the demo’s sample review queue only.</p></form>';
      root.querySelector("textarea").focus(); return;
    }
    if (action === "reset-filters" || action === "map-reset") {
      if (action === "reset-filters") filters = { search: "", borough: "all", day: "all", cost: "all", signup: "all", saved: false };
      else { filters.borough = "all"; zoom = 1; }
      page = 0; message = ""; render(); return;
    }
    if (action === "filter-borough") { filters.borough = filters.borough === id ? "all" : id; page = 0; render(); return; }
    if (action === "directory-view") { view = id; render(); return; }
    if (action === "mic-previous" || action === "mic-next") { page += action === "mic-next" ? 1 : -1; root.querySelector("[data-mic-results]").innerHTML = renderResults(); return; }
    if (action === "zoom-in" || action === "zoom-out") { zoom = action === "zoom-in" ? 2 : 1; root.querySelector("[data-mic-results]").innerHTML = renderResults(); return; }
    if (action === "save-mic") {
      const mic = state.listings.find((entry) => entry.id === id); mic.saved = !mic.saved; message = mic.saved ? mic.title + " saved." : mic.title + " removed from saved mics."; save(); render(); return;
    }
    if (action === "review-submissions") { activeTab = "submissions"; message = ""; render(); return; }
    if (action === "back-directory") { activeTab = "directory"; message = ""; render(); return; }
    if (action === "approve-correction" || action === "dismiss-correction") {
      const submission = state.submissions.find((entry) => entry.id === id);
      if (!submission || submission.status !== "Pending review") return;
      submission.status = action === "approve-correction" ? "Approved" : "Dismissed";
      if (action === "approve-correction") {
        const mic = state.listings.find((entry) => entry.id === submission.micId);
        if (mic) mic.notes = submission.text + "\nFictional sample listing. This is not a real event.";
      }
      message = "Sample correction " + submission.status.toLowerCase() + "."; save(); render(); return;
    }
    if (action === "export-mics") {
      downloadFile("fictional-sample-mics.csv", csv([["Fictional sample mic", "Venue", "Borough", "Day", "Start", "Fee USD", "Signup"], ...matching().map((mic) => [mic.title, mic.venue, mic.borough, DAYS[mic.day], mic.time, (mic.cost / 100).toFixed(2), mic.signup])]), "text/csv;charset=utf-8");
      message = "Fictional sample listings downloaded."; root.querySelector(".demo-status").textContent = message;
    }
  }
  function onInput(event) {
    if (event.target.dataset.filter !== "search") return;
    filters.search = event.target.value; page = 0;
    root.querySelector("[data-mic-results]").innerHTML = renderResults();
  }
  function onChange(event) {
    const filter = event.target.dataset.filter;
    if (!filter || filter === "search") return;
    filters[filter] = filter === "saved" ? event.target.checked : event.target.value; page = 0;
    root.querySelector("[data-mic-results]").innerHTML = renderResults();
  }
  function onSubmit(event) {
    const form = event.target.closest("form");
    if (!form || !root.contains(form)) return;
    event.preventDefault();
    const data = new FormData(form);
    const text = (name) => String(data.get(name) || "").trim();
    if (form.dataset.form === "mic") {
      const cost = parseCents(data.get("cost"));
      if (cost === null || cost > 100000) { formError(form, "Enter a valid fee from $0 to $1,000."); return; }
      if (!text("title") || !text("venue")) { formError(form, "Add a mic name and venue."); return; }
      state.listings.push({ id: uid(), title: text("title"), venue: text("venue"), borough: text("borough"), day: Number(data.get("day")), time: text("time"), cost, signup: text("signup"), minutes: Number(data.get("minutes")), notes: "Fictional sample listing created in this demo. This is not a real event.", saved: false });
      filters = { search: text("title"), borough: "all", day: "all", cost: "all", signup: "all", saved: false }; page = 0; activeTab = "directory";
      message = "Your sample listing was added to this demo.";
    } else if (form.dataset.form === "correction") {
      if (text("text").length < 5) return;
      const mic = state.listings.find((entry) => entry.id === form.dataset.id);
      state.submissions.push({ id: uid(), micId: mic.id, title: mic.title, text: text("text"), status: "Pending review" });
      message = "Sample correction received. Open Review submissions to try approving it.";
    } else return;
    root.querySelector("[data-mic-dialog]").close(); save(); render();
  }
  root.addEventListener("click", onClick); root.addEventListener("submit", onSubmit); root.addEventListener("input", onInput); root.addEventListener("change", onChange);
  render();
  return () => { root.removeEventListener("click", onClick); root.removeEventListener("submit", onSubmit); root.removeEventListener("input", onInput); root.removeEventListener("change", onChange); };
}

export const appDemos = {
  "Showrunner-ICanRunAShow": showrunnerDemo,
  "the-trip-handler": tripDemo,
  "Bill-Spilt": billDemo,
  "nycstandupopenmicmaster": micDemo,
};
