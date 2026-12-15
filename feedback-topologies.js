function feedbackTopologyDiagrams() {
  const topologies = [
    {
      id: "voltage-series",
      title: "Voltage-series",
      mix: "Series mixing",
      sample: "Voltage sampling",
      source: "vₛ",
      feedback: "v_f",
      returnType: "β returns a voltage in series",
      sense: "Voltage sample taken across output",
      inputClass: "series",
      outputClass: "voltage",
      impedance: "Rin increases · Rout decreases",
      outputNote: "Output voltage is sampled across the load."
    },
    {
      id: "voltage-shunt",
      title: "Voltage-shunt",
      mix: "Shunt mixing",
      sample: "Voltage sampling",
      source: "iₛ",
      feedback: "i_f",
      returnType: "β returns a current in parallel",
      sense: "Voltage sample taken across output",
      inputClass: "shunt",
      outputClass: "voltage",
      impedance: "Rin decreases · Rout decreases",
      outputNote: "Output voltage is sampled across the load."
    },
    {
      id: "current-series",
      title: "Current-series",
      mix: "Series mixing",
      sample: "Current sampling",
      source: "vₛ",
      feedback: "v_f",
      returnType: "β returns a voltage in series",
      sense: "Current sensor is in series with load",
      inputClass: "series",
      outputClass: "current",
      impedance: "Rin increases · Rout increases",
      outputNote: "Output current passes through the series sensor and load."
    },
    {
      id: "current-shunt",
      title: "Current-shunt",
      mix: "Shunt mixing",
      sample: "Current sampling",
      source: "iₛ",
      feedback: "i_f",
      returnType: "β returns a current in parallel",
      sense: "Current sensor is in series with load",
      inputClass: "shunt",
      outputClass: "current",
      impedance: "Rin decreases · Rout increases",
      outputNote: "Output current passes through the series sensor and load."
    }
  ];

  return `<section class="feedback-topologies" aria-labelledby="feedback-topologies-title">
    <h3 id="feedback-topologies-title">The four feedback topologies</h3>
    <p>Each topology is named by the output quantity sampled first, then how feedback is mixed at the input. The arrows show the forward signal and returned feedback path.</p>
    <div class="feedback-topology-grid">${topologies.map((topology) => {
      const currentSampling = topology.outputClass === "current";
      const shuntMixing = topology.inputClass === "shunt";
      return `<article class="feedback-topology" aria-labelledby="${topology.id}-title">
        <h4 id="${topology.id}-title">${topology.title}</h4>
        <p class="feedback-topology-class">${topology.mix} · ${topology.sample}</p>
        <div class="feedback-diagram-wrap">
          <svg class="feedback-diagram" viewBox="0 0 480 235" role="img" aria-labelledby="${topology.id}-svg-title ${topology.id}-svg-desc">
            <title id="${topology.id}-svg-title">${topology.title} negative-feedback block diagram</title>
            <desc id="${topology.id}-svg-desc">${topology.mix} at the input; ${topology.sample.toLowerCase()} at the output. The forward amplifier is A and the feedback network is beta.</desc>
            <defs>
              <marker id="${topology.id}-forward-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#2a7b76"/></marker>
              <marker id="${topology.id}-feedback-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#d97757"/></marker>
            </defs>
            <text class="diagram-label" x="17" y="106">${topology.source}</text>
            <path class="diagram-forward" d="M38 116H72" marker-end="url(#${topology.id}-forward-arrow)"/>
            <circle class="diagram-sum" cx="91" cy="116" r="19"/>
            <text class="diagram-sigma" x="85" y="121">Σ</text>
            <text class="diagram-plusminus" x="83" y="93">+</text>
            <text class="diagram-plusminus" x="84" y="145">−</text>
            <text class="diagram-label" x="69" y="165">${shuntMixing ? "input current node" : "series voltage mix"}</text>
            <path class="diagram-forward" d="M110 116H147" marker-end="url(#${topology.id}-forward-arrow)"/>
            <text class="diagram-label" x="120" y="106">${shuntMixing ? "iᵢ" : "vᵢ"}</text>
            <rect class="diagram-block" x="150" y="86" width="93" height="60" rx="4"/>
            <text class="diagram-block-title" x="196.5" y="113">Amplifier</text>
            <text class="diagram-block-subtitle" x="196.5" y="130">A</text>
            <path class="diagram-forward" d="M243 116H${currentSampling ? 281 : 389}" marker-end="url(#${topology.id}-forward-arrow)"/>
            ${currentSampling ? `<rect class="diagram-sensor" x="282" y="96" width="75" height="40" rx="3"/>
              <text class="diagram-block-subtitle" x="319.5" y="113">Iₒ sensor</text>
              <text class="diagram-sensor-note" x="319.5" y="127">series sample</text>
              <path class="diagram-forward" d="M357 116H389" marker-end="url(#${topology.id}-forward-arrow)"/>` : ""}
            <circle class="diagram-node" cx="389" cy="116" r="3.5"/>
            <text class="diagram-label" x="396" y="107">output</text>
            <text class="diagram-label" x="396" y="122">${currentSampling ? "iₒ" : "vₒ"}</text>
            <path class="diagram-wire" d="M389 116V154"/>
            <rect class="diagram-load" x="378" y="154" width="22" height="34"/>
            <path class="diagram-wire" d="M389 188V201M377 201H401M381 206H397M385 211H393"/>
            <text class="diagram-label" x="404" y="175">Load</text>
            ${currentSampling
              ? `<path class="diagram-sample" d="M319 96V57" marker-end="url(#${topology.id}-feedback-arrow)"/>`
              : `<path class="diagram-sample" d="M389 116V57H362" marker-end="url(#${topology.id}-feedback-arrow)"/>`}
            <rect class="diagram-beta" x="272" y="37" width="90" height="40" rx="4"/>
            <text class="diagram-block-title" x="317" y="54">Feedback</text>
            <text class="diagram-block-subtitle" x="317" y="69">β</text>
            <path class="diagram-feedback" d="M272 57H91V97" marker-end="url(#${topology.id}-feedback-arrow)"/>
            <text class="diagram-feedback-label" x="147" y="49">${topology.feedback}</text>
            <text class="diagram-note" x="14" y="228">${topology.outputNote}</text>
          </svg>
        </div>
        <p class="feedback-topology-sample">${topology.sense}</p>
        <p class="feedback-topology-return"><strong>${topology.feedback}</strong> · ${topology.returnType}</p>
        <p class="feedback-topology-impedance">${topology.impedance}</p>
      </article>`;
    }).join("")}</div>
    <p class="feedback-topology-key"><strong>Input mix:</strong> series feedback is inserted in series with the source; shunt feedback joins the input node in parallel. <strong>Output sample:</strong> voltage sensing is across the load; current sensing uses a series element in the load path.</p>
  </section>`;
}
