const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname, "../feedback-topologies.js"), "utf8");
const render = vm.runInNewContext(`${script}\nfeedbackTopologyDiagrams`);
const card = (html, id) => html.split(`<article class="feedback-topology" aria-labelledby="${id}-title">`)[1].split("</article>")[0];

test("all four diagrams use A and β blocks with the correct topology names", () => {
  const html = render();
  for (const [id, label, mix, sample] of [
    ["voltage-series", "Voltage-series", "Series mixing", "Voltage sampling: parallel"],
    ["voltage-shunt", "Voltage-shunt", "Shunt (parallel) mixing", "Voltage sampling: parallel"],
    ["current-series", "Current-series", "Series mixing", "Current sampling: series"],
    ["current-shunt", "Current-shunt", "Shunt (parallel) mixing", "Current sampling: series"]
  ]) {
    const diagram = card(html, id);
    assert.match(diagram, new RegExp(`<h4 id="${id}-title">${label}</h4>`));
    assert.ok(diagram.includes(`${mix} · ${sample}`));
    assert.match(diagram, /class="diagram-large" x="350" y="142">A</);
    assert.match(diagram, /class="diagram-large" x="350" y="352">β</);
    assert.doesNotMatch(diagram, /diagram-sensor|controlled voltage source/);
  }
});

test("β output connects in series or parallel at the amplifier input", () => {
  const html = render();
  for (const id of ["voltage-series", "current-series"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M76 110H145V410H300 M300 320H240V110H300/);
    assert.match(diagram, /M137 190q8 -12 16 0 M232 190q8 -12 16 0/);
    assert.match(diagram, /vᵢ = vₛ − v_f/);
  }
  for (const id of ["voltage-shunt", "current-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M60 110H300 M60 190H300/);
    assert.match(diagram, /M300 320H240V190 M300 410H20V110H60/);
    assert.match(diagram, /iᵢ = iₛ − i_f/);
  }
});

test("β sensing port connects across load for voltage or in series for current", () => {
  const html = render();
  for (const id of ["voltage-series", "voltage-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M400 110H660V320H458 M442 320H400 M400 190H450V410H400 M580 110V150 M580 190H450/);
    assert.match(diagram, /M442 320q8 -12 16 0/);
  }
  for (const id of ["current-series", "current-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, /M400 110H460V320H400 M400 410H510V110H580V150/);
    assert.match(diagram, /M452 190q8 -12 16 0 M502 190q8 -12 16 0/);
  }
});

test("accessible diagrams include uniquely identified directional animations", () => {
  const html = render();
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ["voltage-series", "voltage-shunt", "current-series", "current-shunt"]) {
    const diagram = card(html, id);
    assert.match(diagram, new RegExp(`aria-labelledby="${id}-svg-title ${id}-svg-desc"`));
    assert.match(diagram, /diagram-signal-flow/);
    assert.match(diagram, /diagram-current-flow/);
    assert.match(diagram, new RegExp(`url\\(#${id}-signal-arrow\\)`));
  }
  assert.match(html, /wire bridges cross without connecting/i);
});
