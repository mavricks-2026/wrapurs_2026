const { performance } = require("node:perf_hooks");
const base = new URL(process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000");
if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Local QA only");
const total = 60, concurrency = 6, times = [];
let failed = 0, next = 0;
(async () => {
  const wall = performance.now();
  await Promise.all(Array.from({length: concurrency}, async () => {
    while (next < total) {
      const id = next++;
      const start = performance.now();
      try {
        const res = await fetch(new URL(id % 2 ? "/shop" : "/", base), { signal: AbortSignal.timeout(15000) });
        await res.arrayBuffer();
        if (!res.ok) failed++;
      } catch { failed++; }
      times.push(performance.now() - start);
    }
  }));
  times.sort((a,b)=>a-b);
  console.log(JSON.stringify({ total, concurrency, failed, medianMs: Math.round(times[Math.ceil(total*.5)-1]), p95Ms: Math.round(times[Math.ceil(total*.95)-1]), requestsPerSecond: +(total / ((performance.now()-wall)/1000)).toFixed(1) }));
  if (failed) process.exitCode = 1;
})();
