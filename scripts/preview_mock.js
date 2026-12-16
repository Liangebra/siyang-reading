// Only included by the Pages export. This tab is an isolated simulated room.
(() => {
  const host = document.body.dataset.host === "yes";
  const minutes = [8, 25, 25, 5, 22, 5, 0];
  const now = () => Math.floor(Date.now() / 1000);
  const key =
    "theatre:preview:3:" + host + location.pathname.replace(/[^/]*$/, "");
  function fresh() {
    return {
      host,
      joined: false,
      name: "读者",
      stage: 0,
      round: 1,
      drawing: false,
      exchange: "closed",
      role: null,
      submitted: false,
      ownThought: null,
      received: null,
      revision: 0,
      generation: 0,
      members: [
        { name: "读者甲", role: null },
        { name: "读者乙", role: null },
      ],
      thoughtCount: 0,
      deadline: 0,
    };
  }
  let s = fresh();
  try {
    s = JSON.parse(sessionStorage.getItem(key)) || s;
  } catch {}
  function save() {
    try {
      sessionStorage.setItem(key, JSON.stringify(s));
    } catch {}
  }
  function stage(n) {
    s.stage = n;
    s.deadline = now() + minutes[n] * 60;
    s.drawing = false;
    if (n !== 4 && s.exchange !== "distributed") s.exchange = "closed";
  }
  function draw() {
    if (s.role === null) {
      const available = [0, 1, 2, 3, 4].filter(
        (i) => !s.members.some((m) => m.role === i) && i !== s.last,
      );
      s.role = available[Math.floor(Math.random() * available.length)];
      s.members[0].role = s.role;
    }
  }
  function open() {
    s.exchange = "open";
    s.thoughtCount = host ? 2 : s.submitted ? 3 : 2;
  }
  function receive() {
    s.exchange = "distributed";
    if (s.submitted)
      s.received =
        s.ownThought === "等一个人，也是在给明天留一个位置。"
          ? "如果于连可以重来，他还会走上那架梯子吗？"
          : "等一个人，也是在给明天留一个位置。";
  }
  window.preview = {
    scene(n) {
      let g = s.generation + 1;
      s = fresh();
      s.generation = g;
      if (n === "entry") s.host = false;
      else {
        s.joined = !host;
        if (!host) s.members.unshift({ name: s.name, role: null });
        stage(
          { deck: 1, role: 2, pause: 3, write: 4, read: 4, after: 5, end: 6 }[
            n
          ] || 0,
        );
        if (n === "deck" || n === "role") {
          s.drawing = true;
          if (!host && n === "role") draw();
        }
        if (s.stage === 4) {
          open();
          if (n === "read") {
            s.submitted = !host;
            receive();
          }
        }
      }
      save();
    },
    async api(path, p = {}) {
      if (path === "state")
        return JSON.parse(JSON.stringify({ ...s, serverTime: now() }));
      if (path === "join") {
        if (s.stage === 6) throw Error("活动已结束");
        s.joined = true;
        s.name = p.name || "读者";
        s.members.unshift({ name: s.name, role: null });
        stage(1);
        s.drawing = true;
      }
      if (path === "login") s.host = true;
      if (path === "draw") {
        if (
          !s.joined ||
          !s.drawing ||
          s.round !== p.round ||
          s.generation !== p.generation
        )
          throw Error("本轮未开放");
        draw();
      }
      if (path === "thought") {
        if (!s.joined || s.exchange !== "open" || !p.body.trim())
          throw Error("无法投稿");
        s.ownThought = p.body.trim();
        s.submitted = true;
        s.thoughtCount = 3;
      }
      if (path === "control") {
        if (!s.host || s.revision !== p.revision) throw Error("请刷新主持台");
        switch (p.action) {
          case "stage":
            stage(p.stage);
            break;
          case "drawing":
            s.drawing = !s.drawing;
            break;
          case "new_round":
            s.round++;
            s.last = s.role;
            s.role = null;
            s.members.forEach((m) => (m.role = null));
            s.drawing = true;
            break;
          case "open_exchange":
            open();
            break;
          case "distribute":
            if (s.thoughtCount < 2) throw Error("至少需要两位成员投稿");
            receive();
            break;
          case "reset":
            s = { ...fresh(), generation: s.generation + 1, members: [] };
            break;
        }
        s.revision++;
        if (s.drawing)
          s.members.forEach((m, i) => (m.role = (i + s.round) % 5));
      }
      save();
      return { ok: true };
    },
  };
})();
