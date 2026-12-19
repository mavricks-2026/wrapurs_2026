const { performance } = require("node:perf_hooks");
const base = new URL(process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000");
if (process.env.QA_DISPOSABLE_DB !== "true" || !["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Local disposable QA only");
async function stage(total, concurrency, name) {
  let failed = 0, next = 0;
  const times = [], wall = performance.now();
  await Promise.all(Array.from({length: concurrency}, async () => {
    while (next < total) {
      const id = next++;
      const start = performance.now();
      try {
        const path = ["/shop", "/", "/search?q=QA", "/robots.txt"][id % 4];
        const res = await fetch(new URL(path, base), { signal: AbortSignal.timeout(15000) });
        await res.arrayBuffer();
        if (!res.ok) failed++;
      } catch { failed++; }
      times.push(performance.now() - start);
    }
  }));
  times.sort((a,b)=>a-b);
  const result = { name, total, concurrency, failed, medianMs: Math.round(times[Math.ceil(total*.5)-1]), p95Ms: Math.round(times[Math.ceil(total*.95)-1]), requestsPerSecond: +(total / ((performance.now()-wall)/1000)).toFixed(1) };
  console.log(JSON.stringify(result));
  if (failed || result.p95Ms > 5000) process.exitCode = 1;
}
(async () => {
  await stage(60, 6, "baseline");
  await stage(120, 12, "load");
  await stage(240, 24, "bounded-stress");
  await stage(20, 2, "recovery");
})().catch(e => { console.error(e); process.exitCode = 1; });
