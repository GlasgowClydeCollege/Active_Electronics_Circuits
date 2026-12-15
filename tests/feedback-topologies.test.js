const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname, "../feedback-topologies.js"), "utf8");
const render = vm.runInNewContext(`${script}\nfeedbackTopologyDiagrams`);

test("renders all four named feedback topologies with their mixing and sampling types", () => {
  const html = render();
  const topologies = [
    ["voltage-series", "Voltage-series", "Series mixing", "Voltage sampling", "Rin increases · Rout decreases"],
    ["voltage-shunt", "Voltage-shunt", "Shunt mixing", "Voltage sampling", "Rin decreases · Rout decreases"],
    ["current-series", "Current-series", "Series mixing", "Current sampling", "Rin increases · Rout increases"],
    ["current-shunt", "Current-shunt", "Shunt mixing", "Current sampling", "Rin decreases · Rout increases"]
  ];

  assert.equal((html.match(/class="feedback-topology"/g) || []).length, 4);
  for (const [id, title, mixing, sampling, impedance] of topologies) {
    assert.match(html, new RegExp(`<h4 id="${id}-title">${title}</h4>`));
    assert.ok(html.includes(`${mixing} · ${sampling}`));
    assert.ok(html.includes(impedance));
    assert.ok(html.includes(`id="${id}-svg-title"`));
    assert.ok(html.includes(`id="${id}-forward-arrow"`));
    assert.ok(html.includes(`id="${id}-feedback-arrow"`));
  }
});

test("distinguishes current sensing in series from voltage sensing across the output", () => {
  const html = render();
  const voltageSeries = html.split('<article class="feedback-topology" aria-labelledby="voltage-series-title">')[1].split("</article>")[0];
  const currentSeries = html.split('<article class="feedback-topology" aria-labelledby="current-series-title">')[1].split("</article>")[0];

  assert.match(voltageSeries, /Series mixing · Voltage sampling/);
  assert.match(voltageSeries, /Output voltage is sampled across the load/);
  assert.doesNotMatch(voltageSeries, /class="diagram-sensor"/);
  assert.match(currentSeries, /Series mixing · Current sampling/);
  assert.match(currentSeries, /Current sensor is in series with load/);
  assert.match(currentSeries, /class="diagram-sensor"/);
  assert.match(currentSeries, /Output current passes through the series sensor and load/);
});

test("uses unique accessible diagram IDs and marks the feedback return path", () => {
  const html = render();
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);

  assert.equal(new Set(ids).size, ids.length);
  assert.equal((html.match(/class="diagram-feedback"/g) || []).length, 4);
  assert.equal((html.match(/class="diagram-sample"/g) || []).length, 4);
  assert.match(html, /aria-labelledby="feedback-topologies-title"/);
});
