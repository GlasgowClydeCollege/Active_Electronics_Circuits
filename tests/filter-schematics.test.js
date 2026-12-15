const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname, "../filter-schematics.js"), "utf8");
const draw = vm.runInNewContext(`${script}\nfilterSchematic`);

test("all filter labs use labelled op-amps, grounded circuits, and directional flow paths", () => {
  for (const mode of ["lowpass", "highpass", "bandpass", "bandstop", "notch", "allpass"]) {
    const svg = draw("filter", `lab-${mode}`, mode);
    assert.match(svg, /class="opamp"/, mode);
    assert.match(svg, /class="ground"/, mode);
    assert.match(svg, /class="signal-flow"/, mode);
    assert.match(svg, /class="current-flow"/, mode);
    assert.match(svg, new RegExp(`marker-end="url\\(#lab-${mode}-signal-arrow\\)"`), mode);
    assert.match(svg, new RegExp(`marker-end="url\\(#lab-${mode}-current-arrow\\)"`), mode);
  }
  assert.equal(draw("feedback", "feedback"), null);
});

test("Sallen–Key low- and high-pass sections connect the output feedback and grounded component", () => {
  for (const [kind, mode] of [["sallen-key", ""], ["filter", "lowpass"], ["filter", "highpass"]]) {
    const svg = draw(kind, `lab-${kind}-${mode}`, mode);
    assert.match(svg, /M160 170V75H280 M326 75H500V195/);
    assert.match(svg, /M270 170V200 M270 246V260/);
    assert.match(svg, /M360 220H335V285H370 M416 285H500V195/);
    assert.match(svg, />Rf</);
    assert.match(svg, />Rg</);
  }
  assert.match(draw("filter", "low", "lowpass"), /M280 75h19 m0 -10v20/);
  assert.match(draw("filter", "high", "highpass"), /M280 75h5 l5 -7/);
});

test("band-pass diagram has two buffered sections and both shunt components", () => {
  const svg = draw("filter", "bandpass", "bandpass");
  assert.equal((svg.match(/class="opamp"/g) || []).length, 2);
  assert.match(svg, /M235 195H215V270H345V170 H315/);
  assert.match(svg, /M535 220H515V300H655V195 H615/);
  assert.match(svg, /M165 145V180 M165 226V240/);
  assert.match(svg, /M470 170V205 M470 251V265/);
});

test("twin-T notch keeps both T sections between input and buffer with their correct shunts", () => {
  for (const mode of ["bandstop", "notch"]) {
    const svg = draw("filter", mode, mode);
    assert.match(svg, /M90 110V260/);
    assert.match(svg, /M390 110V260/);
    assert.match(svg, />2C</);
    assert.match(svg, />R\/2</);
    assert.match(svg, /M455 235H425V315H555V210/);
  }
});

test("all-pass diagram uses an RC non-inverting input and an inverting feedback divider", () => {
  const svg = draw("filter", "allpass", "allpass");
  assert.match(svg, /M240 170V200 M240 246V260/);
  assert.match(svg, /M80 170V330H190 M236 330H335V220H360/);
  assert.match(svg, /M335 330H370 M416 330H500V195/);
  assert.match(svg, />Rin</);
  assert.match(svg, />Rf</);
});
