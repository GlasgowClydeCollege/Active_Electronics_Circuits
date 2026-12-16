const nav = document.querySelector("#course-nav");
const courseView = document.querySelector("#course-view");
const completed = new Set(JSON.parse(localStorage.getItem("aec-progress") || "[]"));
let activeSection = null;
let animationFrames = [];

const escapeText = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function renderNav() {
  nav.innerHTML = courseData.map((section) => `
    <button class="nav-item ${activeSection === section.id ? "active" : ""}" type="button" data-section="${section.id}">
      <span class="nav-index">${section.number}</span>
      <span class="nav-copy"><strong>${escapeText(section.title)}</strong><small>${section.hours} · ${section.topics.length} lessons</small></span>
    </button>`).join("");
  nav.querySelectorAll("[data-section]").forEach((button) => button.addEventListener("click", () => selectSection(button.dataset.section)));
}

function selectSection(id) {
  animationFrames.forEach((animation) => cancelAnimationFrame(animation.frame));
  animationFrames = [];
  activeSection = id;
  renderNav();
  const section = courseData.find((item) => item.id === id);
  courseView.innerHTML = `
    <div class="course-heading">
      <div><div class="eyebrow">OUTCOME ${section.number}</div><h2>${escapeText(section.title)}</h2><p>${escapeText(section.intro)}</p></div>
      <span class="course-tag">${section.hours} · ${section.topics.length} sections</span>
    </div>
    <div class="topic-grid">${section.topics.map((topic, index) => renderTopic(section, topic, index)).join("")}</div>`;
  courseView.scrollIntoView({ behavior: "smooth", block: "start" });
  courseView.querySelectorAll(".quiz").forEach(bindQuiz);
  courseView.querySelectorAll(".lab:not(.supplementary-lab)").forEach(bindLab);
  courseView.querySelectorAll(".supplementary-lab").forEach(bindSupplementaryLab);
  if (!completed.has(id)) {
    completed.add(id);
    localStorage.setItem("aec-progress", JSON.stringify([...completed]));
    updateProgress();
  }
}

function renderTopic(section, topic, index) {
  return `<article class="topic-card">
    <header class="topic-header"><div class="topic-kicker">Section ${index + 1} · ${escapeText(section.title)}</div><h3>${escapeText(topic.title)}</h3><p>${escapeText(topic.summary)}</p></header>
    <div class="topic-body"><div class="learning-copy">${topic.content}</div>${section.id === "feedback" && index === 0 ? feedbackTopologyDiagrams() : ""}${topic.note ? `<div class="note">${topic.note}</div>` : ""}
      ${topic.lab ? renderLab(topic.lab) : ""}
      ${topic.supplement ? renderSupplementaryLab(topic.supplement) : ""}
      ${renderQuiz(`${section.id}-${index}-lesson`, "Knowledge check", topic.quiz)}
      ${topic.lab ? renderQuiz(`${topic.lab.id}-quiz`, "Lab knowledge check", topic.lab.quiz, true) : ""}
    </div></article>`;
}

function renderQuiz(id, title, questions, compact = false) {
  return `<section class="quiz" data-quiz="${id}" ${compact ? 'data-lab-quiz="true"' : ""}>
    <div class="quiz-header"><h4>${escapeText(title)}</h4><span>${questions.length} questions</span></div>
    ${questions.map((question, qi) => `<div class="question" data-question="${qi}"><p>${qi + 1}. ${escapeText(question.q)}</p>
      ${question.options.map((option, oi) => `<label class="answer-option"><input type="radio" name="${id}-${qi}" value="${oi}"><span>${escapeText(option)}</span></label>`).join("")}<div class="question-feedback" aria-live="polite"></div></div>`).join("")}
    <div class="quiz-actions"><button class="check-button" type="button">Check answers</button><span class="quiz-result" aria-live="polite"></span></div>
  </section>`;
}

function bindQuiz(quizElement) {
  const id = quizElement.dataset.quiz;
  const isLab = quizElement.dataset.labQuiz;
  const section = courseData.find((item) => item.topics.some((topic) => topic.lab?.id === id.replace("-quiz", "")));
  let questions;
  if (id.endsWith("-supplement")) {
    questions = supplementaryLabs[id.slice(0, -"-supplement".length)].quiz;
  } else if (isLab) {
    const labId = id.replace("-quiz", "");
    questions = section.topics.find((topic) => topic.lab?.id === labId).lab.quiz;
  } else {
    const [sectionId, index] = id.split("-");
    questions = courseData.find((item) => item.id === sectionId).topics[Number(index)].quiz;
  }
  quizElement.querySelector("button").addEventListener("click", () => {
    let score = 0;
    let answered = 0;
    questions.forEach((question, qi) => {
      const selected = quizElement.querySelector(`input[name="${id}-${qi}"]:checked`);
      const feedback = quizElement.querySelector(`[data-question="${qi}"] .question-feedback`);
      if (selected) {
        answered++;
        if (Number(selected.value) === question.answer) {
          score++;
          feedback.className = "question-feedback success";
          feedback.textContent = `Correct. ${question.why}`;
        } else {
          feedback.className = "question-feedback retry";
          feedback.textContent = `Not quite. Correct answer: ${question.options[question.answer]}. ${question.why}`;
        }
      } else {
        feedback.className = "question-feedback retry";
        feedback.textContent = "Choose an answer to see the explanation.";
      }
    });
    const result = quizElement.querySelector(".quiz-result");
    if (answered !== questions.length) {
      result.className = "quiz-result retry";
      result.textContent = `Answer all ${questions.length} questions before checking.`;
      return;
    }
    result.className = `quiz-result ${score === questions.length ? "success" : "retry"}`;
    result.textContent = score === questions.length ? `Correct — ${score}/${questions.length}.` : `${score}/${questions.length} correct. Review the marked answers.`;
  });
}

function renderLab(lab) {
  const isOscillator = ["oscillator", "wien", "hartley", "colpitts"].includes(lab.kind);
  const controls = lab.controls.map((label, index) => {
    const [min, max, step] = lab.ranges[index];
    const displayLabel = index === 0 && lab.kind === "filter" && ["lowpass", "highpass"].includes(lab.mode) ? "Natural frequency" : label;
    return `<div class="control"><label for="${lab.id}-${index}"><span>${escapeText(displayLabel)}</span><output id="${lab.id}-value-${index}"></output></label>
      <input id="${lab.id}-${index}" type="range" min="${min}" max="${max}" step="${step}" value="${lab.default[index]}" aria-label="${escapeText(displayLabel)}"></div>`;
  }).join("");
  return `<section class="lab" data-lab="${lab.id}" data-kind="${lab.kind}" data-mode="${lab.mode || ""}">
    <header class="lab-heading"><h4>${escapeText(lab.title)}</h4><span>Interactive lab</span></header>
    <div class="lab-content">
      <div class="schematic-panel"><div class="panel-label"><span>Original teaching schematic</span><span class="flow-legend"><span class="legend-current">● Current</span><span class="legend-signal">● Signal</span></span></div>
        ${schematicSvg(lab.kind, lab.id, lab.mode)}
        ${isOscillator ? `<p class="schematic-caption">${lab.kind === "oscillator" ? "Block diagram: arrows show signal direction; individual circuit currents are not shown." : "Green: signal influence. Yellow: one representative instantaneous conventional current; AC currents reverse. Supply currents are omitted."} Scroll horizontally to view the complete diagram.</p>` : ""}
        ${lab.id.startsWith("op-") || lab.id.startsWith("filter-") ? `<p class="schematic-caption">Yellow: representative conventional current; AC currents reverse and branch currents differ in phase. Green: signal influence, not current through op-amp inputs. Supply-current paths are omitted.${lab.id.startsWith("filter-") ? " Scroll horizontally to view the complete schematic." : ""}</p>
        ${lab.id.startsWith("filter-") ? `<p class="schematic-caption">${["bandpass", "bandstop", "notch"].includes(lab.mode) ? "The schematic shows an example topology. The adjustable Q in the idealised response model is not derived from these components." : lab.mode === "allpass" ? "This is a first-order all-pass; the Q control does not affect its ideal response." : lab.kind === "sallen-key" ? "The equal-component design model uses the stage gain K = 1 + Rf/Rg. Natural frequency equals the −3 dB frequency only at Butterworth Q." : "The response model uses passband-normalised gain; the physical Sallen–Key stage has gain K = 1 + Rf/Rg. Natural frequency equals the −3 dB frequency only at Butterworth Q."}</p>` : ""}` : ""}</div>
      <div class="instrument-panel"><div class="panel-label"><span>Oscilloscope · illustrative model</span><span>${isOscillator ? "CH1 feedback · CH2 output" : "CH1 input · CH2 output"}</span></div>
        <canvas class="scope-canvas" id="${lab.id}-scope" width="640" height="240" aria-label="${isOscillator ? "Illustrative feedback and output oscilloscope trace" : "Live illustrative input and output oscilloscope trace"}"></canvas>
        <div class="scope-legend"><span>${isOscillator ? "Feedback (approx.)" : "Input signal"}</span><span class="output">Output signal</span></div>
        ${isOscillator ? `<div class="scope-controls">
          <label for="${lab.id}-timebase">Timebase <select id="${lab.id}-timebase" class="scope-timebase">
            <option value="auto">Auto (about 2 cycles)</option>
            ${oscillatorTimebases.map((value) => `<option value="${value}">${formatTimebase(value)}</option>`).join("")}
          </select></label>
          <div class="scope-buttons"><button type="button" class="scope-run">Run</button><button type="button" class="scope-restart">Restart</button><button type="button" class="scope-single">Single capture</button><button type="button" class="scope-hold">Hold</button></div>
          <p class="scope-status" role="status"></p>
          <p class="scope-explanation">The display advances through start-up at 4 simulated cycles per second, triggering each sweep on CH2 rising through 0 V. A steady triggered waveform stays visually still. Hold freezes the current sweep; Single captures a new sweep; Run resumes. Restart replays start-up without changing controls. Changing circuit controls restarts the running model; a held capture stays frozen until Run or Restart, while readings reflect the current controls. The envelope and feedback amplitude are illustrative, not measured waveforms${lab.kind === "hartley" ? "; the feedback tap is modelled as half the output" : lab.kind === "colpitts" ? "; the unloaded capacitive tap uses C1/(C1 + C2)" : ""}.</p>
        </div>` : ""}
        ${lab.kind === "filter" || lab.kind === "sallen-key" ? `<div class="response-panel"><div class="panel-label"><span>Frequency response · model</span><span>Magnitude · dB</span></div><canvas class="response-canvas" width="640" height="190" aria-label="Modeled filter frequency response"></canvas></div>` : ""}
      </div>
      <div class="lab-controls">${controls}</div>
      <div class="measurement" id="${lab.id}-readings"></div>
      <p class="lab-hint">${escapeText(lab.summary)} Values use idealised teaching models; use a circuit simulator or measured hardware to account for device non-idealities.</p>
    </div></section>`;
}

function schematicSvg(kind, id, mode = "") {
  const oscillatorDiagram = oscillatorSchematic(kind, id);
  if (oscillatorDiagram) return oscillatorDiagram;
  const opampDiagram = opampSchematic(kind, id);
  if (opampDiagram) return opampDiagram;
  const filterDiagram = filterSchematic(kind, id, mode);
  if (filterDiagram) return filterDiagram;
  const defs = `<defs><marker id="${id}-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#536872"/></marker></defs>`;
  let drawing = "";
  if (kind === "feedback") drawing = `<rect class="component" x="125" y="70" width="100" height="48" rx="4"/><text x="148" y="99">Amplifier A</text><circle class="component" cx="70" cy="94" r="15"/><text x="65" y="98">Σ</text><path class="wire" d="M24 94H55 M85 94H125 M225 94H350 M320 94V155H70V109"/><rect class="component" x="165" y="135" width="75" height="38" rx="4"/><text x="184" y="159">β network</text><text x="16" y="83">Vs</text><text x="355" y="98">Vo</text><text x="62" y="69">±</text><path class="signal-flow" d="M27 94H52 M88 94H118 M237 94H341"/><path class="current-flow" d="M327 94V148H249 M160 154H78V111"/>`;
  else drawing = `<path class="wire" d="M24 105H120 M120 105H210 M210 105H340"/><path class="component" d="M120 105l10-10 10 20 10-20 10 20 10-20 10 10"/><text x="22" y="94">Input</text><text x="345" y="109">Output</text><path class="signal-flow" d="M29 105H111 M225 105H334"/><path class="current-flow" d="M29 105H111"/>`;
  return `<svg class="schematic" viewBox="0 0 390 205" role="img" aria-label="Teaching schematic with animated current and signal direction">${defs}${drawing}</svg>`;
}

function bindLab(labElement) {
  const section = courseData.find((item) => item.topics.some((topic) => topic.lab?.id === labElement.dataset.lab));
  const lab = section.topics.find((topic) => topic.lab?.id === labElement.dataset.lab).lab;
  const inputs = [...labElement.querySelectorAll('input[type="range"]')];
  const canvas = labElement.querySelector("canvas");
  const context = labElement.querySelector(".scope-canvas").getContext("2d");
  const responseCanvas = labElement.querySelector(".response-canvas");
  const responseContext = responseCanvas?.getContext("2d");
  const outputs = labElement.querySelector(".measurement");
  const isOscillator = ["oscillator", "wien", "hartley", "colpitts"].includes(lab.kind);
  const timebaseSelect = labElement.querySelector(".scope-timebase");
  const scopeStatus = labElement.querySelector(".scope-status");
  let scopeRunning = true;
  let captured = null;
  let elapsedCycles = 0;
  let lastRunTime = performance.now();
  let circuitChanged = false;
  const advanceClock = () => {
    const now = performance.now();
    if (scopeRunning) elapsedCycles += (now - lastRunTime) * 0.004;
    lastRunTime = now;
  };
  const currentScope = () => {
    const model = oscillatorScopeModel(lab.kind, inputs.map((input) => Number(input.value)));
    const timebase = timebaseSelect.value === "auto" ? oscillatorAutoTimebase(model.frequency) : Number(timebaseSelect.value);
    return { model, timebase, startCycle: Math.floor(elapsedCycles) };
  };
  const drawOscillator = (capture, label) => {
    drawOscillatorScope(context, canvas.width, canvas.height, capture.model, capture.timebase, capture.startCycle);
    const undersampled = capture.model.frequency * capture.timebase * 10 > canvas.width / 4;
    scopeStatus.textContent = `${label} · cycle ${capture.startCycle} · ${formatTimebase(capture.timebase)} · CH2 rising at 0 V · ${Math.round(capture.model.frequency).toLocaleString()} Hz${undersampled ? " · Trace undersampled; choose a faster timebase" : ""}`;
  };
  const draw = () => {
    const values = inputs.map((input) => Number(input.value));
    values.forEach((value, i) => {
      const formatted = formatControl(value, lab.units[i], lab.id, i);
      labElement.querySelector(`#${lab.id}-value-${i}`).textContent = formatted;
    });
    const model = simulate(lab.kind, values, lab.mode);
    if (isOscillator) {
      if (scopeRunning) drawOscillator(currentScope(), "Running");
    } else {
      drawScope(context, canvas.width, canvas.height, model, lab.kind);
    }
    if (responseContext) drawResponse(responseContext, responseCanvas.width, responseCanvas.height, lab, values);
    outputs.innerHTML = model.readings.map(([label, value]) => `<div class="reading"><span>${escapeText(label)}</span><strong>${escapeText(value)}</strong></div>`).join("");
  };
  inputs.forEach((input) => input.addEventListener("input", () => {
    if (isOscillator) {
      if (scopeRunning) { elapsedCycles = 0; lastRunTime = performance.now(); }
      else circuitChanged = true;
    }
    draw();
  }));
  if (isOscillator) {
    timebaseSelect.addEventListener("change", () => { if (scopeRunning) drawOscillator(currentScope(), "Running"); });
    labElement.querySelector(".scope-run").addEventListener("click", () => {
      if (!scopeRunning && circuitChanged) elapsedCycles = 0;
      lastRunTime = performance.now();
      scopeRunning = true;
      circuitChanged = false;
      captured = null;
      drawOscillator(currentScope(), "Running");
    });
    labElement.querySelector(".scope-restart").addEventListener("click", () => {
      elapsedCycles = 0;
      lastRunTime = performance.now();
      scopeRunning = true;
      circuitChanged = false;
      captured = null;
      drawOscillator(currentScope(), "Running");
    });
    labElement.querySelector(".scope-single").addEventListener("click", () => {
      advanceClock();
      if (circuitChanged) elapsedCycles = 0;
      circuitChanged = false;
      captured = currentScope();
      scopeRunning = false;
      drawOscillator(captured, "Single capture");
    });
    labElement.querySelector(".scope-hold").addEventListener("click", () => {
      if (scopeRunning) { advanceClock(); captured = currentScope(); }
      scopeRunning = false;
      drawOscillator(captured, "Held");
    });
    const animation = { frame: null };
    let displayedCycle = 0;
    const tick = () => {
      if (scopeRunning) {
        advanceClock();
        const cycle = Math.floor(elapsedCycles);
        if (cycle !== displayedCycle) {
          displayedCycle = cycle;
          drawOscillator(currentScope(), "Running");
        }
      }
      animation.frame = requestAnimationFrame(tick);
    };
    animationFrames.push(animation);
    animation.frame = requestAnimationFrame(tick);
  }
  draw();
  if (!isOscillator) animateCanvas(context, canvas, () => simulate(lab.kind, inputs.map((input) => Number(input.value)), lab.mode));
}

function formatControl(value, unit, labId, index) {
  if (labId === "op-log" && index === 1) return `${value.toFixed(3)}${unit}`;
  if (labId === "op-vccs" && index === 1) return `${Math.round(value)}${unit}`;
  if (labId === "op-iv" && index === 0) return `${value.toFixed(0)}${unit}`;
  if (unit.includes("nF") || unit.includes("μH")) return `${value.toFixed(value < 10 ? 1 : 0)}${unit}`;
  if (unit.includes("Hz")) return `${Math.round(value).toLocaleString()}${unit}`;
  if (unit.includes("Ω")) return `${Math.round(value).toLocaleString()}${unit}`;
  if (unit.includes("s")) return `${value.toFixed(4)}${unit}`;
  return `${Number.isInteger(value) ? value : value.toFixed(value < 1 ? 2 : 1)}${unit}`;
}

function simulate(kind, x, mode = "") {
  const amplitude = Math.max(0.1, x[0]);
  let gain = 1;
  let phase = 0;
  let frequency = 1;
  let outputType = "sine";
  let breakpoint = 0;
  let readings = [];
  if (kind === "feedback") {
    const A = x[0], beta = x[1], loop = A * beta;
    const positive = x[3] === 1;
    const denominator = positive ? 1 - loop : 1 + loop;
    gain = A / Math.max(Math.abs(denominator), 0.05);
    const oscillating = positive && loop >= 1;
    const outputPeak = oscillating
      ? loop > 1.02 ? 3.7 : 1.5
      : gain * x[2];
    frequency = 3;
    outputType = "feedback";
    readings = [
      ["Loop gain Aβ", loop.toFixed(2)],
      ["Closed-loop gain", gain.toFixed(2)],
      ["Feedback response", oscillating ? loop > 1.02 ? "Oscillation growing" : "Sustained oscillation" : positive ? "Positive feedback · below threshold" : "Negative feedback"],
      ["Output peak / clipping", `${Math.min(outputPeak, 3).toFixed(2)} V${outputPeak > 3 ? " · CLIPPING" : ""}`]
    ];
  } else if (kind === "integrator") {
    frequency = x[1] / 500;
    outputType = "integrator";
    gain = Math.min(3, 1 / Math.max(4 * x[2] * x[1], 0.04));
    phase = 90;
    readings = [["Time constant RC", `${(x[2] * 1000).toFixed(2)} ms`], ["Approx. ramp slope", `${(amplitude / x[2]).toFixed(1)} V/s`], ["Predicted gain", gain.toFixed(2) + " V/V"]];
  } else if (kind === "log") {
    frequency = x[2] / 500;
    gain = Math.log(Math.max(x[0], 0.01) / 0.01) * x[1] * 7;
    phase = 180;
    readings = [["Input", `${x[0].toFixed(2)} V`], ["Log output (model)", `${(-gain).toFixed(3)} V`], ["Thermal scale", `${x[1].toFixed(3)} V`]];
  } else if (kind === "exponential") {
    frequency = 0.6;
    gain = Math.exp(Math.min(3, x[0] / x[1])) * x[2] / 100;
    phase = 180;
    readings = [["Input", `${x[0].toFixed(2)} V`], ["Exponential output (model)", `${(-gain).toFixed(2)} V`], ["Thermal scale", `${x[1].toFixed(3)} V`]];
  } else if (kind === "piecewise") {
    outputType = "piecewise";
    gain = x[2];
    breakpoint = x[1];
    readings = [["Input amplitude", `${x[0].toFixed(2)} V`], ["Breakpoint", `${x[1].toFixed(2)} V`], ["Slope after", `${x[2].toFixed(2)} V/V`]];
  } else if (kind === "vccs") {
    const current = x[0] / x[1] * 1000;
    gain = 1;
    readings = [["Load current", `${current.toFixed(2)} mA`], ["Transconductance", `${(1000 / x[1]).toFixed(2)} mS`], ["Ideal load voltage", `${(current * x[2] / 1000).toFixed(2)} V`]];
  } else if (kind === "transimpedance") {
    frequency = x[2] / 500;
    gain = x[1] * x[0] / 100000;
    phase = 180;
    readings = [["Input current", `${x[0]} μA`], ["Transimpedance", `${(x[1] / 1000).toFixed(1)} kΩ`], ["Output (model)", `${(-x[0] * x[1] / 1e6).toFixed(2)} V`]];
  } else if (kind === "instrumentation") {
    const output = x[0] * x[2] + x[1] * x[2] / 10000;
    gain = output / x[0];
    readings = [["Differential input", `${(x[0] * 1000).toFixed(1)} mV`], ["CMRR model", "80 dB"], ["Output incl. common-mode leakage", `${output.toFixed(3)} V`]];
  } else if (kind === "filter") {
    const fc = x[0];
    const testFrequency = x[1];
    const q = x[2];
    const ratio = testFrequency / fc;
    const denominator = Math.sqrt((1 - ratio * ratio) ** 2 + (ratio / q) ** 2);
    frequency = testFrequency / 1000;
    gain = filterGain(mode, ratio, q);
    if (mode === "allpass") phase = -2 * Math.atan(ratio) * 180 / Math.PI;
    readings = [[["lowpass", "highpass"].includes(mode) ? "Natural frequency" : "Characteristic / centre", `${Math.round(fc).toLocaleString()} Hz`], ["Test frequency", `${Math.round(testFrequency).toLocaleString()} Hz`], ["Model gain", `${gain.toFixed(3)} V/V`]];
  } else if (kind === "sallen-key") {
    const fc = x[0], capacitance = x[1], K = x[2];
    const q = 1 / Math.max(3 - K, 0.2);
    frequency = fc / 1000;
    gain = K / Math.sqrt((1 - 1) ** 2 + (1 / q) ** 2);
    readings = [["Target natural frequency", `${Math.round(fc).toLocaleString()} Hz`], ["Q factor (model)", q.toFixed(3)], ["Calculated R (each)", `${(1 / (2 * Math.PI * fc * capacitance * 1e-9) / 1000).toFixed(2)} kΩ`]];
  } else if (kind === "oscillator") {
    const loop = x[0], phaseError = x[1], freq = x[2];
    frequency = freq / 1000;
    gain = loop;
    readings = [["Loop gain", loop.toFixed(2)], ["Phase error", `${phaseError}°`], ["Oscillation condition", oscillatorCondition(oscillatorScopeModel(kind, x))]];
  } else if (kind === "wien") {
    const f0 = 1 / (2 * Math.PI * x[0] * x[1] * 1e-9);
    frequency = f0 / 1000;
    gain = x[2] / 3;
    readings = [["Predicted frequency", `${Math.round(f0).toLocaleString()} Hz`], ["Required gain", "3.00"], ["Gain condition", oscillatorCondition(oscillatorScopeModel(kind, x))]];
  } else if (kind === "hartley") {
    const f0 = 1 / (2 * Math.PI * Math.sqrt(x[0] * 1e-6 * x[1] * 1e-9));
    frequency = f0 / 1000;
    gain = x[2];
    readings = [["Predicted tank frequency", `${Math.round(f0).toLocaleString()} Hz`], ["Tank L total", `${x[0]} μH`], ["Oscillation condition", oscillatorCondition(oscillatorScopeModel(kind, x))]];
  } else if (kind === "colpitts") {
    const equivalent = x[1] * x[2] / (x[1] + x[2]);
    const model = oscillatorScopeModel(kind, x);
    readings = [["Predicted tank frequency", `${Math.round(model.frequency).toLocaleString()} Hz`], ["Equivalent capacitance", `${equivalent.toFixed(2)} nF`], ["Oscillation condition", oscillatorCondition(model)]];
  }
  return {
    amplitude,
    gain,
    phase,
    frequency,
    outputType,
    breakpoint,
    feedback: kind === "feedback" ? {
      inputAmplitude: x[2],
      loopGain: x[0] * x[1],
      positive: x[3] === 1,
      oscillating: x[3] === 1 && x[0] * x[1] >= 1
    } : null,
    readings
  };
}

function filterGain(mode, ratio, q) {
  const denominator = Math.sqrt((1 - ratio * ratio) ** 2 + (ratio / q) ** 2);
  if (mode === "highpass") return ratio * ratio / denominator;
  if (mode === "bandpass") return (ratio / q) / denominator;
  if (mode === "bandstop" || mode === "notch") return Math.abs(1 - ratio * ratio) / denominator;
  if (mode === "allpass") return 1;
  return 1 / denominator;
}

function drawResponse(ctx, width, height, lab, values) {
  const [cutoff, second, third] = values;
  const q = lab.kind === "sallen-key" ? 1 / Math.max(3 - third, 0.2) : third;
  const mode = lab.kind === "sallen-key" ? "lowpass" : lab.mode;
  const gain = lab.kind === "sallen-key" ? third : 1;
  const left = 43, right = width - 12, top = 12, bottom = height - 27;
  const minDb = -60, maxDb = 20;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0e2029"; ctx.fillRect(0, 0, width, height);
  ctx.font = "10px system-ui"; ctx.textAlign = "right";
  for (let db = minDb; db <= maxDb; db += 20) {
    const y = bottom - (db - minDb) / (maxDb - minDb) * (bottom - top);
    ctx.strokeStyle = "#253c47"; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
    ctx.fillStyle = "#8298a2"; ctx.fillText(`${db}`, left - 6, y + 3);
  }
  ctx.textAlign = "center";
  const start = Math.log10(cutoff / 10), stop = Math.log10(cutoff * 10);
  for (let decade = 0; decade <= 2; decade++) {
    const x = left + decade / 2 * (right - left);
    ctx.strokeStyle = "#253c47"; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    ctx.fillStyle = "#8298a2"; ctx.fillText(`${Math.round(10 ** (start + decade) / 1000 * 1000)} Hz`, x, height - 8);
  }
  ctx.beginPath(); ctx.strokeStyle = "#64a9ff"; ctx.lineWidth = 2.5;
  for (let point = 0; point <= 200; point++) {
    const fraction = point / 200;
    const frequency = 10 ** (start + fraction * (stop - start));
    const ratio = frequency / cutoff;
    let magnitude = filterGain(mode, ratio, q) * gain;
    if (mode === "allpass") magnitude = 1;
    const db = Math.max(minDb, Math.min(maxDb, 20 * Math.log10(Math.max(magnitude, 0.001))));
    const x = left + fraction * (right - left);
    const y = bottom - (db - minDb) / (maxDb - minDb) * (bottom - top);
    if (point === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const markerFrequency = lab.kind === "sallen-key" ? cutoff : second;
  const markerX = left + (Math.log10(markerFrequency) - start) / (stop - start) * (right - left);
  ctx.beginPath(); ctx.strokeStyle = "#f5c644"; ctx.setLineDash([4, 4]); ctx.moveTo(markerX, top); ctx.lineTo(markerX, bottom); ctx.stroke(); ctx.setLineDash([]);
}

function drawScope(ctx, width, height, model, kind, phaseShift = 0) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0e2029"; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#253c47"; ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += width / 10) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
  for (let y = 0; y <= height; y += height / 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
  const center = height / 2;
  const scale = height * 0.28;
  const feedbackScale = height / 8;
  const frequency = Math.max(0.25, Math.min(model.frequency, 5));
  const phase = model.phase * Math.PI / 180 + phaseShift;
  if (model.outputType === "feedback") {
    const rails = 3;
    const yRail = rails * feedbackScale;
    ctx.save();
    ctx.strokeStyle = "#dc776e";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, center - sign * yRail);
      ctx.lineTo(width, center - sign * yRail);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = "#dc9b95";
    ctx.font = "10px system-ui";
    ctx.fillText("+3 V rail", 8, center - yRail - 4);
    ctx.fillText("−3 V rail", 8, center + yRail - 4);
    ctx.restore();
  }
  const drawWave = (color, output = false) => {
    ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 2.4;
    for (let px = 0; px < width; px++) {
      const t = px / width;
      const angle = t * Math.PI * 2 * frequency;
      if (model.outputType === "feedback") {
        const input = model.feedback.inputAmplitude * Math.sin(angle + phaseShift);
        let outputValue;
        if (model.feedback.oscillating) {
          const envelope = model.feedback.loopGain > 1.02
            ? Math.min(3.7, 0.12 * Math.exp(t * Math.min(8, 2 + model.feedback.loopGain)))
            : 1.5;
          outputValue = envelope * Math.sin(angle + phaseShift);
        } else {
          outputValue = model.gain * input;
        }
        const value = output ? Math.max(-3, Math.min(3, outputValue)) : input;
        const py = center - value * feedbackScale;
        if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        continue;
      }
      const input = model.outputType === "piecewise"
        ? (t * 2 - 1) * model.amplitude
        : model.outputType === "integrator"
          ? (Math.sin(angle) >= 0 ? model.amplitude : -model.amplitude)
          : Math.sin(angle);
      let value = output ? Math.sin(angle + phase) * Math.min(2.5, Math.abs(model.gain)) : input;
      if (output && model.outputType === "integrator") value = -Math.asin(Math.sin(angle)) / (Math.PI / 2) * model.gain * model.amplitude;
      if (output && model.outputType === "piecewise") {
        const magnitude = Math.abs(input);
        value = -Math.sign(input) * (Math.min(magnitude, model.breakpoint) + Math.max(0, magnitude - model.breakpoint) * model.gain);
      }
      if (kind === "oscillator" && output && model.readings[2][1] === "Not sustained") value *= Math.max(0, 1 - t * 1.3);
      if ((kind === "wien" || kind === "hartley") && output && model.readings[2]?.[0] === "Gain condition" && model.readings[2][1] !== "Near sustained") value *= 0.75;
      const py = center - value * scale * 0.55;
      if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };
  drawWave("#28c78a", false);
  drawWave("#64a9ff", true);
  ctx.fillStyle = "#8298a2"; ctx.font = "11px system-ui";
  ctx.fillText("0", 8, center - 4);
  ctx.fillText(model.outputType === "feedback" && model.feedback.oscillating ? "Oscillation →" : "time →", width - 90, height - 8);
}

function animateCanvas(ctx, canvas, getModel) {
  let phase = 0;
  const animation = { frame: 0 };
  animationFrames.push(animation);
  const tick = () => {
    phase += 0.018;
    drawScope(ctx, canvas.width, canvas.height, getModel(), canvas.closest(".lab").dataset.kind, phase);
    animation.frame = requestAnimationFrame(tick);
  };
  tick();
}

function updateProgress() {
  const count = completed.size;
  document.querySelector("#progress-label").textContent = `${count} of 4 outcomes explored`;
  document.querySelector("#progress-bar").style.width = `${count * 25}%`;
}

document.querySelector("#start-course").addEventListener("click", () => selectSection(courseData[0].id));
renderNav();
updateProgress();
