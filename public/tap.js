// Collects audio into 0.1 s blocks (16 kHz) and hands them to the page.
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1600); this.n = 0; }
  process([input]) {
    if (input[0]) for (let i = 0; i < input[0].length; i++) {
      let v = 0; for (const ch of input) v += ch[i];
      this.b[this.n++] = v / input.length;
      if (this.n === 1600) { this.port.postMessage(this.b); this.n = 0; }
    }
    return true;
  }
});
