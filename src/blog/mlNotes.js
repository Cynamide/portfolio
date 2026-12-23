// The list of ML Systems notes, shared by the home page and the reader.
export const base = "/blog/ml-systems";
export const groups = [
  { title: "Foundations", slug: "foundations", notes: [
    { slug: "getting-started-with-the-roofline", title: "Getting started with the roofline", description: "Use operations and data movement to estimate what limits a workload." },
    { slug: "the-memory-wall", title: "The memory wall", description: "Why more GPU compute does not always mean a faster model." },
    { slug: "prefill-and-decode", title: "Prefill and decode", description: "Why a request places different demands on a GPU." },
    { slug: "kv-cache-and-paged-attention", title: "KV cache and paged attention", description: "How cache size and allocation affect serving." },
  ] },
  { title: "Optimization", slug: "optimization", notes: [
    { slug: "when-the-gpu-waits-for-data", title: "When the GPU waits for data", description: "Find the bottleneck between storage, preprocessing, and compute." },
    { slug: "quantization-and-performance", title: "Quantization and performance", description: "How precision changes memory use and performance." },
  ] },
];
export const noteHref = (group, note) => `${base}/${group.slug}/${note.slug}`;
