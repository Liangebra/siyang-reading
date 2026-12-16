"use strict";
const roles = [
  [
    "提问者",
    "以问题打开帷幕",
    "找出一个值得继续追问的问题。",
    "听见分享中让你疑惑、惊讶或尚未解释的地方。",
    "如果戈多始终没有出现，等待本身发生了什么变化？",
  ],
  [
    "质疑者",
    "从另一侧观看",
    "提出反例、补充条件或另一种解释。",
    "留意一个可以商榷的判断，寻找其成立的条件。",
    "于连的选择是否只能被理解为追求阶层上升？",
  ],
  [
    "联想者",
    "让作品走出舞台",
    "联系其他作品、学科或生活经验。",
    "寻找作品中的情境与你熟悉的事物之间的联系。",
    "等待是否也出现在我们面对未来的不确定性时？",
  ],
  [
    "阐释者",
    "重新理解所见",
    "用自己的语言重新解释分享中的一个观点。",
    "尝试提炼你所理解的核心思想，再换一种表达。",
    "我把等待理解为一种行动方式，而不仅是行动的缺失。",
  ],
  [
    "记录者",
    "为对话留下痕迹",
    "归纳本轮值得保留的观点、分歧和问题。",
    "留意交流中发生转变的理解，以及尚未达成共识的问题。",
    "我们刚才对自由有两种不同的理解，它们的分歧在哪里？",
  ],
];
const books = [
  {
    title: "等待戈多",
    author: "塞缪尔·贝克特",
    speaker: "梁敬皓",
    art: "godot",
    act: "第一幕 · 14:08—14:33",
    body: "两个等待者在荒凉的道路旁等待始终未出现的戈多。重复的对话、悬而未决的行动与空旷的舞台，让人重新思考时间、希望与意义。",
    question: "当等待并没有带来所期待的结果，它本身是否仍有意义？",
  },
  {
    title: "红与黑",
    author: "司汤达",
    speaker: "王艺博",
    art: "red-black",
    act: "第二幕 · 14:33—14:58",
    body: "于连·索雷尔在个人抱负与社会秩序之间不断寻找自己的位置。作品以细密的心理刻画揭示欲望、阶层、爱情与自我之间的张力。",
    question:
      "当一个人努力改变自己的处境，他是在成为自己，还是在扮演一个角色？",
  },
];
const stages = [
  "序幕",
  "第一幕 · 等待戈多",
  "第二幕 · 红与黑",
  "幕间",
  "帷幕之间",
  "余韵",
  "落幕",
];
const times = [
  "14:00—14:08",
  "14:08—14:33",
  "14:33—14:58",
  "14:58—15:03",
  "15:03—15:25",
  "15:25—15:30",
];
const prompts = [
  "等待是否也是一种行动？",
  "我们是在选择自己的生活，还是在扮演别人期待的角色？",
  "人能否在无法掌控的处境中决定自身生活的意义？",
];
const $ = (id) => document.getElementById(id),
  page = $("page"),
  host = document.body.dataset.host === "yes",
  demo = window.preview;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const local = host ? "主持台" : "现场",
  minutes = [8, 25, 25, 5, 22, 5, 0];
const accents = ["#ae2c1c", "#183590", "#075643", "#694c81", "#21336b"],
  stocks = ["#f9e4c6", "#ffcc36", "#f7b49a", "#f5c3ac", "#ffc2ba"];
const safe = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const art = (file, alt) =>
  `<img width="${file === "godot" ? 615 : file === "red-black" ? 620 : 350}" height="${file === "godot" ? 888 : file === "red-black" ? 887 : 484}" draggable="false" src="./static/art/${file}.webp" alt="${alt}">`;
const arrow = '<span class="arrow" aria-hidden="true"></span>';
const btn = (label, to, cls = "link", attr = "") =>
  `<button class="${cls}" data-to="${to}" ${attr}>${label}</button>`;
const fold = (label, body, id) =>
  `<details id="${id}"><summary>${label}</summary>${body}</details>`;
let s = null,
  busy = false,
  pendingRead = false,
  version = 0,
  syncTime = 0,
  toastTimer,
  draft = "",
  draftKey = "",
  revisionKey = "",
  originBox,
  active,
  ticker,
  edited = false;
const admitted = () => !!s && (host ? s.host : s.joined);
function msg(t) {
  clearTimeout(toastTimer);
  $("notice").textContent = t;
  toastTimer = setTimeout(() => ($("notice").textContent = ""), 4300);
}
function route() {
  let key = location.hash.slice(1);
  return /^(menu|demo|form|live|book[01]|read[01]|role[0-4]|tip[0-4]|guide)$/.test(
    key,
  )
    ? key
    : "live";
}
function go(key, replace = false) {
  if (key === route() && key !== "live") return;
  const swap =
    /^(role|book)/.test(key) && key.slice(0, -1) === route().slice(0, -1);
  history[replace || swap ? "replaceState" : "pushState"](
    { inside: replace || swap ? !!history.state?.inside : true },
    "",
    "#" + key,
  );
  paint("page");
}
function back() {
  if (history.state?.inside) history.back();
  else go("live", true);
}
window.addEventListener("popstate", () => paint("page"));
function mark(which) {
  document.body.dataset.scene = which;
}
function hero() {
  mark("cover");
  return `<section class="poster" id="poster">
 ${prints.poster(host)}
 <div class="title"><h1>帷幕<br><span>之${host ? "后" : "间"}</span></h1>
 <p>${host ? "主 持 人 入 口" : "思 扬 · 阅 读 剧 场"}</p></div>
 <div class="admit"><div><b>12.19</b><p>周六　14:00<br>图书馆二楼</p></div>
 ${btn((host ? "进入主持台" : "拉开帷幕") + arrow, "enter", "raise")}</div></section>`;
}
function form() {
  mark("form");
  return `<section class="entrance inset">${prints.eye(redInk)}
 <h1>${host ? "帷幕之后" : "请入座"}</h1>
 <form id="join">${demo ? "<p>本机演示</p>" : host ? '<label>主持人密码<input id="password" required type="password" autocomplete="current-password"></label>' : '<label>你的昵称<input id="name" maxlength="20" autocomplete="nickname" required></label><label>房间码<input id="code" required autocomplete="off" autocapitalize="none" spellcheck="false"></label>'}
 <button class="action">${host ? "登录主持台" : "入场"}${arrow}</button></form></section>`;
}
const redInk = "#df3920";
function directory() {
  mark("directory");
  const links = [local, "两本书", "五种身份", "九十分钟"];
  return `<nav class="index"><p>帷幕之间　／　目录</p>
 ${["live", "book0", "role0", "guide"].map((r, i) => btn(links[i] + arrow, r, "leaf")).join("")}
 <a href="${host ? "./" + (demo ? "index.html" : "") : "./host" + (demo ? ".html" : "")}">${host ? "成员入口" : "进入主持台"} ↗</a></nav>`;
}
function simulation() {
  mark("form");
  return `<section class="inset simulate"><h1>演示场景</h1><p>仅在本页模拟，可随时切换。</p>${Object.entries(
    {
      entry: "入场",
      deck: "第一幕 · 抽卡",
      ...(host ? {} : { role: "第二幕 · 已抽取" }),
      pause: "幕间",
      write: "匿名投稿",
      read: "思想已交换",
      after: "余韵",
      end: "落幕",
    },
  )
    .map(([k, v]) => btn(v + arrow, "scene-" + k, "option"))
    .join("")}</section>`;
}
function liveTag() {
  if (!admitted()) return "";
  return `<div class="now"><span>${stages[s.stage]}</span><time id="timer"></time></div>`;
}
function book(i, full) {
  const b = books[i];
  mark(i ? "rouge" : "godot");
  const img = art(b.art, b.title + " · 思扬读书会书影");
  if (full)
    return `<article class="reading inset">${btn(img, "back", "enlarge", 'aria-label="收起书影"')}
 <p>${b.act}</p><h1>${b.title}</h1><p>${b.author}　／　${b.speaker} 分享</p>
 <p class="prose">${b.body}</p><blockquote>${b.question}</blockquote>${btn("← 返回书目", "back")}</article>`;
  return `<article class="book swipe b${i}" data-at="${i}" data-set="book">
 <div class="bookTitle"><p>${b.act}</p><h1>${b.title}</h1><p>${b.author}</p></div>
 <div class="picture">${btn(img, "read" + i, "coverArt", 'aria-label="展开' + b.title + '"')}<span>${b.speaker}　分享</span></div>
 <p class="question">${i ? "于连渴望的，究竟是谁的目光？" : "如果明天他还不来呢？"}</p>
 <div class="turn">${btn("展开书目 ↗", "read" + i)}${btn(i ? "← 等待戈多" : "红与黑 →", "book" + (1 - i))}</div></article>`;
}
function role(i, full = false, mine = false) {
  const r = roles[i],
    img = art("role-" + (i + 1), r[0] + "身份卡");
  mark("portrait");
  page.style.setProperty("--tone", accents[i]);
  page.style.setProperty("--stock", stocks[i]);
  if (full)
    return `<article class="reading inset tip">${btn(img, "back", "enlarge", 'aria-label="收起身份卡"')}
 <h1>${r[0]}</h1><h2>${r[1]}</h2><p class="prose">${r[2]}</p><h3>倾听时</h3><p class="prose">${r[3]}</p>
 <h3>交流时</h3><blockquote>${r[4]}</blockquote>${btn("← 返回", "back")}</article>`;
  return `<article class="portrait ${mine ? "mine" : "swipe"}" data-at="${i}" data-set="role">
 ${mine ? liveTag() : `<div class="counter">身份图鉴 <b>${i + 1} <small>/ 5</small></b></div>`}
 <div class="frame"><span>${mine ? "第" + s.round + "轮 · 我的身份" : r[1]}</span>${btn(img, "tip" + i, "portraitArt", 'aria-label="查看' + r[0] + '交流提示"')}</div>
 <div class="caption"><h1>${r[0]}</h1><p>${r[2]}</p></div>
 <div class="turn">${mine ? btn("身份图鉴", "role" + i) : btn("←", "role" + ((i + 4) % 5), "dir", 'aria-label="上一张"')}
 ${btn("交流提示 ↗", "tip" + i)}
 ${mine ? bookLink() : btn("→", "role" + ((i + 1) % 5), "dir", 'aria-label="下一张"')}</div>
 ${mine ? "" : rules()}</article>`;
}
function rules() {
  return fold(
    "抽取与轮换",
    "<p>每轮每人一个身份，五种身份均衡分配。先独立思考，再与邻座交流。主持人开启新一轮后，重新抽取。</p>",
    "rules",
  );
}
function bookLink() {
  return btn(
    s.stage === 1 || s.stage === 2 ? "本幕书目" : "书目",
    "book" + (s.stage === 2 ? 1 : 0),
  );
}
function programme() {
  mark("programme");
  const current = admitted() ? s.stage : -1;
  const details = [
    "介绍规则，抽取本轮身份。",
    ...books.map(
      (b) =>
        b.speaker +
        "分享 13 分钟，独立思考 2 分钟，同伴交流 3 分钟，身份行动 5 分钟，分享者回应 2 分钟。",
    ),
    "短暂休息，记下两本书之间的联系。",
    "匿名写下一段文字。交换后，读一位成员的想法，再一起讨论。",
    "记录者归纳分歧与共识，自愿合影。",
    "活动结束。",
  ];
  return `<section class="programme inset"><h1>90<sup>′</sup></h1><div class="date">12 月 19 日<br>14:00 — 15:30</div>
 ${stages.map((n, i) => `<details id="act${i}" class="event ${i === current ? "current" : ""}"><summary><time>${times[i]?.slice(0, 5) || "15:30"}</time><strong>${n}</strong><small>${current === i ? "当前" : current + 1 === i && current >= 0 ? "下幕" : ""}</small></summary><p>${details[i]}</p></details>`).join("")}
 <p>点按幕名，查看安排</p></section>`;
}
let preloaded = false;
function deck() {
  if (!preloaded) {
    preloaded = true;
    for (let n = 1; n <= 5; n++) {
      const i = new Image();
      i.src = "./static/art/role-" + n + ".webp";
    }
  }
  mark("deck");
  return `<section class="deal">${liveTag()}
 <div class="inset"><p>${safe(s.name)}　／　第 ${s.round} 轮</p>
 <h1>${s.drawing ? "抽一张，<br>换个角度" : "等候开场"}</h1></div>
 ${
   s.drawing
     ? `<div class="fan">${prints.many(5, (i) => btn(prints.back(), "draw", "card-back", `style="--i:${i - 2}" aria-label="抽取第 ${i + 1} 张身份卡"`))}</div>
 <div class="inset">${btn("点选卡牌，或按此抽取" + arrow, "draw", "drawButton")}</div>`
     : prints.eye() + `<p class="inset">等待主持人开放本轮抽取</p>`
 }
 <div class="inset"> <div class="turn">${bookLink()}${btn("身份图鉴 ↗", "role0")}</div>${rules()}</div></section>`;
}
function exchange() {
  const received = s.received,
    writing = !received && s.exchange === "open" && (!s.submitted || edited);
  mark(received ? "receive" : writing ? "writing" : "sent");
  let body;
  if (received)
    body = `<article class="thought-card"><div class="quote">“</div><blockquote class="${received.length > 78 ? "long" : ""}">${safe(received)}</blockquote><p>—— 来自一位读者</p></article>${fold("如何回应", "<p>说说你想追问的地方，也可以从另一本书里找一个不同的答案。</p>", "answer")}`;
  else if (writing)
    body = `<form id="write">${prints.letter(true)}<h1>留一句话</h1>
 <label for="thought">给一位还不知道名字的读者</label>
 <textarea id="thought" placeholder="读到这里，我在想……" maxlength="600" rows="6">${safe(draft)}</textarea>
 <p id="count">${draft.length} / 600</p><button class="action" ${draft.trim() ? "" : "disabled"}>${s.submitted ? "更新匿名思想" : "提交匿名思想"} ${arrow}</button></form>`;
  else
    body = `<div class="sent">${prints.letter(false)}<h1>${s.submitted ? "已寄出" : s.exchange === "distributed" ? "圆桌开始" : "静候来信"}</h1>
 <p>${s.submitted ? "交换开始后，这里会收到另一位读者的话。" : s.exchange === "distributed" ? "一起听听大家留下了什么。" : "主持人开放投稿后，即可匿名写下想法。"}</p>
 ${s.submitted && s.exchange === "open" ? btn("修改文字 ↗", "edit") : ""}</div>`;
  return `<section class="exchange">${liveTag()}<div class="inset">${body}${fold("圆桌讨论 · 三个问题", prompts.map((q) => "<p>" + q + "</p>").join(""), "ideas")}</div></section>`;
}
function interval() {
  mark("rest" + s.stage);
  return `<section class="interlude">${liveTag()}<div class="inset"><h1>${["幕间", "余韵", "落幕"][[3, 5, 6].indexOf(s.stage)]}</h1><p>${s.stage === 3 ? "休息五分钟，想一想这两本书在哪里相遇。" : s.stage === 5 ? "给今天的谈话，留一个还没有答案的问题。" : "帷幕落下，阅读还在继续。"}</p></div>
 ${prints.rest(s.stage)}<div class="turn">${bookLink()}${btn("查看议程 →", "guide")}</div></section>`;
}
function podium() {
  mark("host");
  const count = s.members.filter((m) => m.role !== null).length;
  const operation =
    s.stage < 3
      ? btn(
          (s.drawing ? "关闭抽卡" : "开放本轮抽卡") + arrow,
          "control-drawing",
          "action",
        )
      : s.stage !== 4
        ? ""
        : s.exchange === "distributed"
          ? "<p>思想已交换，可以开始回应。</p>"
          : s.exchange === "open"
            ? btn(
                "停止投稿并交换" + arrow,
                "control-distribute",
                "action",
                s.thoughtCount < 2 ? "disabled" : "",
              ) + (s.thoughtCount < 2 ? "<p>至少两人投稿后可交换</p>" : "")
            : btn("开放匿名投稿" + arrow, "control-open_exchange", "action");
  const switches = stages
    .map((n, i) =>
      btn(
        n + (s.stage === i ? "　· 当前" : ""),
        "stage-" + i,
        "option",
        s.stage === i ? "disabled" : "",
      ),
    )
    .join("");
  const names = s.members
    .map(
      (m) =>
        `<p class="pair"><span>${safe(m.name)}</span>${m.role === null ? "待抽取" : roles[m.role][0]}</p>`,
    )
    .join("");
  return `<section class="podium inset"><p>主持台　／　第 ${s.round} 轮</p>
 <h1>${stages[s.stage]}</h1><div class="dial"><div id="arc"></div><time id="timer"></time></div>
 <div class="stats"><span><b>${s.members.length}</b> 人入场</span>${s.stage < 3 ? count + " 人已抽取" : s.thoughtCount + " 份投稿"}</div>
 ${operation}
 ${s.stage < 6 ? btn("下一幕　" + stages[s.stage + 1] + arrow, "stage-" + (s.stage + 1), "next") : ""}
 ${s.stage < 3 ? btn("开始新一轮 ↻", "control-new_round") : ""}
 ${s.stage === 0 && !s.deadline ? btn("开始序幕计时", "stage-0") : ""}
 ${fold("全部阶段 · 手动切换", switches, "picker")}
 ${fold("成员与身份分配", names || "<p>等待成员加入</p>", "members")}
 ${fold("活动数据管理", "<p>清空后，所有成员、身份与投稿将被删除。</p>" + btn("清空活动数据", "control-reset", "option"), "reset")}</section>`;
}
function content(r) {
  if (r === "menu") return directory();
  if (r === "demo" && demo) return simulation();
  if (r === "guide") return programme();
  if (/^(book|read)/.test(r)) return book(+r.slice(-1), r.startsWith("read"));
  if (/^(role|tip)/.test(r)) return role(+r.slice(-1), r.startsWith("tip"));
  if (!s && r !== "form" && !(host && !demo)) return hero();
  if (!admitted()) return !demo && (r === "form" || host) ? form() : hero();
  if (host) return podium();
  if (s.stage < 3) return s.role === null ? deck() : role(s.role, false, true);
  return s.stage === 4 ? exchange() : interval();
}
function motion(el, keys, duration = 360, extra = {}) {
  if (!el?.animate || reduce.matches) return;
  return el.animate(keys, {
    duration,
    easing: "cubic-bezier(.19,.82,.21,1)",
    ...extra,
  });
}
function paint(kind = "update") {
  const paintId = ++paintVersion;
  const r = route(),
    index = r === "menu" || r === "demo";
  const stay = kind === "update" && active === r;
  const opened = stay
    ? [...page.querySelectorAll("details[open]")].map((d) => d.id)
    : [];
  const focus = document.activeElement?.closest("details")?.id;
  const prev = active;
  active = r;
  const update = () => {
    if (paintId !== paintVersion) return;
    $("brand").hidden = r !== "live";
    $("brand").textContent =
      admitted() && !host ? "思扬 · 阅读剧场" : "思扬读书会";
    $("back").hidden = r === "live";
    $("back").textContent =
      index || /^(read|tip|form)/.test(r) ? "← 返回" : "← " + local;
    $("open-nav").hidden = r === "menu";
    if (demo) $("demo").hidden = r === "demo";
    page.innerHTML = content(r);
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(
        document.body.dataset.scene === "portrait" ? page : $("folio"),
      ).backgroundColor;
    if (!stay) {
      window.scrollTo(0, 0);
      if (kind === "page") page.focus({ preventScroll: true });
    }
    for (const id of opened) if ($(id)) $(id).open = true;
    if (focus && stay)
      $(focus)?.querySelector("summary")?.focus({ preventScroll: true });
    if ($("thought")) $("thought").value = draft;
    ticker = null;
    tick();
  };
  if (
    kind === "page" &&
    document.startViewTransition &&
    !reduce.matches &&
    prev &&
    r !== "live" &&
    !index &&
    !/^(book|role)/.test(r)
  ) {
    document.startViewTransition(update);
    return;
  }
  update();
  if (stay || reduce.matches) return;
  if (kind === "sent")
    motion(
      page.querySelector(".letter"),
      [
        { transform: "translate(-50%,80%) rotate(-30deg) scale(.4)" },
        { transform: "none" },
      ],
      480,
    );
  const portrait = page.querySelector(".portraitArt");
  if (portrait && originBox && r === "live") {
    const end = portrait.getBoundingClientRect(),
      start = originBox;
    motion(
      portrait,
      [
        {
          transform: `translate(${start.x + start.width / 2 - end.x - end.width / 2}px,${start.y + start.height / 2 - end.y - end.height / 2}px) rotate(-12deg) scale(.42)`,
        },
        { transform: "rotate(4deg) scale(1.03)", offset: 0.77 },
        { transform: "rotate(2deg)" },
      ],
      480,
    );
    motion(
      page.querySelector(".caption"),
      [{ transform: "translateY(32px)", opacity: 0 }, {}],
      360,
      { delay: 100, fill: "backwards" },
    );
  } else if (index) {
    page
      .querySelectorAll("button")
      .forEach((b, i) =>
        motion(b, [{ transform: "translateX(90px)", opacity: 0 }, {}], 300, {
          delay: i * 25,
          fill: "backwards",
        }),
      );
  } else if (r === "live" && s?.received && !host) {
    motion(
      page.querySelector(".thought-card"),
      [
        { clipPath: "inset(0 0 100% 0)", transform: "translateY(35px)" },
        { clipPath: "inset(0)", transform: "none" },
      ],
      550,
    );
  } else if (kind === "stage" || kind === "enter") {
    motion(
      page,
      [{ clipPath: "inset(0 98% 0 0)" }, { clipPath: "inset(0)" }],
      420,
    );
  } else if (kind === "page") {
    const dir = prev && prev.slice(-1) > r.slice(-1) ? -1 : 1;
    motion(
      page.querySelector(".swipe") || page,
      [{ transform: `translateX(${dir * 65}px)`, opacity: 0.4 }, {}],
      320,
    );
  }
  if (kind !== "update")
    page
      .querySelectorAll(".card-back")
      .forEach((b, i) =>
        motion(b, [{ transform: "translate(-50%,40%) rotate(0)" }, {}], 430, {
          delay: i * 36,
          fill: "backwards",
        }),
      );
}
function tick() {
  if (
    $("back") &&
    !$("back").hidden &&
    admitted() &&
    /^(book|role|guide)/.test(route())
  ) {
    const label = "← " + local + " · " + stages[s.stage].split(" · ")[0];
    if ($("back").textContent !== label) $("back").textContent = label;
  }
  const clock = $("timer");
  if (!clock || !s) return;
  let t = s.deadline
    ? Math.max(
        0,
        Math.ceil(
          s.deadline - s.serverTime - (performance.now() - syncTime) / 1000,
        ),
      )
    : minutes[s.stage] * 60;
  if (ticker === t) return;
  ticker = t;
  clock.textContent =
    s.stage === 6
      ? "00:00"
      : !s.deadline && !host
        ? "待开始"
        : String(Math.floor(t / 60)).padStart(2, "0") +
          ":" +
          String(t % 60).padStart(2, "0");
  if ($("arc"))
    $("arc").innerHTML = prints.arc(
      Math.min(1, t / (minutes[s.stage] * 60 || 1)),
    );
}
async function api(path, data) {
  if (demo) return demo.api(path, data);
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 8500);
  try {
    const res = await fetch("/api/" + path, {
      method: data ? "POST" : "GET",
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
      cache: "no-store",
      signal: ctrl.signal,
    });
    if (!res.ok) {
      let error = Error((await res.json()).error || "操作未完成");
      error.status = res.status;
      throw error;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
function remember(value) {
  draft = value;
  try {
    if (value) sessionStorage.setItem(draftKey, value);
    else sessionStorage.removeItem(draftKey);
  } catch {}
}
function accept(next, kind) {
  const old = s;
  s = next;
  syncTime = performance.now();
  $("signal").textContent = "";
  const { serverTime, ...rest } = s,
    key = JSON.stringify(rest);
  if (key === revisionKey && !kind) {
    tick();
    return;
  }
  revisionKey = key;
  const stage = old && s.stage !== old.stage,
    changed = old && old.round !== s.round;
  const fresh =
    "draft:" +
    location.pathname +
    ":" +
    (demo ? "demo" : "live") +
    ":" +
    s.generation;
  if (!host) {
    if (fresh !== draftKey || !s.joined) {
      if (draftKey && draftKey !== fresh) remember("");
      draftKey = fresh;
      draft = "";
      edited = false;
      try {
        draft = sessionStorage.getItem(draftKey) || "";
      } catch {}
      if (draft && draft !== s.ownThought) edited = true;
    }
    if (
      s.received ||
      !s.joined ||
      s.exchange === "distributed" ||
      s.stage === 6
    ) {
      remember("");
      edited = false;
    }
    if (s.submitted && s.ownThought === draft) {
      remember("");
      edited = false;
    }
  }
  if (
    active &&
    !kind &&
    old &&
    !admitted() &&
    !(host ? old.host : old.joined) &&
    $("join")
  )
    return;
  if (
    !kind &&
    old &&
    s.joined &&
    s.stage === 4 &&
    s.exchange === "open" &&
    $("thought") &&
    s.ownThought === old.ownThought
  ) {
    tick();
    return;
  }
  if (route() !== "live" && route() !== "form" && active && !kind) {
    if ((stage || changed) && admitted())
      msg("现场 · " + stages[s.stage] + "　第 " + s.round + " 轮");
    if (route() !== "guide") {
      tick();
      return;
    }
  }
  if (admitted() && route() === "form") history.replaceState(null, "", "#live");
  if ((stage || changed) && !draft) edited = false;
  paint(
    kind ||
      (stage || changed || old?.received !== s.received ? "stage" : "update"),
  );
}
async function refresh() {
  if (pendingRead || busy || document.hidden) return;
  pendingRead = true;
  const id = version;
  try {
    const next = await api("state");
    if (id === version) accept(next);
  } catch {
    if (id === version) $("signal").textContent = "连接中断 · 正在重试";
  } finally {
    pendingRead = false;
  }
}
async function run(path, data, kind) {
  if (busy) return;
  busy = true;
  version++;
  page.setAttribute("aria-busy", "true");
  const waiting = setTimeout(
    () => ($("signal").textContent = "正在同步…"),
    550,
  );
  const input = $("thought");
  if (input) input.readOnly = true;
  try {
    await api(path, data);
    if (path === "thought") {
      edited = false;
      remember("");
    }

    const next = await api("state");
    accept(next, kind);
  } catch (e) {
    msg(e.status || demo ? e.message : "连接未确认，请核对现场后重试");
    if (e.status === 409 || !e.status)
      try {
        accept(await api("state"));
      } catch {
        $("signal").textContent = "等待恢复连接";
      }
  } finally {
    clearTimeout(waiting);
    if ($("signal").textContent === "正在同步…") $("signal").textContent = "";
    if (input) input.readOnly = false;
    page.removeAttribute("aria-busy");
    busy = false;
    originBox = null;
    page.querySelector(".chosen")?.classList.remove("chosen");
  }
}
let entering = false;
async function enter(dx = 0) {
  if (entering) return;
  const fold = page.querySelector(".folds");
  const curtain = motion(
    fold,
    [
      { transform: "translateX(" + dx + "px)" },
      { transform: "translateX(320px)" },
    ],
    255,
    { fill: "forwards" },
  );
  if (curtain) {
    entering = true;
    await curtain.finished.catch(() => {});
    entering = false;
    if (!fold.isConnected) return;
  }
  if (!s) {
    curtain?.cancel();
    refresh();
    msg("正在连接现场");
    return;
  }
  if (!demo) {
    go("form");
    return;
  }
  run(host ? "login" : "join", {}, "enter");
}
function draw(card) {
  if (busy || !s.drawing || s.role !== null) return;
  card = card || page.querySelectorAll(".card-back")[2];
  originBox = card.getBoundingClientRect();
  card.classList.add("chosen");
  run("draw", { round: s.round, generation: s.generation }, "draw");
}
function control(key) {
  const [type, action] = key.split("-");
  const p = {
    action: type === "stage" ? "stage" : action,
    revision: s.revision,
  };
  if (type === "stage") {
    p.stage = +action;
    if (!confirm("开启「" + stages[p.stage] + "」并开始计时？")) return;
  }
  if (action === "new_round" && !confirm("开启新一轮并重新抽取身份？")) return;
  if (action === "distribute" && !confirm("停止投稿并分配所有思想？")) return;
  if (action === "reset") {
    if (prompt("输入 RESET 确认清空全部活动数据") !== "RESET") return;
    p.confirm = "RESET";
  }
  run("control", p, type === "stage" ? "stage" : undefined);
}
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (busy) return;
  if (e.target.id === "write") {
    const body = $("thought").value.trim();
    if (!body) return;
    motion(
      e.target,
      [
        { transform: "none" },
        { transform: "translateY(-40px) scale(.86)", opacity: 0 },
      ],
      210,
    );
    run("thought", { body }, "sent");
    return;
  }
  if (e.target.id === "join") {
    if (!host && !$("name").value.trim()) {
      msg("请填写昵称");
      return;
    }
    run(
      host ? "login" : "join",
      host
        ? { password: $("password").value }
        : { name: $("name").value.trim(), code: $("code").value.trim() },
      "enter",
    );
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "thought") return;
  remember(e.target.value);
  $("count").textContent = draft.length + " / 600";
  $("write").querySelector("button").disabled = !draft.trim();
});
let ignoreClick = 0,
  lastDrawingToggle = -Infinity;
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (entering || busy || (performance.now() < ignoreClick && e.detail)) {
    e.preventDefault();
    return;
  }
  if (b.id === "back") {
    if (/^(read|tip|menu|demo|form)/.test(route())) back();
    else go("live", true);
    return;
  }
  const to = b.dataset.to;
  if (!to) return;
  if (to === "enter") return enter();
  if (to === "back") return back();
  if (to === "draw") return draw(b.closest(".card-back"));
  if (to === "edit") {
    edited = true;
    draft = draft || s.ownThought || "";
    paint("edit");
    $("thought").focus();
    return;
  }
  if (to.startsWith("scene-") && demo) {
    version++;
    demo.scene(to.slice(6));
    history.replaceState(null, "", "#live");
    demo.api("state").then((v) => accept(v, "stage"));
    return;
  }
  if (to.startsWith("stage-") || to.startsWith("control-")) {
    if (to === "control-drawing") {
      const now = performance.now();
      if (now - lastDrawingToggle < 500) return;
      lastDrawingToggle = now;
    }
    return control(to);
  }
  go(to, route() === "menu" || route() === "demo");
});
let paintVersion = 0;
let gesture;
page.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || busy || e.button !== 0) return;
  const area = e.target.closest(".poster,.swipe,.fan");
  if (!area || e.target.closest("details")) return;
  const card = e.target.closest(".card-back");
  gesture = {
    area,
    card,
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId,
    dx: 0,
    dy: 0,
  };
});
page.addEventListener("pointermove", (e) => {
  const g = gesture;
  if (!g || g.id !== e.pointerId || !g.area.isConnected) return;
  g.dx = e.clientX - g.x;
  g.dy = e.clientY - g.y;
  if (Math.abs(g.dx) + Math.abs(g.dy) < 7) return;
  if (!g.started) {
    if (!g.card && Math.abs(g.dy) > Math.abs(g.dx)) {
      gesture = null;
      return;
    }
    g.area.setPointerCapture(e.pointerId);
    g.started = true;
  }
  if (reduce.matches) return;
  if (g.card) {
    g.card.style.setProperty("--rise", Math.max(-82, Math.min(0, g.dy)) + "px");
    g.card.style.zIndex = 6;
  } else if (g.area.id === "poster")
    g.area.style.setProperty("--pull", Math.max(0, g.dx) + "px");
  else g.area.style.transform = `translateX(${g.dx * 0.56}px)`;
});
function finish(e) {
  const g = gesture;
  if (!g || g.id !== e.pointerId) return;
  gesture = null;
  if (!g.started) return;
  const pulled = g.area.querySelector(".folds") || g.area;
  const start = getComputedStyle(pulled).transform;
  g.area.style.removeProperty("--pull");
  g.area.style.transform = "";
  if (g.card) {
    g.card.style.removeProperty("--rise");
    g.card.style.zIndex = "";
  }
  if (e.type === "pointerup" && !busy && g.area.isConnected) {
    ignoreClick = performance.now() + 250;
    if (g.card && g.dy < -36) return draw(g.card);
    if (g.area.id === "poster" && g.dx > 46) return enter(g.dx);
    if (g.area.dataset.set && Math.abs(g.dx) > 42) {
      const { set, at } = g.area.dataset,
        n = set === "book" ? 2 : 5;
      return go(set + ((+at + (g.dx < 0 ? 1 : -1) + n) % n));
    }
  }
  if (!g.card)
    motion(pulled, [{ transform: start }, { transform: "none" }], 270, {
      easing: "cubic-bezier(.2,1.28,.4,1)",
    });
}
page.addEventListener("pointerup", finish);
page.addEventListener("pointercancel", finish);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && route() !== "live") back();
});
refresh();
setInterval(refresh, 1800);
setInterval(tick, 300);
document.addEventListener("visibilitychange", refresh);
window.addEventListener("online", refresh);
window.addEventListener("pageshow", refresh);
setTimeout(() => {
  if (!active) paint();
}, 600);
