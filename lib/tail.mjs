import fsp from 'node:fs/promises';

export const BOOTSTRAP_BYTES = 1024 * 1024;

// Returns the last line within bytes [0, end) of a file that contains marker (Buffer), or null.
// Reads backward in chunks, so reading a huge file only costs bytes between end and the matching line.
// 'end' must fall on a line boundary.
export async function lastLineWith(file, end, marker, chunk = 1 << 20) {
  const fh = await fsp.open(file, 'r');
  try {
    let carry = Buffer.alloc(0); // line prefix truncated by previous (later) chunk
    for (let hi = end; hi > 0;) {
      const lo = Math.max(0, hi - chunk);
      const part = Buffer.alloc(hi - lo);
      const { bytesRead } = await fh.read(part, 0, part.length, lo);
      if (bytesRead < part.length) return null; // file rewritten during search
      const data = Buffer.concat([part, carry]);
      const at = data.lastIndexOf(marker);
      const nl = at === -1 ? -1 : data.lastIndexOf(10, at);
      if (at !== -1 && (nl !== -1 || lo === 0)) {
        const e = data.indexOf(10, at);
        return data.toString('utf8', nl + 1, e === -1 ? data.length : e);
      }
      const first = data.indexOf(10);
      carry = first === -1 ? data : data.subarray(0, first);
      hi = lo;
    }
    return null;
  } finally { await fh.close(); }
}

// Incrementally reads a JSONL file: sync() only reads new bytes.
// If reading fails (file disappeared, permission error), preserves the previous state and retries on the next tick.
export class JsonlTail {
  constructor(file, reduce, newState, { bootstrap = BOOTSTRAP_BYTES, prefix = null } = {}) {
    this.file = file;
    this.reduce = reduce;
    this.newState = newState;
    this.state = newState();
    this.bootstrap = bootstrap;
    this.prefix = prefix; // async (file, end, state) - handles the prefix skipped during startup
    this.offset = -1;
    this.rest = Buffer.alloc(0);
    this.mtimeMs = 0;
    this.touched = Date.now();
  }

  async sync() {
    this.touched = Date.now();
    try { await this.read(); } catch { /* preserve previous state */ }
  }

  async read() {
    const st = await fsp.stat(this.file);
    if (st.size === this.offset) {
      this.mtimeMs = st.mtimeMs;
      return;
    }
    // Initial read or file shrunk (rewritten from scratch): recompute from zero.
    const fresh = this.offset < 0 || st.size < this.offset;
    const from = fresh ? Math.max(0, st.size - this.bootstrap) : this.offset;
    let buf = Buffer.alloc(st.size - from);
    if (buf.length) {
      const fh = await fsp.open(this.file, 'r');
      try {
        const { bytesRead } = await fh.read(buf, 0, buf.length, from);
        buf = buf.subarray(0, bytesRead);
      } finally { await fh.close(); }
    }
    const state = fresh ? this.newState() : this.state;
    const data = !fresh && this.rest.length ? Buffer.concat([this.rest, buf]) : buf;
    let start = 0;
    if (fresh && from > 0) {
      const nl = data.indexOf(10);
      start = nl < 0 ? data.length : nl + 1; // first line is partial/truncated
      if (this.prefix) await this.prefix(this.file, from + start, state);
    }
    // Read succeeded - now commit the new state.
    this.state = state;
    this.offset = from + buf.length;
    this.mtimeMs = st.mtimeMs;
    const last = data.lastIndexOf(10);
    if (last < start) {
      this.rest = Buffer.from(data.subarray(start));
      return;
    }
    this.rest = Buffer.from(data.subarray(last + 1));
    for (const line of data.toString('utf8', start, last).split('\n')) {
      if (!line) continue;
      let rec;
      try { rec = JSON.parse(line); } catch { continue; }
      try { this.reduce(state, rec); } catch { /* ignore individual malformed record */ }
    }
  }
}
