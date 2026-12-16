const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname, "../feedback-topologies.js"), "utf8");
const render = vm.runInNewContext(`${script}\nfeedbackTopologyDiagrams`);
const card = (html, id) => html.split(`<article class="feedback-topology" aria-labelledby="${id}-title">`)[1].split("</article>")[0];

test("renders all four named feedback topologies and correct impedance effects", () => {
  const html = render();
  for (const [id, title, mixing, sampling, impedance] of [
    ["voltage-series", "Voltage-series", "Series mixing", "Voltage sampling", "Rin increases · Rout decreases"],
    ["voltage-shunt", "Voltage-shunt", "Shunt mixing", "Voltage sampling", "Rin decreases · Rout decreases"],
    ["current-series", "Current-series", "Series mixing", "Current sampling", "Rin increases · Rout increases"],
    ["current-shunt", "Current-shunt", "Shunt mixing", "Current sampling", "Rin decreases · Rout increases"]
  ]) {
    const diagram = card(html, id);
    assert.match(diagram, new RegExp(`<h4 id="${id}-title">${title}</h4>`));
    assert.ok(diagram.includes(`${mixing} · ${sampling}`));
    assert.ok(diagram.includes(impedance));
  }
});

test("series and shunt mixing use distinct, complete input connections", () => {
  const html = render();
  for (const id of ["voltage-series", "current-series"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M25 120H44 M76 120H132 M168 120H245 M25 120V220H245/);
    assert.match(diagram, /vᵢ = vₛ − v_f/);
    assert.match(diagram, /M150 102L168 120L150 138L132 120Z/);
  }
  for (const id of ["voltage-shunt", "current-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M60 120H245 M60 220H245 M60 120V154 M60 186V220 M150 120V152 M150 188V220/);
    assert.match(diagram, /iᵢ = iₛ − i_f/);
    assert.match(diagram, /M60 180V160/);
    assert.match(diagram, /M150 160V180/);
  }
});

test("voltage sensor is across both load terminals, current sensor is in series", () => {
  const html = render();
  for (const id of ["voltage-series", "voltage-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M345 120H660V150 M345 220H660V190 M520 120V150 M520 190V220/);
    assert.match(diagram, /β voltage/);
    assert.doesNotMatch(diagram, /class="diagram-sensor"/);
  }
  for (const id of ["current-series", "current-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M345 120H400 M480 120H520 M345 220H520 M520 120V150 M520 190V220/);
    assert.match(diagram, /class="diagram-sensor" x="400"/);
    assert.doesNotMatch(diagram, /β voltage/);
  }
});

test("diagrams have unique accessible identifiers and separate signal and current animations", () => {
  const html = render();
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ["voltage-series", "voltage-shunt", "current-series", "current-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, new RegExp(`aria-labelledby="${id}-svg-title ${id}-svg-desc"`));
    assert.match(diagram, /diagram-feedback diagram-signal-flow/);
    assert.match(diagram, /diagram-current-flow/);
    assert.match(diagram, new RegExp(`url\\(#${id}-feedback-arrow\\)`));
  }
  assert.match(html, /green dotted paths show how the sensor controls them, not additional wires/i);
});
