const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../supplementary-labs.js"), "utf8");
const { model, schematic } = vm.runInNewContext(`${source}\n({ model: supplementaryModel, schematic: supplementarySchematic })`);
const near = (actual, expected, tolerance = 1e-8) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);

test("basic op-amp outputs follow their component ratios and input polarity", () => {
  const values = [0.5, 20000, 0.2];
  near(model("basic", "inverting", values).output, -1);
  near(model("basic", "noninverting", values).output, 1.5);
  near(model("basic", "follower", values).output, 0.5);
  near(model("basic", "summer", values).output, -1.4);
  assert.match(schematic("basic", "follower", "test"), /M310 125V65H490V150/);
  assert.match(schematic("basic", "summer", "test"), /M176 245H270V125/);
});

test("differentiator phase and matched difference amplifier cancellation are correct", () => {
  const d = model("differential", "differentiator", [0.5, 20000, 0]);
  near(d.output, 2 * Math.PI * 1000 * 20000 * 10e-9 * 0.5);
  near(d.phase, -Math.PI / 2);
  near(model("differential", "difference", [0.5, 20000, 0.5]).output, 0);
  near(model("differential", "difference", [0.5, 20000, -0.5]).output, -2);
  const svg = schematic("differential", "difference", "test");
  assert.match(svg, /M176 245H230V175H360 M300 175V220 M300 266V280/);
  assert.doesNotMatch(svg, /M176 245H300V175/);
});

test("RC and LR filters give the correct gain and phase at their unloaded corner", () => {
  for (const [mode, r, component, frequency, phase] of [
    ["rc-low", 10000, 10, 1 / (2 * Math.PI * 10000 * 10e-9), -45],
    ["rc-high", 10000, 10, 1 / (2 * Math.PI * 10000 * 10e-9), 45],
    ["lr-low", 1000, 10, 1000 / (2 * Math.PI * 10e-3), -45],
    ["lr-high", 1000, 10, 1000 / (2 * Math.PI * 10e-3), 45]
  ]) {
    const result = model("passive", mode, [r, component, frequency, 0]);
    near(result.output, Math.SQRT1_2);
    near(result.phase * 180 / Math.PI, phase);
  }
});

test("RC loading changes gain and pole and the diagram shows the connected load", () => {
  const result = model("passive", "rc-low", [10000, 10, 0.001, 10000]);
  near(result.output, 0.5, 1e-6);
  assert.equal(result.readings[2][1], "3,183 Hz");
  assert.match(schematic("passive", "rc-low", "test", [10000, 10, 1000, 0]), /RL disconnected/);
  assert.match(schematic("passive", "rc-low", "test", [10000, 10, 1000, 10000]), />RL</);
});

test("thermal noise uses equivalent bandwidth and scales with its square root", () => {
  const one = model("noise", "noise", [10000, 300, 20000]);
  const four = model("noise", "noise", [10000, 300, 80000]);
  assert.equal(one.readings[0][1], "1.820 µV");
  assert.equal(four.readings[0][1], "3.641 µV");
  assert.doesNotMatch(schematic("noise", "noise", "test"), /current-flow/);
});
