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
  courseView.querySelectorAll(".lab").forEach(bindLab);
  if (!completed.has(id)) {
    completed.add(id);
    localStorage.setItem("aec-progress", JSON.stringify([...completed]));
    updateProgress();
  }
}

function renderTopic(section, topic, index) {
  return `<article class="topic-card">
    <header class="topic-header"><div class="topic-kicker">Section ${index + 1} · ${escapeText(section.title)}</div><h3>${escapeText(topic.title)}</h3><p>${escapeText(topic.summary)}</p></header>
    <div class="topic-body"><div class="learning-copy">${topic.content}</div>${topic.note ? `<div class="note">${topic.note}</div>` : ""}
      ${topic.lab ? renderLab(topic.lab) : ""}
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
  if (isLab) {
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
  const controls = lab.controls.map((label, index) => {
    const [min, max, step] = lab.ranges[index];
    return `<div class="control"><label for="${lab.id}-${index}"><span>${escapeText(label)}</span><output id="${lab.id}-value-${index}"></output></label>
      <input id="${lab.id}-${index}" type="range" min="${min}" max="${max}" step="${step}" value="${lab.default[index]}" aria-label="${escapeText(label)}"></div>`;
  }).join("");
  return `<section class="lab" data-lab="${lab.id}" data-kind="${lab.kind}" data-mode="${lab.mode || ""}">
    <header class="lab-heading"><h4>${escapeText(lab.title)}</h4><span>Interactive lab</span></header>
    <div class="lab-content">
      <div class="schematic-panel"><div class="panel-label"><span>Original teaching schematic</span><span class="flow-legend"><span class="legend-current">● Current</span><span class="legend-signal">● Signal</span></span></div>
        ${schematicSvg(lab.kind, lab.id, lab.mode)}</div>
      <div class="instrument-panel"><div class="panel-label"><span>Oscilloscope · illustrative model</span><span>CH1 input · CH2 output</span></div>
        <canvas class="scope-canvas" id="${lab.id}-scope" width="640" height="240" aria-label="Live illustrative input and output oscilloscope trace"></canvas>
        <div class="scope-legend"><span>Input signal</span><span class="output">Output signal</span></div>
        ${lab.kind === "filter" || lab.kind === "sallen-key" ? `<div class="response-panel"><div class="panel-label"><span>Frequency response · model</span><span>Magnitude · dB</span></div><canvas class="response-canvas" width="640" height="190" aria-label="Modeled filter frequency response"></canvas></div>` : ""}
      </div>
      <div class="lab-controls">${controls}</div>
      <div class="measurement" id="${lab.id}-readings"></div>
      <p class="lab-hint">${escapeText(lab.summary)} Values use idealised teaching models; use a circuit simulator or measured hardware to account for device non-idealities.</p>
    </div></section>`;
}

function schematicSvg(kind, id, mode = "") {
  const defs = `<defs><marker id="${id}-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#536872"/></marker></defs>`;
  let drawing = "";
  if (kind === "feedback") drawing = `<rect class="component" x="125" y="70" width="100" height="48" rx="4"/><text x="148" y="99">Amplifier A</text><circle class="component" cx="70" cy="94" r="15"/><text x="65" y="98">Σ</text><path class="wire" d="M24 94H55 M85 94H125 M225 94H350 M320 94V155H70V109"/><rect class="component" x="165" y="135" width="75" height="38" rx="4"/><text x="184" y="159">β network</text><text x="16" y="83">Vs</text><text x="355" y="98">Vo</text><text x="62" y="69">±</text><path class="signal-flow" d="M27 94H52 M88 94H118 M237 94H341"/><path class="current-flow" d="M327 94V148H249 M160 154H78V111"/>`;
  else if (kind === "integrator") drawing = `<path class="wire" d="M20 92H90 M90 92H132 M177 92H220 M220 92L270 55V129Z M270 92H325"/><path class="component" d="M90 92l8-10 12 20 12-20 10 20 10-20 10 20 10-10"/><path class="wire" d="M325 92V35H145V55 M145 55v20"/><path class="component" d="M145 55v-8h60v16h-60"/><text x="95" y="78">R</text><text x="164" y="42">C</text><text x="238" y="96">−</text><text x="238" y="116">+</text><text x="20" y="82">Vin</text><text x="329" y="96">Vout</text><path class="signal-flow" d="M24 92H78"/><path class="current-flow" d="M24 92H78"/><path class="signal-flow" d="M289 92H321"/>`;
  else if (kind === "log" || kind === "transimpedance") drawing = `<path class="wire" d="M22 98H180 M180 98H224 M268 98L318 60V136Z M318 98H365 M180 98V45H290V60"/><path class="wire" d="M180 98V150"/><path class="component" d="M230 45l8-8 9 16 9-16 9 16 9-8"/><text x="235" y="30">${kind === "log" ? "D" : "Rf"}</text><text x="190" y="91">−</text><text x="190" y="116">+</text><text x="22" y="88">${kind === "log" ? "Vin / R" : "Iin"}</text><text x="369" y="102">Vout</text><path class="ground" d="M167 150h26m-21 5h16m-11 5h6"/><path class="signal-flow" d="M28 98H158"/><path class="current-flow" d="M28 98H158"/><path class="signal-flow" d="M337 98H360"/>`;
  else if (kind === "exponential") drawing = `<path class="wire" d="M22 98H120 M160 98H210 M210 98L260 60V136Z M260 98H355 M210 98V45H305V60"/><path class="component" d="M120 98l8-9 8 18 8-18 8 18 8-9"/><path class="component" d="M250 45l8-8 9 16 9-16 9 8"/><text x="126" y="80">D</text><text x="265" y="30">Rf</text><text x="218" y="92">−</text><text x="218" y="116">+</text><text x="22" y="88">Vin</text><text x="359" y="102">Vout</text><path class="ground" d="M197 150h26m-21 5h16m-11 5h6"/><path class="signal-flow" d="M28 98H112 M276 98H350"/><path class="current-flow" d="M28 98H112"/>`;
  else if (kind === "vccs") drawing = `<path class="wire" d="M24 95H100 M100 95H156 M201 95L248 58V132Z M248 95H316 M316 95V145H100V95"/><path class="component" d="M100 95v-8h25v16h-25"/><text x="101" y="77">Rs</text><text x="218" y="93">−</text><text x="218" y="115">+</text><text x="22" y="84">Vin</text><text x="319" y="140">Load</text><text x="252" y="87">Vout</text><path class="signal-flow" d="M29 95H88"/><path class="current-flow" d="M108 95V139H295"/><path class="signal-flow" d="M268 95H309"/>`;
  else if (kind === "instrumentation") drawing = `<path class="opamp" d="M115 35L170 70L115 105Z"/><path class="opamp" d="M115 115L170 150L115 185Z"/><path class="opamp" d="M260 70L315 105L260 140Z"/><path class="wire" d="M24 60H115 M24 160H115 M170 70H215V95H260 M170 150H215V115H260 M315 105H365"/><path class="component" d="M215 95v20h-25v-20z"/><text x="194" y="90">RG</text><text x="95" y="58">V1</text><text x="95" y="158">V2</text><text x="332" y="95">Vout</text><text x="125" y="73">+</text><text x="125" y="94">−</text><path class="signal-flow" d="M28 60H101 M28 160H101 M325 105H360"/><path class="current-flow" d="M30 60H90 M30 160H90"/>`;
  else if (kind === "piecewise") drawing = `<path class="wire" d="M24 98H86 M86 98H140 M185 98L230 64V132Z M230 98H345 M140 98V46H280V64"/><path class="component" d="M86 98l8-10 12 20 12-20 12 20 12-20 10 10"/><path class="component" d="M178 46l9-8 10 16 10-16 9 8"/><text x="96" y="81">Rin</text><text x="186" y="32">D / threshold</text><text x="196" y="95">−</text><text x="196" y="115">+</text><text x="22" y="86">Vin</text><text x="350" y="102">Vout</text><path class="signal-flow" d="M28 98H72 M242 98H340"/><path class="current-flow" d="M28 98H72 M145 98V47H175"/>`;
  else if (kind === "filter" && mode === "highpass") drawing = `<path class="wire" d="M24 102H70 M112 102H165 M165 102H235 M275 102L318 68V136Z M318 102H365 M165 102V150H213"/><path class="component" d="M70 102v-8h42v16H70"/><path class="component" d="M213 150v-8h34v16h-34"/><path class="ground" d="M230 166h22m-18 5h14m-10 5h6"/><text x="76" y="84">C</text><text x="218" y="139">R</text><text x="291" y="103">+</text><text x="22" y="91">Vin</text><text x="369" y="106">Vout</text><path class="signal-flow" d="M28 102H62 M330 102H360"/><path class="current-flow" d="M28 102H62 M164 102V142H205"/>`;
  else if (kind === "filter" && mode === "bandpass") drawing = `<path class="wire" d="M24 102H70 M112 102H140 M176 102H206 M248 102H275 M315 102H365 M140 102V150H206 M275 102V150H315"/><path class="component" d="M70 102v-8h42v16H70"/><path class="component" d="M140 102l8-10 10 20 10-20 8 10"/><path class="component" d="M206 102v-8h42v16h-42"/><path class="component" d="M275 102V150h40"/><path class="ground" d="M188 150v16m-8 0h16m-12 5h8"/><path class="ground" d="M298 150v16m-8 0h16m-12 5h8"/><text x="84" y="84">C</text><text x="148" y="84">R</text><text x="219" y="84">C</text><text x="283" y="143">R</text><text x="22" y="91">Vin</text><text x="369" y="106">Vout</text><path class="signal-flow" d="M28 102H62 M326 102H360"/><path class="current-flow" d="M28 102H62 M138 102V142H180"/>`;
  else if (kind === "filter" && (mode === "bandstop" || mode === "notch")) drawing = `<path class="wire" d="M24 102H65 M65 102H145 M145 102H230 M230 102H325 M325 102H365 M65 102V50H145 M65 102V155H145 M230 102V50H325 M230 102V155H325"/><path class="component" d="M85 50l8-9 8 18 8-18 8 18 8-9"/><path class="component" d="M85 155v-8h34v16H85"/><path class="component" d="M250 50v-8h34v16h-34"/><path class="component" d="M250 155l8-9 8 18 8-18 8 18 8-9"/><path class="ground" d="M145 102v16m-8 0h16m-12 5h8"/><path class="ground" d="M325 102v16m-8 0h16m-12 5h8"/><text x="96" y="34">R</text><text x="92" y="145">C</text><text x="261" y="34">C</text><text x="263" y="145">R</text><text x="22" y="91">Vin</text><text x="369" y="106">Vout</text><path class="signal-flow" d="M28 102H57 M333 102H360"/><path class="current-flow" d="M28 102H57 M65 102V58H78"/>`;
  else if (kind === "filter" && mode === "allpass") drawing = `<path class="opamp" d="M220 64L280 104L220 144Z"/><path class="wire" d="M24 104H90 M132 104H175 M175 104H220 M280 104H360 M360 104V50H175V64 M175 104V150H132"/><path class="component" d="M90 104v-8h42v16H90"/><path class="component" d="M132 150l8-9 8 18 8-18 8 9"/><text x="103" y="86">R</text><text x="142" y="139">C</text><text x="235" y="100">+</text><text x="235" y="123">−</text><text x="22" y="93">Vin</text><text x="365" y="108">Vout</text><path class="signal-flow" d="M28 104H82 M296 104H355"/><path class="current-flow" d="M28 104H82 M132 104V140"/>`;
  else if (kind === "sallen-key" || kind === "filter") drawing = `<path class="wire" d="M24 102H77 M115 102H156 M194 102H232 M270 102L315 68V136Z M315 102H365 M232 102V46H315V68"/><path class="component" d="M77 102l8-10 10 20 10-20 10 20"/><path class="component" d="M156 102l8-10 10 20 10-20 10 20"/><path class="component" d="M97 102V151h36"/><path class="component" d="M175 102V151h36"/><path class="component" d="M133 143v16m-8 0h16m-12 5h8"/><path class="component" d="M211 143v16m-8 0h16m-12 5h8"/><text x="84" y="85">R1</text><text x="165" y="85">R2</text><text x="108" y="137">C1</text><text x="187" y="137">C2</text><text x="286" y="103">+</text><text x="286" y="122">−</text><text x="22" y="91">Vin</text><text x="369" y="106">Vout</text><path class="signal-flow" d="M28 102H68 M328 102H360"/><path class="current-flow" d="M28 102H69 M95 102V135H124"/>`;
  else if (kind === "wien") drawing = `<path class="opamp" d="M200 65L260 105L200 145Z"/><path class="wire" d="M24 105H70 M70 105H95 M95 105H120 M160 105H200 M260 105H350 M350 105V46H160V65 M160 65H125"/><path class="component" d="M70 105l8-10 10 20 10-20 10 20"/><path class="component" d="M120 105v-8h20v16h-20"/><path class="component" d="M120 105V150H90"/><path class="component" d="M90 150v-8h30v16H90"/><path class="component" d="M200 46h-8v20h16V46"/><text x="76" y="88">R</text><text x="122" y="88">C</text><text x="91" y="174">R</text><text x="200" y="39">C</text><text x="215" y="101">+</text><text x="215" y="125">−</text><text x="22" y="94">Vin</text><text x="354" y="109">Vout</text><path class="signal-flow" d="M28 105H61 M274 105H342"/><path class="current-flow" d="M29 105H60 M85 105V139H85"/>`;
  else if (kind === "hartley") drawing = `<path class="opamp" d="M215 65L275 105L215 145Z"/><path class="wire" d="M26 105H83 M83 105V53H130 M83 105V157H130 M130 53v104 M130 105H175 M195 105H215 M275 105H350 M350 105V53H175V65"/><path class="component" d="M130 53l-8 7 16 9-16 9 16 9-8 7"/><path class="component" d="M130 105l-8 7 16 9-16 9 16 9-8 7"/><path class="component" d="M175 105v-8h20v16h-20"/><text x="143" y="75">L1</text><text x="143" y="132">L2</text><text x="175" y="88">C</text><text x="231" y="103">+</text><text x="231" y="124">−</text><text x="23" y="94">Tap</text><text x="354" y="109">Vout</text><path class="signal-flow" d="M30 105H73 M290 105H342"/><path class="current-flow" d="M84 105V57H112 M84 105V151H112"/>`;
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
  const draw = () => {
    const values = inputs.map((input) => Number(input.value));
    values.forEach((value, i) => {
      const formatted = formatControl(value, lab.units[i], lab.id, i);
      labElement.querySelector(`#${lab.id}-value-${i}`).textContent = formatted;
    });
    const model = simulate(lab.kind, values, lab.mode);
    drawScope(context, canvas.width, canvas.height, model, lab.kind);
    if (responseContext) drawResponse(responseContext, responseCanvas.width, responseCanvas.height, lab, values);
    outputs.innerHTML = model.readings.map(([label, value]) => `<div class="reading"><span>${escapeText(label)}</span><strong>${escapeText(value)}</strong></div>`).join("");
  };
  inputs.forEach((input) => input.addEventListener("input", draw));
  draw();
  animateCanvas(context, canvas, () => simulate(lab.kind, inputs.map((input) => Number(input.value)), lab.mode));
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
    readings = [["Input", `${x[0].toFixed(2)} V`], ["Log output (model)", `${(-gain).toFixed(3)} V`], ["Thermal scale", `${x[1].toFixed(3)} V`]];
  } else if (kind === "exponential") {
    frequency = 0.6;
    gain = Math.exp(Math.min(3, x[0] / x[1])) * x[2] / 100;
    readings = [["Input", `${x[0].toFixed(2)} V`], ["Exponential output (model)", `${gain.toFixed(2)} V`], ["Thermal scale", `${x[1].toFixed(3)} V`]];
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
    readings = [["Cutoff / centre", `${Math.round(fc).toLocaleString()} Hz`], ["Test frequency", `${Math.round(testFrequency).toLocaleString()} Hz`], ["Model gain", `${gain.toFixed(3)} V/V`]];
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
    readings = [["Loop gain", loop.toFixed(2)], ["Phase error", `${phaseError}°`], ["Oscillation condition", Math.abs(loop - 1) < 0.08 && Math.abs(phaseError) < 12 ? "Near sustained" : "Not sustained"]];
  } else if (kind === "wien") {
    const f0 = 1 / (2 * Math.PI * x[0] * x[1] * 1e-9);
    frequency = f0 / 1000;
    gain = x[2] / 3;
    readings = [["Predicted frequency", `${Math.round(f0).toLocaleString()} Hz`], ["Required gain", "3.00"], ["Gain condition", Math.abs(x[2] - 3) < 0.08 ? "Near sustained" : x[2] > 3 ? "Growing / clipping" : "Decaying"]];
  } else if (kind === "hartley") {
    const f0 = 1 / (2 * Math.PI * Math.sqrt(x[0] * 1e-6 * x[1] * 1e-9));
    frequency = f0 / 1000;
    gain = x[2];
    readings = [["Predicted tank frequency", `${Math.round(f0).toLocaleString()} Hz`], ["Tank L total", `${x[0]} μH`], ["Oscillation condition", x[2] >= 1 ? "Starts / sustained model" : "Decays"]];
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
        value = Math.sign(input) * (Math.min(magnitude, model.breakpoint) + Math.max(0, magnitude - model.breakpoint) * model.gain);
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
