// Small, local demonstrations of one workflow per project. Never submit visitor input.
const panel = document.querySelector("[data-demo]");
// The gallery groups artwork separately. Demo steps refer to original catalog indexes.
const frames = [...document.querySelectorAll(".project-page-frame")]
  .sort((a, b) => Number(a.dataset.view) - Number(b.dataset.view));
const controls = panel.querySelector(".demo-controls");
const result = panel.querySelector("output");
const imageLink = panel.querySelector(".demo-image");
const caption = panel.querySelector(".demo-caption");
let current = 0;
let interval;

function show(index) {
  current = (index + frames.length) % frames.length;
  const frame = frames[current];
  const image = frame.querySelector("img").cloneNode();
  image.loading = "eager";
  image.sizes = "(max-width: 760px) 90vw, 620px";
  imageLink.classList.toggle("is-portrait", Number(image.getAttribute("height")) > Number(image.getAttribute("width")));
  imageLink.replaceChildren(image);
  imageLink.href = image.src;
  caption.textContent = `${current + 1} / ${frames.length} · ${frame.querySelector("figcaption strong").textContent}`;
}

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

function choices(items, onChange) {
  const buttons = items.map((name, index) => button(name, () => {
    buttons.forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
    onChange(name, index);
  }));
  buttons[0].click();
}

function sequence(steps) {
  let index = 0;
  const next = button(steps[0][0], () => {
    index = (index + 1) % steps.length;
    next.textContent = steps[index][0];
    say(steps[index][1], steps[index][2]);
  });
  say(steps[0][1], steps[0][2]);
}

function checklist(items, describe, selected = []) {
  const active = new Set(selected);
  function update() {
    say(describe([...active], items.filter(item => !active.has(item))));
  }
  for (const item of items) {
    const toggle = button(item, el => {
      if (active.has(item)) active.delete(item);
      else active.add(item);
      el.setAttribute("aria-pressed", String(active.has(item)));
      update();
    });
    toggle.setAttribute("aria-pressed", String(active.has(item)));
  }
  update();
}

function request(options, views) {
  let service;
  choices(options, name => {
    service = name;
    say(`${name} selected. Preview how a request reaches the owner.`, views[0]);
  });
  button("Preview request", () => say(`Sample inbox\n${service} · Awaiting review\nNothing was sent or booked.`, views[1]));
}

const examples = {
  HVACCodeCheck: ["Compare a written quote", 0, () => {
    checklist(["Permit", "Sizing calculation", "Labor warranty", "Parts warranty"], (yes, no) =>
      `${yes.length} of 4 items in writing\n${no.length ? "Ask about " + no.join(", ").toLowerCase() + "." : "All four sample items are covered."}`);
  }],
  toographic4u: ["Build a sample bag", 0, () => {
    const bag = [];
    const render = () => {
      const lines = [...new Set(bag)].map(item => item + " × " + bag.filter(entry => entry === item).length);
      say(bag.length ? `Bag · ${bag.length}\n${lines.join("\n")}` : "Your bag is empty. Checkout is disabled.");
    };
    for (const item of ["Tee", "Hoodie", "Crewneck"]) button("Add " + item, () => {
      bag.push(item);
      render();
    });
    button("Remove last", () => { bag.pop(); render(); });
    render();
  }],
  "pixelatedrecordsnyc-old-layout": ["Tour the record shop", 0, () => {
    choices(["Street", "Inside", "Bar menu"], (_, i) => say([
      "Start at the storefront. Step inside to explore the room.",
      "From the record bins, head to the bar or back outside.",
      "Open the image for a closer look at the menu.",
    ][i], i));
  }],
  FreeScript: ["Format a script line", 1, () => {
    const line = field("Your line", "The last train pulls away.");
    const render = () => {
      const text = line.value.trim() || "…";
      say(result.dataset.mode === "Character" ? text.toUpperCase() : text);
    };
    choices(["Action", "Character", "Dialogue"], (name, index) => {
      result.dataset.mode = name;
      show(index ? 3 : 1);
      render();
    });
    line.oninput = render;
  }],
  "BriefBooth.com": ["Preview an inquiry", 1, () => request(["Website", "App", "Software"], [1, 2])],
  "Showrunner-ICanRunAShow": ["Run the cue list", 1, () => sequence([
    ["Start show", "Stand by · House lights", 2], ["Cue host", "House lights down · Intro music", 1],
    ["Cue first act", "Host on stage · First act standing by", 6], ["Finish show", "First act on stage · Timer running", 8],
  ])],
  "The-Bit-Binder": ["Build a comedy set", 1, () => {
    checklist(["Night bus", "The neighbor", "Lost keys"], bits =>
      bits.length ? bits.map((name, i) => `${i + 1}. ${name}`).join("\n") : "Pick bits in the order you want to perform them.");
    button("Rehearse set", () => { if (controls.querySelector('[aria-pressed="true"]')) show(3); else say("Select a bit to rehearse."); });
  }],
  "the-trip-handler": ["Cast a dinner vote", 1, () => {
    const meals = ["Tacos", "Pizza", "Noodles"];
    choices(meals, (_, i) => {
      const counts = [2, 2, 1];
      counts[i]++;
      say(meals.map((name, j) => `${name}  ${"● ".repeat(counts[j])}${counts[j]}`).join("\n"));
    });
  }],
  "Role-Call": ["Extract a cast list", 2, () => {
    const script = field("Scene with uppercase speaker names", "INT. CAFE – DAY\nMIRA\nYou came.\nJULES\nOf course.", true);
    button("Find speakers", () => {
      const names = script.value.split("\n").map(s => s.trim()).filter(s => /^[A-Z][A-Z '-]*$/.test(s));
      say([...new Set(names)].join(" · ") || "Put each speaker’s name on a separate uppercase line.", 1);
    });
    say("This sample reads uppercase names from your scene.");
  }],
  "Bill-Spilt": ["Split a shared bill", 3, () => {
    choices(["2 roommates", "3 roommates", "4 roommates"], (_, i) =>
      say(`Each person covers ${["50%", "one third", "25%"][i]}.\nIf you paid the bill, ${["one roommate owes", "two roommates each owe", "three roommates each owe"][i]} you one share.`, 1));
  }],
  MyGigCalendar: ["Make a fan listing", 1, () => {
    const gig = field("Show name", "Friday Night Live");
    const venue = field("Venue", "The Side Room");
    button("Preview listing", () => say([gig.value.trim() || "Untitled show", venue.value.trim() || "Venue pending", "Friday · 8 pm"].join("\n"), 6));
    say("Change the show details to preview a public calendar entry.");
  }],
  bleepkit: ["Mask a caption", 0, () => {
    const words = ["Well", "that", "was", "wild"];
    checklist(words, masked => words.map(word => masked.includes(word) ? "••••" : word).join(" ") + ".\nTap words to hide or reveal them. Caption only.");
  }],
  dictype: ["Test typing speed", 1, () => {
    const text = field("Sample transcript", "A thought becomes a line of text.");
    let delay;
    choices(["Slow", "Medium", "Fast"], (name, i) => {
      clearInterval(interval);
      delay = [130, 70, 25][i];
      say(name + " typing · Play the transcript without using a microphone.");
    });
    button("Play transcript", () => {
      clearInterval(interval);
      const chars = Array.from(text.value || "…");
      say("");
      interval = setInterval(() => {
        result.textContent += chars.shift();
        if (!chars.length) clearInterval(interval);
      }, delay);
    });
  }],
  "micro-short-website": ["Explore the film", 0, () => {
    choices(["Festival honors", "Cast", "Crew"], (label, i) => say(label + " · Open the original page image to read the credits.", i + 1));
  }],
  nycstandupopenmicmaster: ["Filter a sample directory", 1, () => {
    choices(["All", "Brooklyn", "Queens"], (_, i) => {
      const listings = ["Brooklyn · Monday · 7 pm", "Queens · Tuesday · 8 pm"];
      say("Fictional listings\n" + (i ? listings[i - 1] : listings.join("\n")), i ? 2 : 1);
    });
  }],
  "Open-Micer-Timer": ["Run a ten-second set", 3, () => {
    let remaining = 10000;
    let end;
    const go = button("Start timer", () => {
      if (interval) {
        remaining = Math.max(0, end - performance.now());
        clearInterval(interval);
        interval = null;
        go.textContent = "Resume";
        return;
      }
      end = performance.now() + (remaining || 10000);
      go.textContent = "Pause";
      let previous;
      interval = setInterval(() => {
        remaining = Math.max(0, end - performance.now());
        const seconds = Math.ceil(remaining / 1000);
        if (seconds === previous) return;
        previous = seconds;
        say(seconds ? "00:" + String(seconds).padStart(2, "0") + (seconds <= 3 ? " · Wrap up" : "") : "Time’s up", seconds ? (seconds <= 3 ? 1 : 2) : 7);
        if (!seconds) { clearInterval(interval); interval = null; go.textContent = "Start again"; }
      }, 100);
    });
    say("00:10 · Try the short countdown.");
  }],
  PinsAndNeedlesComedyWebsite: ["Review audience prompts", 1, () => {
    const prompt = field("Audience suggestion", "A disastrous first date");
    button("Preview in queue", () => say("Awaiting review\n" + (prompt.value.trim() || "No suggestion entered"), 2));
    say("The producer can review suggestions before the show.");
  }],
  usbmic: ["Route a sample mix", 1, () => {
    checklist(["Host", "Guest", "Room"], selected => "Monitor mix · " + (selected.join(" + ") || "Muted") +
      "\nSimulated routing only. No audio is recorded.", ["Host"]);
  }],
  taylordrewwebsite: ["Edit a show listing", 0, () => {
    const title = field("Sample show", "The Late Set");
    const venue = field("Room", "Upstairs");
    choices(["Friday", "Saturday"], day => {
      const preview = () => say((title.value.trim() || "Untitled") + "\n" + day + " · 8 pm · " + (venue.value.trim() || "Room pending"));
      title.oninput = venue.oninput = preview;
      preview();
    });
    button("View mobile site image", () => show(1));
  }],
  tlcmassagewellness: ["Preview a treatment request", 9, () => request(["First visit", "Return visit"], [9, 13])],
  vlognudge: ["Plan a day of clips", 1, () => {
    checklist(["Morning", "Afternoon", "Evening"], clips => {
      show(clips.length ? 2 : 1);
      return `${clips.length} of 3 sample clips logged.\n${clips.join(" · ") || "Tap a time to add a clip to the timeline."}`;
    });
  }],
};

const [title, start, setup] = examples[panel.dataset.demo];
panel.querySelector("h2").textContent = title;
function reset() {
  clearInterval(interval);
  interval = null;
  controls.replaceChildren();
  delete result.dataset.mode;
  show(start);
  setup();
}
const trigger = document.querySelector(".demo-trigger");
function openDemo() {
  if (panel.hidden) {
    reset();
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
  }
  panel.focus({ preventScroll: true });
  panel.scrollIntoView({ block: "start" });
}
trigger.hidden = false;
trigger.onclick = openDemo;
panel.querySelector(".demo-back").onclick = () => show(current - 1);
panel.querySelector(".demo-next").onclick = () => show(current + 1);
panel.querySelector(".demo-reset").onclick = reset;
panel.querySelector(".demo-close").onclick = () => {
  clearInterval(interval);
  panel.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  if (location.hash === "#demo") history.replaceState(null, "", location.pathname + location.search);
  trigger.focus();
};
if (location.hash === "#demo") openDemo();
