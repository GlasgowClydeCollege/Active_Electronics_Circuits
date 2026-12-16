const supplementaryLabs = {
  noise: {
    title: "Lab · Resistor thermal noise",
    modes: [["noise", "Thermal noise"]],
    controls: [
      ["Resistance", 10000, 1000, 100000, 1000, " Ω"],
      ["Temperature", 300, 200, 500, 10, " K"],
      ["Equivalent noise bandwidth", 20000, 1000, 100000, 1000, " Hz"]
    ],
    hint: "Calculate the open-circuit RMS noise voltage. The resistor noise source is random, so neither a directional current animation nor a deterministic oscilloscope waveform is implied.",
    quiz: [{q:"Quadrupling resistance while temperature and bandwidth are fixed makes RMS noise voltage:", options:["Twice as large","Four times as large","Unchanged"], answer:0, why:"RMS thermal noise voltage is proportional to the square root of resistance."}]
  },
  basic: {
    title: "Lab · Basic op-amp configurations",
    modes: [["inverting", "Inverting"], ["noninverting", "Non-inverting"], ["follower", "Voltage follower"], ["summer", "Inverting summer"]],
    controls: [
      ["Input 1 peak", 0.5, 0.1, 1, 0.1, " V"],
      ["Feedback resistance Rf", 20000, 1000, 100000, 1000, " Ω"],
      ["Input 2 peak (summer)", 0.2, 0, 1, 0.1, " V"]
    ],
    hint: "Select each circuit, vary Rf and compare the two traces. Input resistors and Rg are 10 kΩ; the summer inputs are in-phase 1 kHz sinusoids. Rf is not used by the follower. The ideal output is clipped at ±10 V for illustration.",
    quiz: [{q:"With equal 10 kΩ input resistors and Rf = 20 kΩ, a summer produces:", options:["−2(V1 + V2)","V1 + V2","−(V1 + V2)/2"], answer:0, why:"Each input contributes −Rf/Rin times its voltage."},{q:"What feedback connection makes a voltage follower?", options:["Output directly to the inverting input","Output directly to the non-inverting input","No output feedback"], answer:0, why:"Negative feedback forces the output to follow the non-inverting input."},{q:"For Rf = 20 kΩ and Rg = 10 kΩ, the non-inverting gain is:", options:["+3","−2","+2"], answer:0, why:"The ideal gain is 1 + Rf/Rg = 3."}]
  },
  differential: {
    title: "Lab · Differentiator and difference amplifier",
    modes: [["differentiator", "Inverting differentiator"], ["difference", "Difference amplifier"]],
    controls: [
      ["Input 1 peak", 0.5, 0.1, 1, 0.1, " V"],
      ["Feedback resistance Rf / R2", 20000, 1000, 100000, 1000, " Ω"],
      ["Input 2 peak (difference)", 0.5, -1, 1, 0.1, " V"]
    ],
    hint: "The differentiator uses C = 10 nF and a 1 kHz sine wave. The difference amplifier uses R1 = R3 = 10 kΩ and matched R2 = R4; both inputs are in-phase 1 kHz sinusoids. The ideal output is clipped at ±10 V for illustration.",
    quiz: [{q:"For a sinusoidal input, an ideal inverting differentiator shifts output phase by:", options:["−90°","+90°","0°"], answer:0, why:"H(jω) = −jωRfC, so the output lags by 90°."},{q:"With matched ratios, equal inputs to a difference amplifier give:", options:["Zero ideal output","Twice the input","An infinite output"], answer:0, why:"The matched circuit amplifies V2 − V1."}]
  },
  passive: {
    title: "Lab · Passive filters and loading",
    modes: [["rc-low", "RC low-pass"], ["rc-high", "RC high-pass"], ["lr-low", "LR low-pass"], ["lr-high", "LR high-pass"]],
    controls: [
      ["Resistance R", 10000, 1000, 100000, 1000, " Ω"],
      ["C (nF) or L (mH)", 10, 1, 100, 1, ""],
      ["Test frequency", 1000, 10, 20000, 10, " Hz"],
      ["Load resistance RL (0 = disconnected)", 0, 0, 100000, 1000, " Ω"]
    ],
    hint: "Choose an RC or LR circuit and sweep frequency. The component control is in nF for RC and mH for LR. RL = 0 disconnects the load; otherwise it is connected across the output. The model uses ideal components and a zero-impedance source.",
    quiz: [{q:"In a series RC low-pass, the output is measured across:", options:["The capacitor","The series resistor","The signal generator only"], answer:0, why:"The capacitor shunts increasing high-frequency current to ground."},{q:"What happens to the pole of an RC low-pass when a finite resistive load is connected across its output?", options:["It rises","It falls to zero","It never changes"], answer:0, why:"The resistance seen by the capacitor falls to R parallel RL."},{q:"For a series LR circuit, which output makes a high-pass filter?", options:["Across the inductor","Across the resistor","Across the entire source"], answer:0, why:"The inductor impedance increases with frequency, so its share of the voltage rises."}]
  }
};

function supplementaryModel(key, mode, values) {
  if (key === "noise") {
    const [r, t, bandwidth] = values;
    return {readings: [["RMS noise", `${(Math.sqrt(4 * 1.380649e-23 * t * r * bandwidth) * 1e6).toFixed(3)} µV`], ["Noise bandwidth", `${bandwidth.toLocaleString()} Hz`]]};
  }
  if (key === "passive") {
    const [r, component, frequency, load] = values;
    const omega = 2 * Math.PI * frequency;
    const reactive = mode.startsWith("rc") ? 1 / (omega * component * 1e-9) : omega * component * 1e-3;
    let zr = 0, zi = 0, yr = load ? 1 / load : 0, yi = 0;
    if (mode === "rc-low") { zr = r; yi = 1 / reactive; }
    if (mode === "rc-high") { zi = -reactive; yr += 1 / r; }
    if (mode === "lr-low") { zi = reactive; yr += 1 / r; }
    if (mode === "lr-high") { zr = r; yi = -1 / reactive; }
    const dr = 1 + zr * yr - zi * yi, di = zr * yi + zi * yr;
    const gain = 1 / Math.hypot(dr, di), phase = -Math.atan2(di, dr);
    const parallel = load ? r * load / (r + load) : r;
    const corner = mode.startsWith("rc") ? 1 / (2 * Math.PI * parallel * component * 1e-9) : parallel / (2 * Math.PI * component * 1e-3);
    return {input: 1, output: gain, phase, readings: [["Gain magnitude", gain.toFixed(3)], ["Phase", `${(phase * 180 / Math.PI).toFixed(1)}°`], ["Pole frequency", `${Math.round(corner).toLocaleString()} Hz`]]};
  }
  const [v1, rf, v2] = values;
  const ratio = rf / 10000;
  let output;
  let phase = 0;
  if (mode === "inverting") output = -ratio * v1;
  else if (mode === "noninverting") output = (1 + ratio) * v1;
  else if (mode === "follower") output = v1;
  else if (mode === "summer") output = -ratio * (v1 + v2);
  else if (mode === "difference") output = ratio * (v2 - v1);
  else { output = 2 * Math.PI * 1000 * rf * 10e-9 * v1; phase = -Math.PI / 2; }
  const clipped = Math.abs(output) > 10;
  return {input: v1, output, phase, readings: [["Ideal output peak", `${Math.abs(output).toFixed(2)} V`], ["Scope display", clipped ? "Clipped at ±10 V" : "Within ±10 V"], ["Input frequency", "1 kHz"]]};
}

function supplementarySchematic(key, mode, id, values = []) {
  const wire = d => `<path class="wire" d="${d}"/>`;
  const text = (x, y, value) => `<text x="${x}" y="${y}">${value}</text>`;
  const res = (x, y, label) => `${wire(`M${x} ${y}h5 l5 -7 6 14 6 -14 6 14 6 -14 5 7h7`)}${text(x + 8, y - 12, label)}`;
  const resV = (x, y, label) => `${wire(`M${x} ${y}v5 l-7 5 14 6 -14 6 14 6 -14 6 7 5v7`)}${text(x + 13, y + 26, label)}`;
  const cap = (x, y, label) => `${wire(`M${x} ${y}h19 m0 -10v20 m8 -20v20 m0 -10h19`)}${text(x + 16, y - 14, label)}`;
  const capV = (x, y, label) => `${wire(`M${x} ${y}v19 m-10 0h20 m-20 8h20 m-10 0v19`)}${text(x + 13, y + 25, label)}`;
  const coil = (x, y, label) => `${wire(`M${x} ${y}c0 -12 12 -12 12 0 c0 -12 12 -12 12 0 c0 -12 12 -12 12 0 c0 -12 10 -12 10 0`)}${text(x + 15, y - 18, label)}`;
  const coilV = (x, y, label) => `${wire(`M${x} ${y}c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 10 0 10`)}${text(x + 13, y + 25, label)}`;
  const ground = (x, y) => `<path class="ground" d="M${x} ${y}v8 m-10 0h20 m-16 5h12 m-9 5h6"/>`;
  const node = (x, y) => `<circle class="junction" cx="${x}" cy="${y}" r="3"/>`;
  const source = (x, y, label) => `<circle class="component" cx="${x}" cy="${y}" r="13"/>${text(x - 5, y + 4, "∿")}${text(x - 12, y - 20, label)}${wire(`M${x} ${y + 13}v12`)}${ground(x, y + 25)}`;
  const flow = (type, d) => `<path class="${type}-flow" d="${d}" marker-end="url(#${id}-${type})"/>`;
  const defs = `<defs><marker id="${id}-signal" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#16835d"/></marker><marker id="${id}-current" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#a77700"/></marker></defs>`;
  let base = "", flows = "";
  if (key === "noise") {
    base = `${text(18, 30, "Open-circuit equivalent noise voltage")}${res(220, 125, "R")}${wire("M100 125H220 M266 125H400 M400 125V165 M400 205V245H100V165 M100 125V135")}${ground(100, 245)}
      <circle class="component" cx="100" cy="150" r="15"/>${text(85, 115, "en")}${text(96, 155, "∿")}<circle class="component" cx="400" cy="185" r="20"/>${text(394, 190, "V")}${text(280, 225, "Ideal high-impedance RMS meter")}`;
  } else if (key === "passive") {
    const series = mode === "rc-low" || mode === "lr-high" ? res(180, 110, "R") : mode === "rc-high" ? cap(180, 110, "C") : coil(180, 110, "L");
    const shunt = mode === "rc-low" ? capV(300, 160, "C") : mode === "lr-high" ? coilV(300, 160, "L") : resV(300, 160, "R");
    const loadBranch = values[3] ? `${wire("M400 110V160 M400 206V245")}${resV(400, 160, "RL")}${ground(400, 245)}` : `${wire("M400 110V145")}<circle class="component" cx="400" cy="149" r="4"/>${text(410, 155, "RL disconnected")}`;
    base = `${source(60, 110, "Vin")}${wire("M73 110H180 M226 110H450 M300 110V160 M300 206V245")}${series}${shunt}${loadBranch}${ground(300, 245)}${node(300, 110)}${node(400, 110)}${text(430, 98, "Vout")}`;
    flows = flow("signal", "M75 110H445") + flow("current", "M75 110H300V245") + (values[3] ? flow("current", "M300 110H400V245") : "");
  } else {
    const amp = `<path class="opamp" d="M360 100L440 150L360 200Z"/>${text(369, 119, "−")}${text(369, 190, "+")}${text(387, 154, "U1")}${text(18, 25, "U1: ± supplies; ideal input currents are zero")}`;
    base = `${amp}${wire("M440 150H540")}${text(500, 137, "Vout")}`;
    if (mode === "noninverting" || mode === "follower") {
      base += `${source(50, 175, "Vin")}${wire("M63 175H360 M360 125H310")}`;
      if (mode === "follower") {
        base += `${wire("M310 125V65H490V150")}${node(490, 150)}`;
        flows = flow("signal", "M65 175H355L440 150H530") + flow("signal", "M490 150V65H310V125");
      } else {
        base += `${wire("M310 125V65H335 M381 65H490V150 M310 125V220 M310 266V280")}${res(335, 65, "Rf")}${resV(310, 220, "Rg")}${ground(310, 280)}${node(310, 125)}${node(490, 150)}`;
        flows = flow("signal", "M65 175H355L440 150H530") + flow("current", "M490 150V65H310V280");
      }
    } else {
      const inputPart = mode === "differentiator" ? cap(130, 125, "C") : res(130, 125, "R1");
      base += `${source(50, 125, "V1")}${wire("M63 125H130 M176 125H360 M270 125V55H295 M341 55H490V150")}${inputPart}${res(295, 55, mode === "difference" ? "R2" : "Rf")}${node(270, 125)}${node(490, 150)}`;
      flows = flow("signal", "M65 125H355L440 150H530") + flow("current", "M65 125H270V55H490V150");
      if (mode === "summer") {
        base += `${source(50, 245, "V2")}${wire("M63 245H130 M176 245H270V125 M360 175H325V215")}${res(130, 245, "R1")}${ground(325, 215)}`;
        flows += flow("signal", "M65 245H270V130") + flow("current", "M65 245H270V55H490V150");
      } else if (mode === "difference") {
        base += `${source(50, 245, "V2")}${wire("M63 245H130 M176 245H230V175H360 M300 175V220 M300 266V280")}${res(130, 245, "R3")}${resV(300, 220, "R4")}${ground(300, 280)}${node(300, 175)}`;
        flows += flow("signal", "M65 245H230V175H355") + flow("current", "M65 245H230V175H300V280");
      } else {
        base += `${wire("M360 175H325V215")}${ground(325, 215)}`;
      }
    }
  }
  return `<svg class="schematic opamp-schematic" viewBox="0 0 590 320" role="img" aria-label="${mode} teaching circuit">${defs}${base}${flows}</svg>`;
}

function renderSupplementaryLab(key) {
  const lab = supplementaryLabs[key];
  const controls = lab.controls.map(([label, value, min, max, step, unit], i) => `<div class="control"><label for="${key}-extra-${i}"><span>${escapeText(label)}</span><output></output></label><input id="${key}-extra-${i}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${escapeText(unit)}"></div>`).join("");
  return `<section class="lab supplementary-lab" data-supplement="${key}">
    <header class="lab-heading"><h4>${escapeText(lab.title)}</h4><span>Interactive lab</span></header>
    <div class="lab-content"><div class="schematic-panel"><div class="panel-label"><span>Teaching schematic</span>${key === "noise" ? "" : '<span class="flow-legend"><span class="legend-current">● Current</span><span class="legend-signal">● Signal</span></span>'}</div><div class="supplementary-schematic"></div><p class="schematic-caption">${key === "noise" ? "Equivalent noise source and open-circuit meter; noise is random." : "Yellow: representative instantaneous conventional current, not electron flow; AC current reverses. Green: signal influence. Op-amp supply currents are omitted."}</p></div>
    <div class="instrument-panel">${key === "noise" ? '<p>Noise voltage is calculated for the chosen equivalent noise bandwidth, not a single-frequency signal.</p>' : '<div class="panel-label"><span>Oscilloscope · ideal model</span><span>CH1 input 1 · CH2 output</span></div><canvas class="scope-canvas" width="640" height="240" aria-label="Input and output waveforms"></canvas><div class="scope-legend"><span>Input 1</span><span class="output">Output</span></div>'}
    <label class="supplementary-mode">Circuit <select>${lab.modes.map(([value, name]) => `<option value="${value}">${name}</option>`).join("")}</select></label></div>
    <div class="lab-controls">${controls}</div><div class="measurement"></div><p class="lab-hint">${escapeText(lab.hint)}</p></div></section>
    ${renderQuiz(`${key}-supplement`, "Lab knowledge check", lab.quiz, true)}`;
}

function bindSupplementaryLab(element) {
  const key = element.dataset.supplement, select = element.querySelector("select");
  const inputs = [...element.querySelectorAll('input[type="range"]')];
  const draw = () => {
    const values = inputs.map(input => Number(input.value));
    inputs.forEach(input => { input.parentElement.querySelector("output").textContent = `${Number(input.value).toLocaleString()}${input.dataset.unit}`; });
    const mode = select.value, model = supplementaryModel(key, mode, values);
    element.querySelector(".supplementary-schematic").innerHTML = supplementarySchematic(key, mode, `${key}-extra`, values);
    element.querySelector(".measurement").innerHTML = model.readings.map(([label, value]) => `<div class="reading"><span>${escapeText(label)}</span><strong>${escapeText(value)}</strong></div>`).join("");
    const canvas = element.querySelector("canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
    ctx.fillStyle = "#0e2029"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#253c47"; ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 10) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += h / 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const scale = key === "passive" ? 1 : Math.max(1, Math.min(10, Math.abs(model.output)), model.input);
    for (const [color, output] of [["#28c78a", false], ["#64a9ff", true]]) {
      ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 2;
      for (let x = 0; x < w; x++) {
        const angle = x / w * 4 * Math.PI;
        const v = output ? Math.max(-10, Math.min(10, model.output * Math.sin(angle + model.phase))) : model.input * Math.sin(angle);
        const y = h / 2 - v / scale * h * 0.4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "#b8cbd2"; ctx.font = "11px system-ui";
    ctx.fillText(`2 cycles across screen · ${scale.toFixed(1)} V full-scale`, 8, 15);
  };
  select.addEventListener("change", draw);
  inputs.forEach(input => input.addEventListener("input", draw));
  draw();
}
