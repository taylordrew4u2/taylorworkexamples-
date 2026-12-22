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

  function choices(items, onChange) {
    const buttons = items.map((name, index) => button(name, () => {
      buttons.forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
      onChange(name, index);
    }));
    buttons[0].click();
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
    "Role-Call": ["Extract a cast list", 2, () => {
      const script = field("Scene with uppercase speaker names", "INT. CAFE – DAY\nMIRA\nYou came.\nJULES\nOf course.", true);
      button("Find speakers", () => {
        const names = script.value.split("\n").map(s => s.trim()).filter(s => /^[A-Z][A-Z '-]*$/.test(s));
        say([...new Set(names)].join(" · ") || "Put each speaker’s name on a separate uppercase line.", 1);
      });
      say("This sample reads uppercase names from your scene.");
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
    vlognudge: ["Plan a day of clips", 1, () => {
      checklist(["Morning", "Afternoon", "Evening"], clips => {
        show(clips.length ? 2 : 1);
        return `${clips.length} of 3 sample clips logged.\n${clips.join(" · ") || "Tap a time to add a clip to the timeline."}`;
      });
    }],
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
