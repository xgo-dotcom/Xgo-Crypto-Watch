// Xgo Crypto Watch v1000.0 — jsdom tests (Xgo new specifications v1000.0)
// Run: node test.js  (needs jsdom: npm install jsdom, or NODE_PATH to a jsdom install)
"use strict";
const fs = require("fs");
const path = require("path");
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require("jsdom")); }
catch (e) { ({ JSDOM, VirtualConsole } = require(path.join(process.env.HOME, "workspace/test-v130/node_modules/jsdom"))); }
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
let pass = 0, fail = 0;
function check(name, cond) { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name); } }
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => { const m = String((e && e.message) || e); if (/scrollTo|scrollIntoView|getContext|canvas|Not implemented/i.test(m)) return; errors.push(m); });
const dom = new JSDOM(html, { runScripts: "dangerously", url: "http://localhost/", pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window, d = w.document;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function specChecks(limitWord) {
  check("spec v1000.0 in title and visible on page", d.title.includes("v1000.0") && d.body.textContent.includes("v1000.0"));
  check("spec viewport meta (phone-first)", !!d.querySelector("meta[name=viewport]"));
  check("spec left icon rail with labelled buttons", d.querySelectorAll(".xgo-rail button").length >= 4 && [...d.querySelectorAll(".xgo-rail button")].every((b) => b.getAttribute("aria-label") && b.getAttribute("data-xgo-target")));
  check("spec rail buttons click without throwing", (() => { try { d.querySelectorAll(".xgo-rail button").forEach((b) => b.click()); return true; } catch (e) { return false; } })());
  const help = d.getElementById("xgo-help");
  check("spec help: steps, honest limits, privacy, licence", !!help && help.textContent.includes("How to use") && help.textContent.includes("Honest limits") && help.textContent.includes("privacy") && help.textContent.includes("All Rights Reserved") && help.textContent.includes(limitWord));
  check("spec phone css: rail padding + no overflow-x", html.includes("padding-left:56px") && html.includes("overflow-x:hidden") && html.includes(".xgo-rail{position:fixed;left:0"));
}

(async () => {
  specChecks("simulated prices");
  check("demo-only labelling visible", d.body.textContent.includes("DEMO ONLY"));
  check("demo portfolio A$825.51, 4 holdings", d.getElementById("pf-value").textContent.includes("825.51") && d.getElementById("pf-count").textContent.trim() === "4");
  check("8 demo coins in watchlist", d.querySelectorAll("#coin-body tr").length === 8 && d.getElementById("coin-count").textContent.includes("8 of 8"));
  const s = d.getElementById("search");
  s.value = "BTC"; s.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(450);
  check("search BTC filters to 1 of 8", d.getElementById("coin-count").textContent.includes("1 of 8"));
  s.value = ""; s.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(450);
  check("clearing search restores 8 of 8", d.getElementById("coin-count").textContent.includes("8 of 8"));
  d.querySelector("#coin-body tr").click();
  check("coin row opens demo detail panel", d.getElementById("detail-title").textContent.includes("demo detail"));
  const before = d.getElementById("pf-value").textContent;
  d.getElementById("scenario-crash").click();
  check("crash scenario moves simulated portfolio + logs demo note", d.getElementById("pf-value").textContent !== before && d.getElementById("demo-log").textContent.includes("not real market movement"));
  d.getElementById("scenario-reset").click();
  check("reset restores demo portfolio", d.getElementById("pf-value").textContent.includes("825.51"));
  check("no fetch/XHR/WebSocket, no external resources", !/fetch\(|XMLHttpRequest|WebSocket/.test(html) && !/<script[^>]+src=|<link[^>]+href="http/.test(html));
  check("no JS errors", errors.length === 0);
  console.log("\n" + pass + " passed, " + fail + " failed, " + errors.length + " JS errors");
  if (errors.length) console.log(errors);
  w.close(); process.exit(fail || errors.length ? 1 : 0);
})();
