/* Analyze saved API responses and print evidence summary. */
const fs = require("fs");
const path = "/home/z/my-project/evidence/";

function summarize(file, topN = 5) {
  const j = JSON.parse(fs.readFileSync(path + file, "utf8"));
  console.log("== " + file + " ==");
  console.log(
    "classified:",
    j.classified?.type,
    j.classified?.language,
    "| normalized:",
    j.classified?.normalized,
    "| category:",
    j.classified?.category,
    "| brands:",
    (j.classified?.brands || []).join(",")
  );
  console.log(
    "stores:",
    (j.stores || []).map((s) => `${s.store}:${s.mode}:${s.ms}ms/${s.fetched}`).join("  ")
  );
  console.log(
    "pipeline:",
    j.rawCount,
    "raw ->",
    j.uniqueCount,
    "unique |",
    j.duplicatesMerged,
    "merged |",
    j.totalMs + "ms | log#" + j.logId
  );
  console.log("fx:", j.fx?.usdIrr, j.fx?.source);
  console.log(
    "translation:",
    j.translation?.engine,
    j.translation?.hits + " cached /",
    j.translation?.misses + " new",
    j.translation?.ms + "ms"
  );
  (j.items || []).slice(0, topN).forEach((i) => {
    const price = i.priceUsd !== null ? "$" + i.priceUsd : "n/a";
    const irr = i.priceIrr !== null ? (i.priceIrr / 1e6).toFixed(1) + "M IRR" : "n/a";
    console.log(
      "  #" + i.rank,
      i.store,
      i.mode,
      i.matchScore + "%",
      price,
      irr,
      "|",
      (i.titleFa || i.title || "").slice(0, 55)
    );
  });
  console.log("");
}

const args = process.argv.slice(2);
for (const f of args) {
  try {
    summarize(f);
  } catch (e) {
    console.log("ERR reading", f, e.message);
  }
}
