function feedbackTopologyDiagrams() {
  const topologies = [
    { id: "voltage-series", title: "Voltage-series", input: "series", output: "voltage", impedance: "Rin increases · Rout decreases" },
    { id: "voltage-shunt", title: "Voltage-shunt", input: "shunt", output: "voltage", impedance: "Rin decreases · Rout decreases" },
    { id: "current-series", title: "Current-series", input: "series", output: "current", impedance: "Rin increases · Rout increases" },
    { id: "current-shunt", title: "Current-shunt", input: "shunt", output: "current", impedance: "Rin decreases · Rout increases" }
  ];

  return `<section class="feedback-topologies" aria-labelledby="feedback-topologies-title">
    <h3 id="feedback-topologies-title">The four feedback topologies</h3>
    <p>Compare the actual port connections: series mixing inserts a feedback voltage in the input loop, while shunt mixing joins currents at one node. Voltage is sensed across the load; current is sensed by a series element. These are conceptual two-port models, not construction schematics.</p>
    <p class="feedback-topology-legend"><span>● Green: signal influence</span> <span>● Yellow: representative conventional current</span></p>
    <div class="feedback-topology-grid">${topologies.map((topology) => {
      const series = topology.input === "series";
      const current = topology.output === "current";
      const { id } = topology;
      const input = series
        ? `<path class="diagram-wire" d="M25 120H44 M76 120H132 M168 120H245 M25 120V220H245"/>
          <circle class="diagram-source" cx="60" cy="120" r="16"/>
          <text class="diagram-polarity" x="52" y="124">−</text><text class="diagram-polarity" x="68" y="124">+</text>
          <text class="diagram-label" x="60" y="91">Source vₛ</text>
          <path class="diagram-source" d="M150 102L168 120L150 138L132 120Z"/>
          <text class="diagram-polarity" x="142" y="124">+</text><text class="diagram-polarity" x="158" y="124">−</text>
          <text class="diagram-label" x="150" y="155">Feedback v_f</text>
          <text class="diagram-note" x="135" y="250">vᵢ = vₛ − v_f</text>
          <path class="diagram-current-flow" d="M77 120H132 M168 120H237 M237 220H25V125" marker-end="url(#${id}-current-arrow)"/>
          <path class="diagram-signal-flow" d="M78 120H130 M170 120H237" marker-end="url(#${id}-forward-arrow)"/>`
        : `<path class="diagram-wire" d="M60 120H245 M60 220H245 M60 120V154 M60 186V220 M150 120V152 M150 188V220"/>
          <circle class="diagram-source" cx="60" cy="170" r="16"/>
          <path class="diagram-source-arrow" d="M60 180V160" marker-end="url(#${id}-wire-arrow)"/>
          <text class="diagram-label" x="60" y="97">Source iₛ</text>
          <path class="diagram-source" d="M150 152L168 170L150 188L132 170Z"/>
          <path class="diagram-source-arrow" d="M150 160V180" marker-end="url(#${id}-wire-arrow)"/>
          <circle class="diagram-node" cx="150" cy="120" r="3.5"/><circle class="diagram-node" cx="150" cy="220" r="3.5"/>
          <text class="diagram-label" x="150" y="205">Feedback i_f</text>
          <text class="diagram-note" x="135" y="250">iᵢ = iₛ − i_f</text>
          <path class="diagram-current-flow" d="M60 215V188 M60 152V120H150 M150 120H237 M150 120V150 M150 190V215" marker-end="url(#${id}-current-arrow)"/>
          <path class="diagram-signal-flow" d="M60 150V120H237" marker-end="url(#${id}-forward-arrow)"/>`;
      const output = current
        ? `<path class="diagram-wire" d="M345 120H400 M480 120H520 M345 220H520 M520 120V150 M520 190V220"/>
          <rect class="diagram-sensor" x="400" y="103" width="80" height="34" rx="3"/>
          <text class="diagram-block-title" x="440" y="113">β current</text><text class="diagram-block-subtitle" x="440" y="133">sensor</text>
          <path class="diagram-feedback diagram-signal-flow" d="M440 103V30${series ? "H150V102" : "H185V170H168"}" marker-end="url(#${id}-feedback-arrow)"/>`
        : `<path class="diagram-wire" d="M345 120H660V150 M345 220H660V190 M520 120V150 M520 190V220"/>
          <rect class="diagram-beta" x="610" y="150" width="100" height="40" rx="3"/>
          <text class="diagram-block-title" x="660" y="166">β voltage</text><text class="diagram-block-subtitle" x="660" y="181">sensor</text>
          <path class="diagram-signal-flow" d="M525 120H660V146" marker-end="url(#${id}-forward-arrow)"/>
          <path class="diagram-feedback diagram-signal-flow" d="M610 170H590V30${series ? "H150V102" : "H185V170H168"}" marker-end="url(#${id}-feedback-arrow)"/>`;
      return `<article class="feedback-topology" aria-labelledby="${id}-title">
        <h4 id="${id}-title">${topology.title}</h4>
        <p class="feedback-topology-class">${series ? "Series mixing" : "Shunt mixing"} · ${current ? "Current sampling" : "Voltage sampling"}</p>
        <div class="feedback-diagram-wrap">
          <svg class="feedback-diagram" viewBox="0 0 740 270" role="img" aria-labelledby="${id}-svg-title ${id}-svg-desc">
            <title id="${id}-svg-title">${topology.title} negative-feedback connection</title>
            <desc id="${id}-svg-desc">${series ? "Source and opposing controlled voltage source are in series with the amplifier input port." : "Source and opposing controlled current source are connected in parallel across the amplifier input port."} ${current ? "The current sensor is in series with the load." : "The voltage sensor is connected across both load terminals."} Dashed green lines show signal influence, not electrical wiring.</desc>
            <defs>
              <marker id="${id}-forward-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#16835d"/></marker>
              <marker id="${id}-feedback-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#16835d"/></marker>
              <marker id="${id}-current-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#a77700"/></marker>
              <marker id="${id}-wire-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L7 3.5L0 7Z" fill="#655b55"/></marker>
            </defs>
            ${input}
            <rect class="diagram-block" x="245" y="88" width="100" height="164" rx="4"/>
            <text class="diagram-block-title" x="295" y="163">Amplifier</text><text class="diagram-block-subtitle" x="295" y="181">two-port A</text>
            <text class="diagram-port" x="255" y="115">+</text><text class="diagram-port" x="255" y="215">−</text>
            <text class="diagram-port" x="335" y="115">+</text><text class="diagram-port" x="335" y="215">−</text>
            ${output}
            <path class="diagram-wire" d="M520 150l-8 5 16 6 -16 6 16 6 -16 6 8 5v6"/>
            <circle class="diagram-node" cx="520" cy="120" r="3.5"/><circle class="diagram-node" cx="520" cy="220" r="3.5"/>
            <text class="diagram-label" x="546" y="173">Load</text>
            <path class="diagram-signal-flow" d="M350 120H${current ? 397 : 515}" marker-end="url(#${id}-forward-arrow)"/>
            ${current ? `<path class="diagram-signal-flow" d="M483 120H515" marker-end="url(#${id}-forward-arrow)"/>` : ""}
            <path class="diagram-current-flow" d="M350 120H520V150 M520 190V220H350" marker-end="url(#${id}-current-arrow)"/>
          </svg>
        </div>
        <p class="feedback-topology-sample">${current ? "Current sensor is in series with the load; the same load current passes through it." : "Voltage sensor connects across both load terminals, in parallel with the load."}</p>
        <p class="feedback-topology-return">${series ? "The controlled voltage source opposes the source voltage in the input loop." : "The controlled current source opposes the source current at the input node."}</p>
        <p class="feedback-topology-impedance">${topology.impedance}</p>
      </article>`;
    }).join("")}</div>
    <p class="feedback-topology-key"><strong>Reading the diagrams:</strong> solid grey lines are electrical connections. Diamonds are controlled sources; green dotted paths show how the sensor controls them, not additional wires. Yellow arrows indicate representative instantaneous conventional currents; their directions can reverse. Scroll horizontally on small screens to see each complete diagram. The diagrams omit supplies and sensor loading. Impedance changes assume stable negative feedback.</p>
  </section>`;
}
