// Original stage cuts, in a 390-unit print space. Curves are drawn in the page
// so the folds, stage light and time lines respond directly to movement.
const prints = (() => {
  const ink = "#171921",
    red = "#e03a22",
    paper = "#f8f0db",
    blue = "#173e93",
    gold = "#ffbb3d";
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const svg = (content, h = 400, cls = "", stretch = false) =>
    `<svg class="${cls}" aria-hidden="true" viewBox="0 0 390 ${h}" ${stretch ? 'preserveAspectRatio="none"' : ""} xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  const path = (d, f = ink) => `<path fill="${f}" d="${d}"/>`;
  const dot = (x, y, r, f = red) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const line = (d, c = ink, w = 1) =>
    `<path fill="none" stroke="${c}" stroke-width="${w}" d="${d}"/>`;
  const group = (tr, content, cls = "") =>
    `<g class="${cls}" transform="${tr}">${content}</g>`;
  const man = (x, y, k = 1, flip = 1, c = ink) =>
    group(
      `translate(${x} ${y}) scale(${k * flip} ${k})`,
      path(
        "M-3-79Q-5-82-5-88L-10-89Q-13-91-6-92Q-7-101 0-101Q8-102 7-93Q18-91 7-89L7-86L10-82L7-82L7-78L3-78L4-76Q11-74 12-69L13-45L11-44L15-31L9-31L6-5L13-2L12 0L2 0L0-31L-6-6L0-2L0 0H-11L-10-32L-15-33L-11-52L-12-68Q-11-74-3-76Z",
        c,
      ) +
        path("M4-74L7-58L8-70Z", paper) +
        line("M-10-46L-5-52L-7-63", paper, 0.75),
    );
  function folds() {
    return (
      path("M310-5C344 242 295 411 100 501L426 640V-5Z", red) +
      many(19, (i) => {
        let t = i / 18,
          x = 310 + 155 * t,
          y = 501 + 141 * t;
        return path(
          `M${x} -5C${344 + 160 * t} ${242 + 94 * t} ${295 + 165 * t} ${411 + 128 * t} ${100 + 328 * t} ${y}l${9 + 7 * t} ${4 + 3 * t}C${317 + 163 * t} ${416 + 132 * t} ${348 + 155 * t} ${250 + 100 * t} ${x} -5`,
          i % 4 === 0 ? "#7f191d" : "#aa211b",
        );
      }) +
      many(9, (i) =>
        line(
          `M${319 + i * 17} 0C${352 + i * 18} 283 ${320 + i * 19} ${426 + i * 14} ${122 + i * 36} ${511 + i * 15}`,
          "#ff8650",
          0.9,
        ),
      )
    );
  }
  function poster(host) {
    return svg(
      dot(124, 438, 57, host ? gold : "#ed512b") +
        path("M-10 535L410 648V800H-10", ink) +
        path(
          "M72 556L252 604L287 610L82 555 M164 581L332 628L372 637L178 580",
          host ? red : blue,
        ) +
        group("", folds(), "folds") +
        man(82, 558, 0.85) +
        man(169, 582, 0.68, -1) +
        line("M177 557l15 31", ink, 1.8),
      780,
      "front",
      true,
    );
  }
  const eye = (color = blue) =>
    svg(
      path("M-36 202Q95-8 426 40Q260 289-36 202", paper) +
        dot(198, 125, 91, color) +
        dot(198, 125, 39, ink) +
        dot(218, 103, 11, paper) +
        many(29, (i) =>
          group(
            `rotate(${(i * 360) / 29} 198 125)`,
            line("M198 42V80", paper, 0.8),
          ),
        ),
      252,
      "eye",
    );
  function back() {
    return svg(
      path("M0 0H390V550H0Z", paper) +
        path("M0 0H335Q77 96 0 460", red) +
        path("M390 52Q230 406 19 550H390", blue) +
        dot(194, 263, 86, ink) +
        many(16, (i) =>
          line(
            `M${36 + i * 16} 0Q${18 + i * 11} 100 0 ${80 + i * 22}`,
            paper,
            1.3,
          ),
        ) +
        path("M93 293Q155 202 298 238Q223 324 93 293", paper) +
        dot(196, 264, 34, red) +
        dot(196, 264, 14, ink),
      550,
      "backprint",
    );
  }
  function letter(open) {
    return svg(
      many(16, (i) =>
        line(
          `M-20 ${210 + i * 5} C90 ${208 - i * 4} 190 ${65 + i * 11} 418 ${90 - i * 6}`,
          open ? blue : paper,
          1.25,
        ),
      ) +
        group(
          open
            ? "translate(106 60) rotate(-12)"
            : "translate(223 7) rotate(13)",
          path("M0 91L70 0L154 90V189H0Z", red) +
            path("M1 90L70 133L153 90V190H0Z", "#b22619") +
            path("M0 189L76 117L154 189", red) +
            path("M0 90L70 133L154 90L70 0", ink) +
            (open
              ? path("M8 95V-10H144V95L70 133", paper) +
                many(4, (i) =>
                  line(`M29 ${16 + i * 19}h${i === 3 ? 56 : 93}`, blue, 2),
                )
              : path("M0 90L70 133L154 90", red)),
        ),
      305,
      "letter",
    );
  }
  function rest(stage) {
    return svg(
      dot(247, 164, 105, stage === 6 ? paper : gold) +
        path("M-30 327 Q122 225 400 318V391H-30Z", ink) +
        (stage === 6 ? "" : man(150, 283, 0.69) + man(194, 284, 0.55, -1)) +
        many(14, (i) =>
          line(
            `M0 ${328 + 6 * i} Q122 ${226 + i * 8} 400 ${320 + i * 4}`,
            paper,
            0.8,
          ),
        ),
      388,
      "hill",
    );
  }
  function arc(percent) {
    return svg(
      many(61, (i) =>
        group(
          `rotate(${i * 3 - 90} 195 205)`,
          line(
            `M195 17V${i % 5 === 0 ? 50 : 35}`,
            i / 60 <= percent ? gold : "#6375b3",
            i % 5 === 0 ? 3 : 1.2,
          ),
        ),
      ) + group(`rotate(${percent * 180 - 90} 195 205)`, dot(195, 35, 11, red)),
      218,
      "arc",
    );
  }
  return {
    poster,
    back,
    letter,
    eye,
    rest,
    arc,
    svg,
    dot,
    path,
    line,
    man,
    many,
  };
})();
