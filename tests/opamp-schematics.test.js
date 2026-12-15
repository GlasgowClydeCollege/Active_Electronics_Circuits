const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname, "../opamp-schematics.js"), "utf8");
const draw = vm.runInNewContext(`${script}\nopampSchematic`);

test("each op-amp lab has current and signal paths with unique direction markers", () => {
  for (const kind of ["integrator", "log", "exponential", "piecewise", "vccs", "transimpedance", "instrumentation"]) {
    const svg = draw(kind, `test-${kind}`);
    assert.match(svg, /class="signal-flow"/, kind);
    assert.match(svg, /class="current-flow"/, kind);
    assert.match(svg, new RegExp(`marker-end="url\\(#test-${kind}-signal-arrow\\)"`), kind);
    assert.match(svg, new RegExp(`marker-end="url\\(#test-${kind}-current-arrow\\)"`), kind);
    assert.match(svg, /class="ground"/, kind);
    assert.match(svg, /\+V/, kind);
    assert.match(svg, /−V/, kind);
  }
  assert.equal(draw("feedback", "feedback"), null);
});

test("integrator, logarithmic and exponential diagrams put their active component in the correct branch", () => {
  const integrator = draw("integrator", "integrator");
  assert.match(integrator, /M260 55h19 m0 -10v20/);
  assert.match(integrator, />Rin</);
  const log = draw("log", "log");
  assert.match(log, /M260 55h14 m18 0h14/);
  assert.match(log, />Rin</);
  const exponential = draw("exponential", "exponential");
  assert.match(exponential, /M105 145h14 m18 0h14/);
  assert.match(exponential, />Rf</);
});

test("piecewise and current-conversion diagrams retain complete feedback and load paths", () => {
  const piecewise = draw("piecewise", "piecewise");
  assert.match(piecewise, /M235 145V100H260 M306 100H335 M381 100H500V170/);
  assert.match(piecewise, /M235 145V285H260 M306 285H335 M381 285H500V170/);
  const vccs = draw("vccs", "vccs");
  assert.match(vccs, /M510 255H285V195H360/);
  assert.match(vccs, />RL</);
  assert.match(vccs, />Rs</);
  const transimpedance = draw("transimpedance", "tia");
  assert.match(transimpedance, /M121 145H235V55H500V170/);
  assert.match(transimpedance, />Iin</);
});

test("instrumentation amplifier includes all three stages and the gain-setting feedback network", () => {
  const svg = draw("instrumentation", "inamp");
  assert.equal((svg.match(/class="opamp"/g) || []).length, 3);
  assert.match(svg, />RG</);
  assert.equal((svg.match(/>R2</g) || []).length, 2);
  assert.equal((svg.match(/>R3</g) || []).length, 2);
  assert.match(svg, /M245 315V255H115V165H245V105/);
});
