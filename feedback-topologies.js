function feedbackTopologyDiagrams() {
  const topologies = [
    { id: "voltage-series", title: "Voltage-series", input: "series", output: "voltage", impedance: "Rin increases · Rout decreases" },
    { id: "voltage-shunt", title: "Voltage-shunt", input: "shunt", output: "voltage", impedance: "Rin decreases · Rout decreases" },
    { id: "current-series", title: "Current-series", input: "series", output: "current", impedance: "Rin increases · Rout increases" },
    { id: "current-shunt", title: "Current-shunt", input: "shunt", output: "current", impedance: "Rin decreases · Rout increases" }
  ];

  return `<section class="feedback-topologies" aria-labelledby="feedback-topologies-title">
    <h3 id="feedback-topologies-title">The four feedback topologies</h3>
    <p>Each diagram has an amplifier A and a two-port feedback network β. Follow the solid connections at the input and at the load to compare series and parallel arrangements.</p>
    <p class="feedback-topology-legend"><span>● Green: signal influence</span> <span>● Yellow: representative load current</span></p>
    <div class="feedback-topology-grid">${topologies.map(({ id, title, input, output, impedance }) => {
      const series = input === "series", current = output === "current";
      const inputWires = series
        ? `<path class="diagram-wire" d="M44 110H30V190H137 M153 190H232 M248 190H300 M76 110H145V410H300 M300 320H240V110H300"/>
          <path class="diagram-bridge-under" d="M137 190q8 -12 16 0 M232 190q8 -12 16 0"/><path class="diagram-wire" d="M137 190q8 -12 16 0 M232 190q8 -12 16 0"/>
          <circle class="diagram-source" cx="60" cy="110" r="16"/>
          <text class="diagram-polarity" x="53" y="114">−</text><text class="diagram-polarity" x="67" y="114">+</text>
          <text class="diagram-label" x="60" y="78">Source vₛ</text>
          <text class="diagram-polarity" x="289" y="315">−</text><text class="diagram-polarity" x="289" y="415">+</text>
          <text class="diagram-label" x="155" y="250">β output in series</text>
          <text class="diagram-label" x="155" y="270">vᵢ = vₛ − v_f</text>
          <path class="diagram-signal-flow" d="M78 110H145V405" marker-end="url(#${id}-signal-arrow)"/>
          <path class="diagram-signal-flow" d="M295 320H240V110H295" marker-end="url(#${id}-signal-arrow)"/>`
        : `<path class="diagram-wire" d="M60 110H300 M60 190H300 M60 110V134 M60 166V190 M300 320H240V190 M300 410H20V110H60"/>
          <circle class="diagram-source" cx="60" cy="150" r="16"/>
          <path class="diagram-source-arrow" d="M60 160V140" marker-end="url(#${id}-wire-arrow)"/>
          <circle class="diagram-node" cx="60" cy="110" r="3.5"/><circle class="diagram-node" cx="240" cy="190" r="3.5"/>
          <text class="diagram-label" x="60" y="78">Source iₛ</text>
          <text class="diagram-label" x="155" y="250">β output in parallel</text>
          <text class="diagram-label" x="155" y="270">iᵢ = iₛ − i_f</text>
          <path class="diagram-signal-flow" d="M65 110H295" marker-end="url(#${id}-signal-arrow)"/>
          <path class="diagram-signal-flow" d="M295 410H20V115" marker-end="url(#${id}-signal-arrow)"/>`;
      const outputWires = current
        ? `<path class="diagram-wire" d="M400 110H460V320H400 M400 410H510V110H580V150 M580 190H518 M502 190H468 M452 190H400"/>
          <path class="diagram-bridge-under" d="M452 190q8 -12 16 0 M502 190q8 -12 16 0"/><path class="diagram-wire" d="M452 190q8 -12 16 0 M502 190q8 -12 16 0"/>
          <text class="diagram-label" x="520" y="265">β input in series</text>
          <path class="diagram-current-flow" d="M405 110H460V320H405 M405 410H510V110H580V150 M580 190H518q-8 -12 -16 0H468q-8 -12 -16 0H405" marker-end="url(#${id}-current-arrow)"/>
          <path class="diagram-signal-flow" d="M405 110H460V315" marker-end="url(#${id}-signal-arrow)"/>`
        : `<path class="diagram-wire" d="M400 110H660V320H458 M442 320H400 M400 190H450V410H400 M580 110V150 M580 190H450"/>
          <path class="diagram-bridge-under" d="M442 320q8 -12 16 0"/><path class="diagram-wire" d="M442 320q8 -12 16 0"/>
          <circle class="diagram-node" cx="580" cy="110" r="3.5"/><circle class="diagram-node" cx="580" cy="190" r="3.5"/>
          <text class="diagram-label" x="560" y="265">β input across load</text>
          <path class="diagram-current-flow" d="M405 110H580V150 M580 190H405" marker-end="url(#${id}-current-arrow)"/>
          <path class="diagram-signal-flow" d="M405 110H660V320H465" marker-end="url(#${id}-signal-arrow)"/>`;
      return `<article class="feedback-topology" aria-labelledby="${id}-title">
        <h4 id="${id}-title">${title}</h4>
        <p class="feedback-topology-class">${series ? "Series mixing" : "Shunt (parallel) mixing"} · ${current ? "Current sampling: series" : "Voltage sampling: parallel"}</p>
        <div class="feedback-diagram-wrap">
          <svg class="feedback-diagram" viewBox="0 0 720 470" role="img" aria-labelledby="${id}-svg-title ${id}-svg-desc">
            <title id="${id}-svg-title">${title} feedback block connections</title>
            <desc id="${id}-svg-desc">${series ? "The feedback output port is in series with the input source." : "The feedback output port is connected in parallel with the input source and amplifier input."} ${current ? "The feedback sensing port is in series with the load." : "The feedback sensing port is connected across the load."} Wire bridges indicate crossings without a connection.</desc>
            <defs>
              <marker id="${id}-signal-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#16835d"/></marker>
              <marker id="${id}-current-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#a77700"/></marker>
              <marker id="${id}-wire-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#655b55"/></marker>
            </defs>
            ${inputWires}
            ${outputWires}
            <path class="diagram-wire" d="M580 150l-8 5 16 6 -16 6 16 6 -16 6 8 5v6"/>
            <text class="diagram-label" x="608" y="174">Load</text>
            <rect class="diagram-block" x="300" y="80" width="100" height="140" rx="4"/>
            <text class="diagram-large" x="350" y="142">A</text><text class="diagram-block-subtitle" x="350" y="165">Amplifier</text>
            <rect class="diagram-beta" x="300" y="290" width="100" height="150" rx="4"/>
            <text class="diagram-large" x="350" y="352">β</text><text class="diagram-block-subtitle" x="350" y="375">Feedback</text>
            <text class="diagram-port-label" x="310" y="334">out</text><text class="diagram-port-label" x="390" y="334">sense</text>
          </svg>
        </div>
        <p class="feedback-topology-sample">${current ? "The load current passes through β's sensing port: series sampling." : "β's sensing port connects across the load: parallel voltage sampling."}</p>
        <p class="feedback-topology-return">${series ? "β's output port is in series with the source and opposes its voltage." : "β's output port is in parallel with the source and opposes its current."}</p>
        <p class="feedback-topology-impedance">${impedance}</p>
      </article>`;
    }).join("")}</div>
    <p class="feedback-topology-key"><strong>Reading the diagrams:</strong> β is a conceptual two-port network: its right-hand port samples the output and its left-hand port returns feedback. Solid lines show connections; wire bridges cross without connecting and dots mark connected junctions. Green dots show signal influence, not an additional wire; yellow dots show one representative direction of load current. AC currents reverse. These idealised models omit supplies and loading; impedance changes assume stable negative feedback. Scroll horizontally on small screens.</p>
  </section>`;
}
