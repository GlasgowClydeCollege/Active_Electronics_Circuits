function filterSchematic(kind, id, mode = "") {
  if (kind !== "filter" && kind !== "sallen-key") return null;

  const wire = (d) => `<path class="wire" d="${d}"/>`;
  const text = (x, y, value) => `<text x="${x}" y="${y}">${value}</text>`;
  const node = (x, y) => `<circle class="junction" cx="${x}" cy="${y}" r="3"/>`;
  const ground = (x, y) => `<path class="ground" d="M${x} ${y}v8 m-10 0h20 m-16 5h12 m-9 5h6"/>`;
  const r = (x, y, value) => `${wire(`M${x} ${y}h5 l5 -7 6 14 6 -14 6 14 6 -14 5 7h7`)}${text(x + 10, y - 12, value)}`;
  const rv = (x, y, value) => `${wire(`M${x} ${y}v5 l-7 5 14 6 -14 6 14 6 -14 6 7 5v7`)}${text(x + 12, y + 27, value)}`;
  const c = (x, y, value) => `${wire(`M${x} ${y}h19 m0 -10v20 m8 -20v20 m0 -10h19`)}${text(x + 10, y - 15, value)}`;
  const cv = (x, y, value) => `${wire(`M${x} ${y}v19 m-10 0h20 m-20 8h20 m-10 0v19`)}${text(x + 13, y + 27, value)}`;
  const amp = (x, y, name) => `<path class="opamp" d="M${x} ${y - 50}L${x + 80} ${y}L${x} ${y + 50}Z"/>
    ${wire(`M${x + 30} ${y - 31.25}v-12 M${x + 30} ${y + 31.25}v12`)}
    ${text(x + 34, y - 36, "+V")}${text(x + 34, y + 47, "−V")}
    ${text(x + 8, y - 19, "+")}${text(x + 8, y + 27, "−")}${text(x + 28, y + 4, name)}`;
  const source = (x, y) => `<circle class="component" cx="${x}" cy="${y}" r="13"/>${text(x - 5, y + 4, "∿")}${text(x - 13, y - 20, "Vin")}${wire(`M${x} ${y + 13}v13`)}${ground(x, y + 26)}`;
  const flow = (type, d) => `<path class="${type}-flow" d="${d}" marker-end="url(#${id}-${type}-arrow)"/>`;
  const defs = `<defs>
    <marker id="${id}-signal-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#16835d"/></marker>
    <marker id="${id}-current-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#a77700"/></marker>
  </defs>`;
  let base = "";
  let flows = "";
  let width = 590;
  let height = 420;

  if (kind === "sallen-key" || mode === "lowpass" || mode === "highpass") {
    const high = mode === "highpass";
    base = `${text(18, 25, high ? "Second-order Sallen–Key high-pass" : "Second-order Sallen–Key low-pass")}
      ${source(35, 170)}${wire("M48 170H80 M126 170H190 M236 170H360 M440 195H550 M160 170V75H280 M326 75H500V195 M270 170V200 M270 246V260 M360 220H335V285H370 M416 285H500V195 M335 285V315 M335 361V370")}
      ${high ? c(80, 170, "C1") + c(190, 170, "C2") + r(280, 75, "R1") + rv(270, 200, "R2")
        : r(80, 170, "R1") + r(190, 170, "R2") + c(280, 75, "C1") + cv(270, 200, "C2")}
      ${amp(360, 195, "U1")}${r(370, 285, "Rf")}${rv(335, 315, "Rg")}
      ${ground(270, 260)}${ground(335, 370)}${node(160, 170)}${node(270, 170)}${node(500, 195)}${node(335, 285)}
      ${text(510, 180, "Vout")}${text(18, 405, "K = 1 + Rf/Rg; U1 is powered from ±V")}`;
    flows = flow("signal", "M48 170H360L440 195H545")
      + flow("current", "M48 170H270V260")
      + flow("current", "M160 170V75H500V195")
      + flow("current", "M500 195V285H335V370");
  } else if (mode === "bandpass") {
    width = 740;
    base = `${text(18, 25, "Buffered RC high-pass followed by buffered RC low-pass")}
      ${source(35, 145)}${wire("M48 145H80 M126 145H235 M165 145V180 M165 226V240")}
      ${c(80, 145, "C1")}${rv(165, 180, "R1")}${ground(165, 240)}
      ${amp(235, 170, "U1")}${wire("M235 195H215V270H345V170 H315 M315 170H380 M426 170H535 M470 170V205 M470 251V265")}
      ${r(380, 170, "R2")}${cv(470, 205, "C2")}${ground(470, 265)}
      ${amp(535, 195, "U2")}${wire("M535 220H515V300H655V195 H615 M615 195H700")}
      ${node(165, 145)}${node(345, 170)}${node(470, 170)}${node(655, 195)}
      ${text(660, 180, "Vout")}${text(18, 390, "U1 and U2 are unity-gain buffers powered from ±V")}`;
    flows = flow("signal", "M48 145H235L315 170H535L615 195H695")
      + flow("current", "M48 145H165V240")
      + flow("current", "M345 170H470V265");
  } else if (mode === "bandstop" || mode === "notch") {
    base = `${text(18, 25, "Buffered twin-T band-stop / notch network")}
      ${source(35, 185)}${wire("M48 185H90 M90 110V260 M90 110H125 M171 110H270 M316 110H390 M90 260H125 M171 260H270 M316 260H390 M390 110V260 M220 110V130 M220 176V190 M220 260V280 M220 326V340 M390 185H455 M535 210H575 M455 235H425V315H555V210")}
      ${r(125, 110, "R")}${r(270, 110, "R")}${cv(220, 130, "2C")}${ground(220, 190)}
      ${c(125, 260, "C")}${c(270, 260, "C")}${rv(220, 280, "R/2")}${ground(220, 340)}
      ${amp(455, 210, "U1")}${node(90, 185)}${node(220, 110)}${node(220, 260)}${node(390, 185)}${node(555, 210)}
      ${text(535, 195, "Vout")}${text(18, 400, "Twin-T: matched ratios; U1 is a unity-gain buffer")}`;
    flows = flow("signal", "M48 185H90V110H390V185H455L535 210H570")
      + flow("signal", "M90 185V260H390V185")
      + flow("current", "M90 185V110H220V190")
      + flow("current", "M90 185V260H220V340");
  } else if (mode === "allpass") {
    base = `${text(18, 25, "First-order active all-pass; equal feedback resistors")}
      ${source(35, 170)}${wire("M48 170H110 M156 170H360 M240 170V200 M240 246V260 M80 170V330H190 M236 330H335V220H360 M335 330H370 M416 330H500V195 M440 195H550")}
      ${r(110, 170, "R")}${cv(240, 200, "C")}${ground(240, 260)}
      ${r(190, 330, "Rin")}${r(370, 330, "Rf")}${amp(360, 195, "U1")}
      ${node(80, 170)}${node(240, 170)}${node(335, 330)}${node(500, 195)}
      ${text(505, 180, "Vout")}${text(18, 400, "Rin = Rf; U1 is powered from ±V")}`;
    flows = flow("signal", "M48 170H360L440 195H545")
      + flow("signal", "M80 170V330H335V220H355")
      + flow("current", "M48 170H240V260")
      + flow("current", "M500 195V330H80V170");
  }

  return `<svg class="schematic filter-schematic${mode === "bandpass" ? " filter-bandpass" : ""}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${mode || "Sallen–Key low-pass"} filter circuit with representative signal and conventional current directions">${defs}${base}${flows}</svg>`;
}
