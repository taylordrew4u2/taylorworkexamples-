import { downloadFile } from "./demo-shared.js";

// Browser-only samples. All images are part of this static release.
function mount(root, context) {
  const panel = root.querySelector("#demo");
  const frames = [...panel.querySelectorAll("template")];
  const controls = panel.querySelector(".demo-controls");
  const result = panel.querySelector("output");
  const imageLink = panel.querySelector(".demo-image");
  const caption = panel.querySelector(".demo-caption");
  let current = 0;
  let interval;

  function show(index) {
    current = (index + frames.length) % frames.length;
    const frame = frames[current];
    const image = frame.content.querySelector("img").cloneNode();
    imageLink.classList.toggle("is-portrait", image.height > image.width);
    imageLink.replaceChildren(image);
    imageLink.href = image.src;
    caption.textContent = `${current + 1} / ${frames.length} · ${frame.dataset.label}`;
  }
  panel.querySelector(".demo-back").onclick = () => show(current - 1);
  panel.querySelector(".demo-next").onclick = () => show(current + 1);
  panel.hidden = false;
  function say(text, frame) {
    result.textContent = text;
    if (frame !== undefined) show(frame);
  }

  function button(label, action) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    if (action) el.onclick = () => action(el);
    controls.append(el);
    return el;
  }

  function field(label, value, multiline = false) {
    const wrapper = document.createElement("label");
    wrapper.textContent = label;
    const input = document.createElement(multiline ? "textarea" : "input");
    input.value = value;
    input.maxLength = multiline ? 600 : 80;
    wrapper.append(input);
    controls.append(wrapper);
    return input;
  }

  function session(seed) {
    const store = context.store(seed);
    const data = store.load();
    return [data, () => store.save(data)];
  }

  function block(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    controls.append(element);
    return element;
  }

  function options(items, currentValue, change) {
    const buttons = items.map(name => button(name, () => {
      select(name);
      change(name);
    }));
    function select(value) {
      buttons.forEach((el, i) => el.setAttribute("aria-pressed", String(items[i] === value)));
    }
    select(currentValue);
    return select;
  }

  function quote() {
    const checks = [
      ["Permit and final inspection", 18],
      ["Manual J sizing calculation", 14],
      ["Length of labor warranty", 14],
      ["Parts and compressor warranty terms", 12],
      ["Who registers the warranty and when", 10],
      ["Plan for replacing or reusing refrigerant lines", 10],
      ["Electrical work included in the price", 9],
      ["Separate equipment and labor costs", 7],
      ["Refrigerant recovery and old unit removal", 6],
    ];
    const [state, save] = session({ checked: [] });
    const inputs = checks.map(([name], i) => {
      const label = block("label", name);
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = state.checked.includes(i);
      input.onchange = update;
      label.prepend(input);
      return input;
    });
    const meter = block("progress", "");
    meter.max = 100;
    meter.setAttribute("aria-label", "Scope score");
    function update() {
      state.checked = inputs.flatMap((input, i) => input.checked ? [i] : []);
      meter.value = state.checked.reduce((sum, i) => sum + checks[i][1], 0);
      say(`Scope score ${meter.value}/100 · ${state.checked.length} of 9 in writing\n` +
        (meter.value === 100 ? "All nine items are documented." : "Ask about unchecked items before signing.") +
        " This score measures written coverage only.");
      save();
    }
    button("Print checklist", () => window.print());
    button("Clear answers", () => { inputs.forEach(input => { input.checked = false; }); update(); });
    update();
  }

  function shop() {
    const [state, save] = session({ bag: [], category: "Everything" });
    const items = { "Funny T-shirts": "Tee", "Baby tees": "Baby tee", Hoodies: "Hoodie", Crewnecks: "Crewneck" };
    block("small", "Too Graphic 4U · Sample collection");
    options(["Everything", ...Object.keys(items)], state.category, name => {
      state.category = name;
      render();
    });
    const cards = Object.entries(items).map(([category, item]) => {
      const add = button("Add " + item, () => { state.bag.push(item); render(); });
      add.className = "shop-item";
      return { category, add };
    });
    const remove = button("Remove last", () => { state.bag.pop(); render(); });
    const clear = button("Empty bag", () => { state.bag = []; render(); });
    function render() {
      for (const {category, add} of cards) add.hidden = state.category !== "Everything" && category !== state.category;
      clear.disabled = remove.disabled = !state.bag.length;
      const lines = [...new Set(state.bag)].map(item => item + " × " + state.bag.filter(entry => entry === item).length);
      say((state.bag.length ? `Bag · ${state.bag.length}\n${lines.join("\n")}\n` : "Your bag is empty. ") + "Checkout is disabled.");
      save();
    }
    render();
  }

  function scriptBreakdown() {
    const [state, save] = session({ text: "INT. CAFE – DAY\nMIRA\nYou came.\nJULES\nOf course.", analyzed: false });
    const script = field("Scene with uppercase speaker names", state.text, true);
    let shots = [];
    function analyze() {
      const scenes = [];
      const cast = new Set();
      for (const line of script.value.split("\n").map(s => s.trim())) {
        if (/^(INT\.?\/EXT|INT|EXT|I\/E)\.?\s/i.test(line)) scenes.push(line);
        else if (/^[A-Z][A-Z '-]*(?:\s*\((?:V\.O\.|O\.S\.|CONT'D)\))?$/.test(line)
          && !/^(FADE IN|FADE OUT|THE END)$/.test(line)) cast.add(line.split("(")[0].trim());
      }
      shots = scenes.flatMap((scene, i) => [`${i + 1}A  Wide · ${scene}`, `${i + 1}B  Close-up · ${scene}`]);
      say((cast.size ? "Cast · " + [...cast].join(" · ") : "Put each speaker’s name on a separate uppercase line.") +
        (shots.length ? "\nSuggested shots\n" + shots.join("\n") : "\nStart a scene with INT. or EXT. to generate shots."), 1);
      exportShots.disabled = !shots.length;
      state.analyzed = true;
      save();
    }
    button("Find speakers", analyze);
    const exportShots = button("Download shot list", () => downloadFile("shot-list.txt", result.textContent));
    script.oninput = () => {
      state.text = script.value;
      state.analyzed = false;
      save();
      exportShots.disabled = true;
      say("Find speakers to refresh the cast and shot list.", 2);
    };
    if (state.analyzed) analyze();
    else script.oninput();
  }

  function captions() {
    const [state, save] = session({ text: "Well that was wild", masked: [], mode: "Bleep" });
    const text = field("Sample caption", state.text);
    const row = block("div", "");
    row.className = "caption-tokens";
    options(["Bleep", "Mute"], state.mode, mode => { state.mode = mode; render(); });
    const detect = button("Flag sample profanity", () => {
      state.masked = words().flatMap((word, i) => /\b(damn|hell|shit|fuck)\b/i.test(word) ? [i] : []);
      render();
      result.textContent += "\n" + state.masked.length + " matched in the sample dictionary.";
    });
    detect.title = "Replaces the selection with sample dictionary matches";
    const reset = button("Reveal all", () => { state.masked = []; render(); });
    const exportText = button("Export captions", () => downloadFile("captions.txt", caption()));
    function words() { return state.text.match(/\S+/g) || []; }
    function caption() { return words().map((word, i) => state.masked.includes(i) ? (state.mode === "Bleep" ? "••••" : "[muted]") : word).join(" "); }
    function render() {
      save();
      reset.disabled = !state.masked.length;
      exportText.disabled = !words().length;
      [...row.children].forEach((el, i) => el.setAttribute("aria-pressed", String(state.masked.includes(i))));
      say((caption() || "Enter a caption.") + "\nTap words to censor them. Text preview only.");
    }
    text.oninput = () => { state.text = text.value; state.masked = []; rebuild(); };
    function rebuild() {
      row.replaceChildren();
      words().forEach((word, i) => row.append(button(word, () => {
        state.masked = state.masked.includes(i) ? state.masked.filter(n => n !== i) : [...state.masked, i];
        render();
      })));
      render();
    }
    rebuild();
  }

  function typing() {
    const [state, save] = session({ text: "A thought becomes a line of text.", speed: "Medium" });
    const text = field("Sample transcript", state.text);
    const speeds = { Slow: 25, Medium: 65, Fast: 110 };
    let chars = [];
    options(Object.keys(speeds), state.speed, speed => { state.speed = speed; reset(); });
    const play = button("Play transcript", () => {
      chars = Array.from(text.value);
      say("");
      run();
    });
    const pause = button("Pause", () => {
      if (pause.textContent === "Resume") run();
      else { clearInterval(interval); pause.textContent = "Resume"; }
    });
    function run() {
      clearInterval(interval);
      pause.disabled = false;
      pause.textContent = "Pause";
      interval = setInterval(() => {
        result.textContent += chars.shift();
        if (!chars.length) { clearInterval(interval); pause.disabled = true; }
      }, 12000 / speeds[state.speed]);
    }
    function reset() {
      clearInterval(interval);
      state.text = text.value;
      play.disabled = !text.value.trim();
      pause.disabled = true;
      pause.textContent = "Pause";
      say(speeds[state.speed] + " WPM · Preview typing here without a microphone.");
      save();
    }
    text.oninput = reset;
    button("Stop and rewind", reset);
    reset();
  }

  function journal() {
    const [state, save] = session({ clips: [], note: "" });
    const times = ["Morning", "Afternoon", "Evening"];
    const progress = block("progress", "");
    progress.max = times.length;
    progress.setAttribute("aria-label", "Daily clips");
    const toggles = times.map(time => button(time, () => {
      state.clips = state.clips.includes(time) ? state.clips.filter(c => c !== time) : [...state.clips, time];
      update();
    }));
    const note = field("Today’s note", "");
    note.value = state.note;
    let viewingTimeline = false;
    note.oninput = () => {
      state.note = note.value;
      save();
      if (viewingTimeline) showTimeline();
    };
    const timeline = button("View timeline", showTimeline);
    function showTimeline() {
      viewingTimeline = true;
      say("Today\n" + ordered().map(time => time + " · Sample clip").join("\n") + "\n" + note.value, 2);
    }
    button("Today", update);
    function ordered() { return times.filter(t => state.clips.includes(t)); }
    function update() {
      viewingTimeline = false;
      progress.value = state.clips.length;
      toggles.forEach((el, i) => el.setAttribute("aria-pressed", String(state.clips.includes(times[i]))));
      timeline.disabled = !state.clips.length;
      const next = times.find(time => !state.clips.includes(time));
      say(`${state.clips.length} of 3 sample clips logged.\n` + (next ? next + " check-in · Tap a time to log or remove a sample clip." : "All three moments logged."), 1);
      save();
    }
    update();
  }

  const examples = {
    HVACCodeCheck: ["HVAC Replacement Quote Checklist", 0, quote],
    toographic4u: ["Nobody was happy in 2004.", 0, shop],
    "Role-Call": ["Scenes & shot list", 2, scriptBreakdown],
    bleepkit: ["Censor controls", 0, captions],
    dictype: ["Speak. Watch it type.", 1, typing],
    vlognudge: ["Keep the little things.", 1, journal],
  };
  const [title, start, setup] = examples[context.project.id];
  panel.querySelector("h2").textContent = title;
  show(start);
  setup();
  return () => clearInterval(interval);
}

export const sampleDemos = {
  HVACCodeCheck: mount, toographic4u: mount, "Role-Call": mount,
  bleepkit: mount, dictype: mount, vlognudge: mount,
};
