// Conventional current paths show the indicated instantaneous polarity, not electron flow.
function opampSchematic(kind, id) {
  const kinds = ["integrator", "log", "exponential", "piecewise", "vccs", "transimpedance", "instrumentation"];
  if (!kinds.includes(kind)) return null;

  const wire = (d) => `<path class="wire" d="${d}"/>`;
  const label = (x, y, text) => `<text x="${x}" y="${y}">${text}</text>`;
  const node = (x, y) => `<circle class="junction" cx="${x}" cy="${y}" r="3"/>`;
  const ground = (x, y) => `<path class="ground" d="M${x} ${y}v8 m-10 0h20 m-16 5h12 m-9 5h6"/>`;
  const resistor = (x, y, name) => `<path class="wire" d="M${x} ${y}h5 l5 -7 6 14 6 -14 6 14 6 -14 5 7h7"/>${label(x + 12, y - 12, name)}`;
  const verticalResistor = (x, y, name) => `<path class="wire" d="M${x} ${y}v5 l-7 5 14 6 -14 6 14 6 -14 6 7 5v7"/>${label(x + 12, y + 26, name)}`;
  const capacitor = (x, y, name) => `<path class="wire" d="M${x} ${y}h19 m0 -10v20 m8 -20v20 m0 -10h19"/>${label(x + 17, y - 15, name)}`;
  const diode = (x, y, name, reverse = false) => `<path class="wire" d="M${x} ${y}h14 m18 0h14 M${x + 14} ${y - 10}v20 l18 -10z M${x + 32} ${y - 10}v20" ${reverse ? `transform="rotate(180 ${x + 23} ${y})"` : ""}/>${label(x + 14, y - 15, name)}`;
  const amp = (x, y, name, minusTop = true) => `<path class="opamp" d="M${x} ${y - 50}L${x + 80} ${y}L${x} ${y + 50}Z"/>
    ${wire(`M${x + 30} ${y - 31.25}v-12 M${x + 30} ${y + 31.25}v12`)}
    ${label(x + 34, y - 36, "+V")}${label(x + 34, y + 47, "−V")}
    ${label(x + 8, y - 19, minusTop ? "−" : "+")}${label(x + 8, y + 27, minusTop ? "+" : "−")}${label(x + 27, y + 4, name)}`;
  const flow = (type, d) => `<path class="${type}-flow" d="${d}" marker-end="url(#${id}-${type}-arrow)"/>`;
  const source = (name, x, y) => `<circle class="component" cx="${x}" cy="${y}" r="13"/>${label(x - 5, y + 4, "∿")}${label(x - 16, y - 20, name)}${wire(`M${x} ${y + 13}v13`)}${ground(x, y + 26)}`;
  const defs = `<defs>
    <marker id="${id}-signal-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#16835d"/></marker>
    <marker id="${id}-current-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#a77700"/></marker>
  </defs>`;
  let base = "";
  let flows = "";
  let height = 340;

  if (["integrator", "log", "exponential", "transimpedance", "piecewise"].includes(kind)) {
    const inputPart = kind === "exponential" ? diode(105, 145, "D") : resistor(105, 145, "Rin");
    const feedbackPart = kind === "integrator" ? capacitor(260, 55, "C")
      : kind === "log" ? diode(260, 55, "D")
        : resistor(260, 55, "Rf");
    base = `${amp(360, 170, "U1")}${wire("M235 145H360 M440 170H530 M235 145V55H260 M306 55H500V170 M360 195H335V235")}${ground(335, 235)}${node(235, 145)}${node(500, 170)}
      ${feedbackPart}${label(505, 156, "Vout")}${label(18, 30, "U1 supply: +V and −V; input reference: 0 V")}`;
    if (kind === "transimpedance") {
      base += `<circle class="component" cx="105" cy="145" r="16"/>${wire("M105 161V205 M121 145H235")}${ground(105, 205)}
        <path class="wire" d="M96 145h17 m-5 -5l5 5 -5 5"/>${label(76, 118, "Iin")}`;
      flows = flow("current", "M121 145H235V55H500V170") + flow("signal", "M121 145H360L440 170H525");
    } else {
      base += `${source("Vin", 45, 145)}${wire("M58 145H105 M151 145H235")}${inputPart}`;
      flows = flow("current", "M58 145H235V55H500V170") + flow("signal", "M58 145H360L440 170H525");
      if (kind === "exponential") {
        flows = flow("current", "M58 145H235V55H500V170") + flow("signal", "M58 145H360L440 170H525");
      }
    }
    if (kind === "piecewise") {
      height = 390;
      base += `${wire("M235 145V100H260 M306 100H335 M381 100H500V170")}
        ${diode(260, 100, "D1")}${resistor(335, 100, "Rk")}
        ${wire("M235 145V285H260 M306 285H335 M381 285H500V170")}
        ${diode(260, 285, "D2", true)}${resistor(335, 285, "Rk")}`;
      flows += flow("current", "M235 145V100H500V170");
      base += label(110, 350, "D1/D2 conduct on opposite output half-cycles");
    }
    base += label(18, height - 12, kind === "transimpedance" ? "Current shown for Iin > 0" : "Current shown for Vin > 0");
  } else if (kind === "vccs") {
    height = 380;
    base = `${source("Vcmd", 45, 145)}${wire("M58 145H360 M440 170H510V200 M510 246V265 M510 311V320 M510 255H285V195H360")}
      ${amp(360, 170, "U1", false)}${verticalResistor(510, 200, "RL")}${verticalResistor(510, 265, "Rs")}${ground(510, 320)}
      ${node(510, 255)}${label(432, 152, "Vout")}${label(18, 30, "U1 supply: +V and −V; load is in series with Rs")}
      ${label(295, 226, "sense voltage")}${label(18, 368, "Current shown for Vcmd > 0")}`;
    flows = flow("signal", "M58 145H360L440 170H505V255H285V195H350")
      + flow("current", "M445 170H510V320");
  } else {
    height = 430;
    base = `${amp(140, 105, "U1", false)}${amp(140, 315, "U2")}
      ${amp(435, 210, "U3")}
      ${source("V1", 40, 80)}${source("V2", 40, 340)}
      ${wire("M53 80H140 M53 340H140 M220 105H260 M220 315H260 M306 105H355V185H435 M306 315H355V235H435 M515 210H565")}
      ${resistor(260, 105, "R2")}${resistor(260, 315, "R2")}
      ${wire("M355 185V45H390 M436 45H545V210 M355 235V365H390 M436 365H470")}
      ${resistor(390, 45, "R3")}${resistor(390, 365, "R3")}${ground(470, 365)}
      ${wire("M140 130H115V165H140 M186 165H245V105 M140 290H115V255H140 M186 255H245V315 M115 165V185 M115 231V255")}
      ${resistor(140, 165, "R")}${resistor(140, 255, "R")}${verticalResistor(115, 185, "RG")}
      ${node(245, 105)}${node(245, 315)}${node(355, 185)}${node(355, 235)}${node(545, 210)}
      ${label(520, 195, "Vout")}${label(18, 20, "U1–U3 supplies: +V and −V; matched R2 and R3 pairs")}
      ${label(18, 410, "Shown for V2 > V1: input bias currents are neglected")}`;
    flows = flow("signal", "M53 80H140L220 105H355V185H425")
      + flow("signal", "M53 340H140L220 315H355V235H425")
      + flow("signal", "M425 185H435L515 210H560")
      + flow("current", "M245 315V255H115V165H245V105")
      + flow("current", "M545 210V45H355V185");
  }

  return `<svg class="schematic opamp-schematic" viewBox="0 0 590 ${height}" role="img" aria-label="${kind} circuit schematic; animated paths show representative signal and conventional current directions">${defs}${base}${flows}</svg>`;
}
