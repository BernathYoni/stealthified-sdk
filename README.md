# Stealthified SDK (Node.js & Python)

Official zero-dependency SDKs for **[Stealthified](https://stealthified.com)** — the AI humanizer with **real built-in GPTZero detection** across 13 languages.

Unlike self-graded humanizers that score their own rewrites with a black-box internal checker, every `POST /v1/humanize` call can run an independent **GPTZero** scan and return the live probability scores directly in HTTP response headers.

- **Website:** [https://stealthified.com](https://stealthified.com)
- **Developer API Docs & Pricing:** [https://stealthified.com/ai-humanizer-api](https://stealthified.com/ai-humanizer-api)
- **API Dashboard (Keys & Credits):** [https://stealthified.com/api-dashboard](https://stealthified.com/api-dashboard)
- **Open 1,485-Rewrite GPTZero Benchmark:** [https://stealthified.com/ai-humanizer-effectiveness-study](https://stealthified.com/ai-humanizer-effectiveness-study)

---

## Endpoints & Pricing

| Endpoint | Word Range | Cost | Output |
| --- | --- | --- | --- |
| `POST /v1/humanize` | 20 – 2,500 words | **$0.28 / 1,000 input words** | Plain-text rewrite + live GPTZero headers (`X-Humanize-Human-Score`, `X-Humanize-AI-Score`, `X-Humanize-Mixed-Score`, `X-Humanize-AI-Detection`) |
| `POST /v1/detect` | 25 – 2,500 words | **$0.02 / 1,000 input words** | JSON GPTZero human / AI / mixed probability report |

> Reserved credit is automatically released if an upstream call fails, so you are never billed for failed outputs.

---

## Node.js Quickstart (Node 18+, Zero Dependencies)

```js
import { StealthifiedClient } from './index.mjs';

const client = new StealthifiedClient({
  apiKey: process.env.STEALTHIFIED_API_KEY,
});

// 1. Humanize AI-generated prose + receive live GPTZero verification headers
const { text, gptzero } = await client.humanize(
  "In today's rapidly evolving digital landscape, organizations must leverage modern editorial workflows to produce resonant prose.",
  { detect: true }
);

console.log('Rewritten:', text);
console.log('GPTZero score:', gptzero);

// 2. Run a standalone GPTZero AI detection scan
const report = await client.detect(text);
console.log('Standalone GPTZero report:', report);
```

Run the included Node test suite:

```bash
npm test
```

---

## Python Quickstart (Python 3.9+, Standard Library Only)

Copy `python/stealthified.py` into your project — zero third-party packages required (`urllib.request` only).

```python
import os
from stealthified import StealthifiedClient

client = StealthifiedClient(api_key=os.environ["STEALTHIFIED_API_KEY"])

# 1. Humanize + verify live on GPTZero
result = client.humanize(
    "In today's rapidly evolving digital landscape, organizations must leverage modern editorial workflows to produce resonant prose.",
    detect=True,
)
print("Rewritten:", result.text)
print("GPTZero:", result.gptzero)

# 2. Standalone GPTZero detection
report = client.detect(result.text)
print("Report:", report)
```

---

## Benchmark Summary (n = 1,485 Real Rewrites on GPTZero)

In Stealthified's published first-party dataset of **1,485 real English rewrites** scored independently on GPTZero:
- **87%** of humanized passages scored **under 30% AI probability**
- **0.2%** median post-rewrite AI probability
- Full methodology & failure-mode analysis: [stealthified.com/blog/stealthified-1485-rewrite-gptzero-benchmark-methodology](https://stealthified.com/blog/stealthified-1485-rewrite-gptzero-benchmark-methodology)

## License

MIT — see [LICENSE](./LICENSE).
