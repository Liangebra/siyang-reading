// Run Node + Playwright after installing requirements.txt. All data are ephemeral.
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { randomBytes } = require("node:crypto");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "siyang-"));
const live = "http://127.0.0.1:8081",
  preview = "http://127.0.0.1:8082";
const env = {
  ...process.env,
  DB_PATH: path.join(dir, "event.sqlite"),
  HTTPS_ONLY: "0",
  HOST_PASSWORD: randomBytes(16).toString("hex"),
  ROOM_CODE: randomBytes(5).toString("hex"),
  SESSION_SECRET: randomBytes(32).toString("hex"),
};
let browser,
  servers = [],
  errors = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const to = (p, key) =>
  p
    .locator('[data-to="' + key + '"]')
    .first()
    .tap();
const ready = (p, key) => p.locator(key).first().waitFor();
const scene = async (p, key) => {
  await to(p, "demo");
  await to(p, "scene-" + key);
};
const go = async (p, key) => {
  await to(p, "menu");
  await to(p, key);
};
async function make(w, h = 844, reduce = true) {
  const c = await browser.newContext({
    viewport: { width: w, height: h },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: process.env.HD ? 2 : 1,
    reducedMotion: reduce ? "reduce" : "no-preference",
    locale: "zh-CN",
  });
  const p = await c.newPage();
  p.setDefaultTimeout(9500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  return p;
}
async function check(p, name, save = true) {
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() =>
    Promise.all([...document.images].map((x) => x.decode())),
  );
  const issues = await p.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth + 1)
      issues.push("scroll width");
    for (const el of document.querySelectorAll(
      "button,summary,h1,p,textarea,time,header span,.frame span,.picture span,input",
    )) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.left < -1 || r.right > innerWidth + 1)
        issues.push(el.outerHTML.slice(0, 70) + " outside");
      if (
        el.matches("button,summary,input") &&
        (r.height < 43.9 || r.width < 43.9)
      )
        issues.push(el.outerHTML.slice(0, 64) + " small");
    }
    const hits = [...document.querySelectorAll(".fan button")];
    if (hits.length) {
      const r = document.querySelector(".fan").getBoundingClientRect();
      const area = hits.map(() => 0);
      for (let y = r.top; y < Math.min(r.bottom, innerHeight); y += 4)
        for (let x = 0; x < innerWidth; x += 4) {
          const i = hits.indexOf(
            document.elementFromPoint(x, y)?.closest("button"),
          );
          if (i >= 0) area[i] += 16;
        }
      if (area.some((x) => x < 44 * 44)) issues.push("card targets " + area);
    }
    return issues;
  });
  assert.deepEqual(issues, [], name + " " + JSON.stringify(issues));
  if (save)
    await p.screenshot({
      path: "test-results/" + name + ".png",
      fullPage: true,
    });
}
async function gallery(w, h) {
  const p = await make(w, h);
  const shot = async (key) =>
    check(p, w + "/" + key, w === 390 || !!process.env.ALL_SHOTS);
  await p.goto(preview);
  await ready(p, ".raise");
  await shot("01-poster");
  await to(p, "enter");
  await ready(p, ".fan");
  await shot("02-draw");
  await p.locator(".card-back").last().tap();
  await ready(p, ".mine");
  await shot("03-identity");
  await to(p, "menu");
  await shot("04-index");
  await to(p, "book0");
  await shot("05-godot");
  await to(p, "read0");
  await shot("06-godot-detail");
  await p.goBack();
  await ready(p, ".b0");
  await to(p, "book1");
  await shot("07-red-black");
  await to(p, "read1");
  await shot("08-red-detail");
  await go(p, "role0");
  for (let j = 0; j < 5; j++) {
    if (j) await to(p, "role" + j);
    await shot("09-role-" + (j + 1));
  }
  await to(p, "tip4");
  await shot("10-role-detail");
  await go(p, "guide");
  await shot("11-programme");
  await p.locator("#act1 summary").tap();
  await shot("12-agenda-detail");
  await to(p, "demo");
  await shot("13-preview");
  await to(p, "scene-pause");
  await shot("14-break");
  await scene(p, "write");
  await shot("15-write");
  await p.fill("#thought", "谁在决定于连应该成为怎样的人？");
  await p.reload();
  await ready(p, "#thought");
  assert.match(await p.inputValue("#thought"), /于连/);
  await p.tap("#write button");
  await ready(p, ".sent");
  await shot("16-sent");
  await to(p, "edit");
  await p.fill("#thought", "重读时，我更在意他的迟疑。");
  await p.tap("#write button");
  await ready(p, ".sent");
  await scene(p, "read");
  await shot("17-received");
  await scene(p, "after");
  await shot("18-echo");
  await scene(p, "end");
  await shot("19-finale");
  await p.goto(preview + "/host.html");
  await ready(p, ".podium");
  await shot("20-host");
  // The first tap after loading a cached host page must never be debounced.
  await p.evaluate(() => {
    const tap = () => document.querySelector('[data-to="control-drawing"]').click();
    const original = performance.now;
    try {
      performance.now = () => 120;
      tap();
    } finally {
      performance.now = original;
    }
  });
  await ready(p, "text=关闭抽卡");
  await scene(p, "write");
  await shot("21-host-exchange");
  await p.tap("#picker summary");
  await shot("22-host-schedule");
  await p.context().close();
  console.log("Pages", w, h, "passed");
}
async function event() {
  const h = await make(390, 844, false),
    a = await make(375, 812, false),
    b = await make(320, 568);
  await h.goto(live + "/host");
  await ready(h, "#password");
  await check(h, "live/host-entry");
  await h.fill("#password", env.HOST_PASSWORD);
  await h.tap("#join button");
  await ready(h, ".podium");
  await to(h, "control-drawing");
  for (const [p, n] of [
    [a, "山"],
    [b, "海"],
  ]) {
    await p.goto(live);
    await to(p, "enter");
    await ready(p, "#name");
    await check(p, "live/join-" + n);
    await p.fill("#code", env.ROOM_CODE);
    await p.fill("#name", n);
    await p.tap("#join button");
    await ready(p, ".fan");
    await p.tap(".drawButton");
    await ready(p, ".mine");
    const first = await p.textContent("h1");
    await p.reload();
    await ready(p, ".mine");
    assert.equal(await p.textContent("h1"), first);
  }
  await to(h, "control-new_round");
  await ready(a, ".fan");
  await ready(b, ".fan");
  await a.tap(".drawButton");
  await ready(a, ".mine");
  await h.tap("#picker summary");
  await to(h, "stage-4");
  await ready(h, "[data-to=control-open_exchange]");
  await to(h, "control-open_exchange");
  await ready(a, "#thought");
  await ready(b, "#thought");
  await a.fill("#thought", "一个问题，和一棵树。");
  await a.context().setOffline(true);
  await a.tap("#write button");
  await ready(a, "#notice:not(:empty)");
  await a.context().setOffline(false);
  await a.reload();
  await ready(a, "#thought");
  assert.equal(await a.inputValue("#thought"), "一个问题，和一棵树。");
  await go(a, "book0");
  await a.goBack();
  await ready(a, "#thought");
  assert.equal(await a.inputValue("#thought"), "一个问题，和一棵树。");
  await b.fill("#thought", "<p>另一位读者</p>");
  await b.tap("#write button");
  await ready(b, ".sent");
  await a.tap("#write button");
  await ready(a, ".sent");
  await to(h, "control-distribute");
  await ready(a, ".thought-card");
  await ready(b, ".thought-card");
  assert.equal(await a.textContent("blockquote"), "<p>另一位读者</p>");
  assert.equal(await b.textContent("blockquote"), "一个问题，和一棵树。");
  await wait(590);
  await check(a, "live/exchange");
  await check(h, "live/host");
  console.log("Flask + SQLite multiplayer passed");
}
async function main() {
  execFileSync("python", ["scripts/build_preview.py"]);
  servers.push(
    spawn("waitress-serve", ["--listen=127.0.0.1:8081", "app:app"], {
      env,
      stdio: "inherit",
    }),
    spawn(
      "python",
      [
        "-m",
        "http.server",
        "8082",
        "--bind",
        "127.0.0.1",
        "--directory",
        "preview-dist",
      ],
      { stdio: "ignore" },
    ),
  );
  for (const url of [live + "/health", preview])
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch(url)).ok) break;
      } catch {}
      await wait(250);
    }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  fs.mkdirSync("test-results", { recursive: true });
  await Promise.all([
    event(),
    (async () => {
      for (const [w, h] of [
        [320, 568],
        [375, 812],
        [390, 844],
        [430, 932],
      ])
        await gallery(w, h);
    })(),
  ]);
  assert.deepEqual(errors, []);
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    servers.forEach((s) => s.kill());
    fs.rmSync(dir, { recursive: true, force: true });
  });
