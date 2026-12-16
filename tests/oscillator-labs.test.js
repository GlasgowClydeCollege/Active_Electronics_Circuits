const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname, "../oscillator-labs.js"), "utf8");
const { schematic, model, sample, autoTimebase, condition, draw } = vm.runInNewContext(`${script}
  ({ schematic: oscillatorSchematic, model: oscillatorScopeModel,
     sample: oscillatorSample, autoTimebase: oscillatorAutoTimebase, condition: oscillatorCondition, draw: drawOscillatorScope })`);

test("Wien bridge shows the series RC, parallel RC and gain divider", () => {
  const svg = schematic("wien", "wien-test");
  assert.match(svg, /M580 165V65H265/);
  assert.match(svg, /M220 140H320/);
  assert.match(svg, /M430 190H395V300H425/);
  assert.match(svg, />Rf</);
  assert.match(svg, />Rg</);
  assert.match(svg, /class="signal-flow"/);
  assert.match(svg, /class="current-flow"/);
  assert.match(svg, /wien-test-signal-arrow/);
});

test("Hartley block diagram connects its tapped inductors and parallel capacitor", () => {
  const svg = schematic("hartley", "hartley-test");
  assert.match(svg, /M540 280H300V390H50V150H85/);
  assert.match(svg, /M400 355H540/);
  assert.match(svg, />L1</);
  assert.match(svg, />L2</);
  assert.match(svg, />C</);
  assert.match(svg, /not a construction circuit/);
  assert.match(svg, /hartley-test-current-arrow/);
  assert.match(schematic("oscillator", "criteria"), /Frequency-selective/);
  assert.equal(schematic("filter", "other"), null);
});

test("Colpitts tank uses the series capacitors for resonance and the tap", () => {
  const svg = schematic("colpitts", "colpitts-test");
  assert.match(svg, /M400 236V280/);
  assert.match(svg, /M400 255H300V390H50V150H85/);
  assert.match(svg, />C1</);
  assert.match(svg, />C2</);
  assert.match(svg, /not a construction circuit/);
  const equal = model("colpitts", [100, 20, 20, 1]);
  assert.ok(Math.abs(equal.frequency - 159154.94) < 0.1);
  assert.equal(equal.feedbackFraction, 0.5);
  const unequal = model("colpitts", [100, 10, 30, 1]);
  assert.equal(unequal.feedbackFraction, 0.25);
  assert.ok(unequal.frequency > equal.frequency);
});

test("scope uses the actual oscillator frequency and scales the timebase", () => {
  const wien = model("wien", [10000, 10, 3]);
  const hartley = model("hartley", [100, 10, 1]);
  assert.ok(Math.abs(wien.frequency - 1591.55) < 0.1);
  assert.ok(Math.abs(hartley.frequency - 159154.94) < 0.1);
  assert.ok(autoTimebase(hartley.frequency) < autoTimebase(wien.frequency));
  assert.equal(sample(hartley, 0).output, 0);
  assert.ok(sample(hartley, 1 / (4 * hartley.frequency)).output > 1);
  assert.ok(Math.abs(sample(hartley, 1 / hartley.frequency).output) < 1e-10);
});

test("output grows or decays with loop gain and clips at the rails", () => {
  const growing = model("wien", [10000, 10, 5]);
  const decaying = model("wien", [10000, 10, 2]);
  const atCycle = (m, cycle) => Math.abs(sample(m, cycle / m.frequency).output);
  assert.ok(atCycle(growing, 5.25) > atCycle(growing, 0.25));
  assert.equal(atCycle(growing, 20.25), 3);
  assert.ok(atCycle(decaying, 5.25) < atCycle(decaying, 0.25));
  assert.equal(condition(growing), "Growing / clipping");
  assert.equal(condition(decaying), "Decaying");
  assert.equal(condition(model("wien", [10000, 10, 3])), "Near sustained");
  const phaseError = model("oscillator", [1.05, 180, 1000]);
  assert.ok(atCycle(phaseError, 2.25) < atCycle(phaseError, 0.25));
});

test("successive triggered sweeps show the evolving start-up envelope", () => {
  const growing = model("wien", [10000, 10, 4]);
  function sweep(cycle) {
    const strokes = [];
    let points;
    const context = {
      clearRect() {}, fillRect() {}, fillText() {},
      beginPath() { points = []; },
      moveTo(x, y) { points.push([x, y]); },
      lineTo(x, y) { points.push([x, y]); },
      stroke() { strokes.push(points); }
    };
    draw(context, 100, 240, growing, 0.2 / growing.frequency, cycle);
    return strokes.at(-1);
  }
  const initial = sweep(0), later = sweep(6);
  assert.ok(Math.abs(initial[0][1] - 120) < 1e-8);
  assert.ok(Math.abs(later[0][1] - 120) < 1e-8);
  assert.ok(Math.abs(later[12][1] - 120) > Math.abs(initial[12][1] - 120));
});
