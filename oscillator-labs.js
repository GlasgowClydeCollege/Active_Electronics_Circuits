// These diagrams are teaching representations, not construction-ready circuits.
function oscillatorSchematic(kind, id) {
  if (!["oscillator", "wien", "hartley", "colpitts"].includes(kind)) return null;
  const wire = (d) => `<path class="wire" d="${d}"/>`;
  const text = (x, y, value) => `<text x="${x}" y="${y}">${value}</text>`;
  const node = (x, y) => `<circle class="junction" cx="${x}" cy="${y}" r="3"/>`;
  const ground = (x, y) => `<path class="ground" d="M${x} ${y}v8 m-10 0h20 m-16 5h12 m-9 5h6"/>`;
  const resistorH = (x, y, label) => `${wire(`M${x} ${y}h5 l5 -7 6 14 6 -14 6 14 6 -14 5 7h7`)}${text(x + 10, y - 13, label)}`;
  const resistorV = (x, y, label) => `${wire(`M${x} ${y}v5 l-7 5 14 6 -14 6 14 6 -14 6 7 5v7`)}${text(x + 12, y + 25, label)}`;
  const capacitorH = (x, y, label) => `${wire(`M${x} ${y}h19 m0 -10v20 m8 -20v20 m0 -10h19`)}${text(x + 17, y - 16, label)}`;
  const capacitorV = (x, y, label) => `${wire(`M${x} ${y}v19 m-10 0h20 m-20 8h20 m-10 0v19`)}${text(x + 13, y + 26, label)}`;
  const flow = (type, d) => `<path class="${type}-flow" d="${d}" marker-end="url(#${id}-${type}-arrow)"/>`;
  const defs = `<defs>
    <marker id="${id}-signal-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#16835d"/></marker>
    <marker id="${id}-current-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#a77700"/></marker>
  </defs>`;
  let base;
  let flows;
  if (kind === "wien") {
    base = `${text(18, 22, "Equal R, C: f₀ = 1/(2πRC); gain = 1 + Rf/Rg")}
      <path class="opamp" d="M430 115L510 165L430 215Z"/>
      ${text(438, 143, "+")}${text(438, 193, "−")}${text(455, 169, "U1")}
      ${wire("M510 165H640 M580 165V65H265 M219 65H165 M119 65H80V140H220 M220 140H430 M220 140V195 M220 241V270 M320 140V195 M320 241V270 M430 190H395V300H425 M471 300H580V165 M395 300V325 M395 371V385")}
      ${capacitorH(219, 65, "C")}${resistorH(119, 65, "R")}
      ${resistorV(220, 195, "R")}${capacitorV(320, 195, "C")}
      ${wire("M220 140H320")}${ground(220, 270)}${ground(320, 270)}
      ${resistorH(425, 300, "Rf")}${resistorV(395, 325, "Rg")}${ground(395, 385)}
      ${node(220, 140)}${node(320, 140)}${node(395, 300)}${node(580, 165)}
      ${text(593, 152, "Vout / CH2")}${text(245, 128, "bridge / CH1")}
      ${text(18, 420, "U1 uses ± supplies; amplitude stabilisation is not shown.")}`;
    flows = flow("signal", "M580 165V65H80V140H420") + flow("current", "M580 165V65H80V140H220V270");
  } else if (kind === "hartley") {
    base = `${text(18, 22, "Conceptual Hartley tank and gain block (not a construction circuit)")}
      <rect class="component" x="85" y="115" width="160" height="70" rx="4"/>
      ${text(106, 143, "Gain / phase stage")}${text(108, 163, "and bias coupling")}
      ${wire("M245 150H540 M540 150V190 M540 250V280 M540 340V355 M400 150V190 M400 236V355 M400 355H540 M540 280H300V390H50V150H85")}
      ${wire("M540 190c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 M540 280c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12")}
      ${capacitorV(400, 190, "C")}${ground(540, 355)}
      ${node(400, 150)}${node(540, 150)}${node(540, 280)}
      ${text(555, 220, "L1")}${text(555, 315, "L2")}${text(546, 140, "Tank / CH2")}
      ${text(315, 270, "Tap / CH1")}${text(18, 405, "Stage includes phase inversion, bias and coupling as required.")}
      ${text(18, 425, "L total = L1 + L2; mutual coupling neglected in the model.")}`;
    flows = flow("signal", "M245 150H530") + flow("signal", "M530 280H300V390H50V155") + flow("current", "M400 155V355H530");
  } else if (kind === "colpitts") {
    base = `${text(18, 22, "Conceptual Colpitts tank and gain block (not a construction circuit)")}
      <rect class="component" x="85" y="115" width="160" height="70" rx="4"/>
      ${text(106, 143, "Gain / phase stage")}${text(108, 163, "and bias coupling")}
      ${wire("M245 150H540 M540 150V190 M540 250V355 M400 150V190 M400 236V280 M400 326V355 M400 355H540 M400 255H300V390H50V150H85")}
      ${wire("M540 190c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12 c-12 0 -12 12 0 12")}
      ${capacitorV(400, 190, "C1")}${capacitorV(400, 280, "C2")}${ground(540, 355)}
      ${node(400, 150)}${node(540, 150)}${node(400, 255)}
      ${text(555, 220, "L")}${text(546, 140, "Tank / CH2")}${text(312, 245, "Tap / CH1")}
      ${text(18, 405, "Stage includes phase inversion, bias and coupling as required.")}
      ${text(18, 425, "Ideal tank ignores active-device loading and stray capacitance.")}`;
    flows = flow("signal", "M245 150H530") + flow("signal", "M400 255H300V390H50V155") + flow("current", "M400 155V355H530");
  } else {
    base = `${text(18, 22, "Oscillation condition: |Aβ| = 1, loop phase = 0° modulo 360°")}
      <rect class="component" x="235" y="90" width="150" height="60" rx="4"/>
      <rect class="component" x="235" y="240" width="150" height="60" rx="4"/>
      ${text(277, 115, "Amplifier")}${text(303, 135, "A")}${text(256, 265, "Frequency-selective")}${text(277, 285, "network β")}
      ${wire("M385 120H540V270H385 M235 270H130V120H235")}
      ${node(500, 120)}${wire("M500 120H585")}${text(535, 107, "Output / CH2")}
      ${text(132, 105, "Feedback / CH1")}${text(18, 355, "Block diagram: phase and gain represent the complete loop.")}`;
    flows = flow("signal", "M140 120H230") + flow("signal", "M390 120H530V270H390") + flow("signal", "M230 270H130V130");
  }
  return `<svg class="schematic oscillator-schematic" viewBox="0 0 680 440" role="img" aria-label="${kind === "wien" ? "Wien bridge oscillator with RC positive feedback and resistive negative feedback" : kind === "hartley" ? "Hartley oscillator conceptual gain block, tapped inductor and capacitor" : kind === "colpitts" ? "Colpitts oscillator conceptual gain block, inductor and capacitive divider" : "Oscillator amplifier and frequency-selective feedback block diagram"}">${defs}${base}${flows}</svg>`;
}

function oscillatorScopeModel(kind, values) {
  if (kind === "oscillator") {
    return { frequency: values[2], loopGain: values[0], phaseError: values[1], feedbackFraction: 0.5 };
  }
  if (kind === "wien") {
    return { frequency: 1 / (2 * Math.PI * values[0] * values[1] * 1e-9), loopGain: values[2] / 3, phaseError: 0, feedbackFraction: 1 / 3 };
  }
  if (kind === "colpitts") {
    const equivalent = values[1] * values[2] / (values[1] + values[2]);
    return { frequency: 1 / (2 * Math.PI * Math.sqrt(values[0] * 1e-6 * equivalent * 1e-9)), loopGain: values[3], phaseError: 0, feedbackFraction: values[1] / (values[1] + values[2]) };
  }
  return { frequency: 1 / (2 * Math.PI * Math.sqrt(values[0] * 1e-6 * values[1] * 1e-9)), loopGain: values[2], phaseError: 0, feedbackFraction: 0.5 };
}

const oscillatorTimebases = [1e-7, 2e-7, 5e-7, 1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2, 2e-2, 5e-2, 1e-1];

function oscillatorAutoTimebase(frequency) {
  const target = 0.2 / frequency;
  return oscillatorTimebases.reduce((best, value) => Math.abs(Math.log(value / target)) < Math.abs(Math.log(best / target)) ? value : best);
}

function formatTimebase(seconds) {
  if (seconds < 1e-3) return `${Number((seconds * 1e6).toPrecision(3))} µs/div`;
  return `${Number((seconds * 1e3).toPrecision(3))} ms/div`;
}

function oscillatorSample(model, seconds) {
  const cycles = seconds * model.frequency;
  const effectiveGain = model.loopGain * Math.cos(model.phaseError * Math.PI / 180);
  const envelope = Math.abs(effectiveGain - 1) < 0.01 ? 1.5
    : effectiveGain > 1 ? Math.min(6, 0.3 * Math.exp(Math.min(4, (effectiveGain - 1) * cycles)))
      : 2 * Math.exp(Math.max(-30, (effectiveGain - 1) * cycles));
  const output = Math.max(-3, Math.min(3, envelope * Math.sin(2 * Math.PI * cycles)));
  const feedback = Math.max(-3, Math.min(3, envelope * Math.sin(2 * Math.PI * cycles + model.phaseError * Math.PI / 180))) * model.feedbackFraction;
  return { output, feedback };
}

function oscillatorCondition(model) {
  const effectiveGain = model.loopGain * Math.cos(model.phaseError * Math.PI / 180);
  return Math.abs(effectiveGain - 1) < 0.01 ? "Near sustained"
    : effectiveGain > 1 ? "Growing / clipping" : "Decaying";
}

function drawOscillatorScope(ctx, width, height, model, timebase, startCycle = 0) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0e2029"; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#253c47"; ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += width / 10) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
  for (let y = 0; y <= height; y += height / 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
  for (const [channel, color] of [["feedback", "#28c78a"], ["output", "#64a9ff"]]) {
    ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 2;
    for (let px = 0; px < width; px++) {
      const sample = oscillatorSample(model, startCycle / model.frequency + px / width * timebase * 10);
      const y = height / 2 - sample[channel] * height / 6;
      if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#b8cbd2"; ctx.font = "11px system-ui";
  ctx.fillText(`${formatTimebase(timebase)} · 1 V/div · CH2 rising 0 V`, 8, 15);
}
