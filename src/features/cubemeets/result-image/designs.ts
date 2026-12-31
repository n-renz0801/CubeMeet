import { cubePattern, nightSky, scanLine } from "./scenery";
import { boxPath, Drawing, even, toned, type Box } from "./drawing";
import {
  BLACK,
  BOLD,
  cut,
  fit,
  HEAVY,
  linesOf,
  MEDIUM,
  SEMIBOLD,
  split,
  widthOf,
} from "./text-size";
import { laurel } from "./laurel";

// The three pictures of a finished event: Podium, Leaderboard and Champion, each in three sizes. Drawn
// in Figma first (page "Result image"); every number below comes from there.

export type PictureSize = "story" | "portrait" | "square";
export type PictureDesign = "podium" | "leaderboard" | "champion";

export const PICTURE_HEIGHT: Record<PictureSize, number> = {
  story: 1920,
  portrait: 1350,
  square: 1080,
};
export const PICTURE_WIDTH = 1080;

export type PicturePerson = {
  name: string;
  initials: string;
  // The address of the photo, or null for initials.
  photo: string | null;
  time: string;
  place: number;
  // Only when earned with the result that counts here.
  mark: "PR" | "Record" | null;
};

export type PictureContent = {
  cubemeet: string;
  event: string;
  // Its sign in the icon font.
  icon: string | null;
  format: string;
  // "30 December 2026, Quezon City", with what is known.
  line: string;
  // Best first, only people with a result.
  people: PicturePerson[];
};

const WHITE = "#FFFFFF";
const SOFT = "#B9C6F2";
const INK = "#0A1440";
const SHADE = "#020622";
const LIGHT = "#6896FF";
const PALE = "#B0C6FF";
const GOLD_TEXT = "#F3D48C";

type Metal = {
  high: string;
  mid: string;
  low: string;
  place: string;
  ring: [string, string, string];
  deep: string;
};
const METALS: [Metal, Metal, Metal] = [
  {
    high: "#F7E0A8",
    mid: "#E7C070",
    low: "#C99A48",
    place: "#785312",
    ring: ["#FCEBC0", "#DDB05A", "#A97A2C"],
    deep: "#603E08",
  },
  {
    high: "#EAEEF7",
    mid: "#C8D1E4",
    low: "#9CA9C6",
    place: "#435072",
    ring: ["#FFFFFF", "#C6CFE0", "#8593B2"],
    deep: "#1E2C56",
  },
  {
    high: "#EDC2A0",
    mid: "#D39A75",
    low: "#AB6F48",
    place: "#67361A",
    ring: ["#F6D2B6", "#C98A62", "#8A5230"],
    deep: "#4A200A",
  },
];
// People who share a place get the same metal.
const metalOf = (place: number) => METALS[Math.min(place, 3) - 1];

// ---- Surfaces

// Satin gold, silver or bronze: light at the top, deeper at the bottom, a fine bright edge.
function metalBox(
  art: Drawing,
  box: Box,
  place: number,
  { shine, angle, lip = 0 }: { shine: number; angle: number; lip?: number },
) {
  const metal = metalOf(place);
  art.shadow(box, 24, 46, -10, SHADE, 0.62);
  art.shadow(box, 3, 8, 0, SHADE, 0.28);
  art.box(box, toned(box, angle, even([metal.high, 0], [metal.mid, 0.44], [metal.low, 1])));
  art.edge(box, 2, metal.deep, 0.22, true);
  if (lip > 0) art.edge(box, lip, WHITE, 0.3);
  art.edge(box, 2, WHITE, 0.62);
  art.box(
    box,
    toned(
      box,
      116,
      even([WHITE, 0.26, 0], [WHITE, 0.42, shine], [WHITE, 0.47, shine * 0.35], [WHITE, 0.62, 0]),
    ),
  );
}

function placeNumber(
  art: Drawing,
  place: number,
  size: number,
  x: number,
  middle: number,
  room: number,
) {
  const look = { align: "center", spacing: -0.02, digits: true } as const;
  const text = String(place);
  const down = Math.max(1.5, size * 0.014);
  art.text(text, BLACK, size, WHITE, x, middle + down, room, { ...look, opacity: 0.5 });
  art.text(text, BLACK, size, metalOf(place).place, x, middle, room, look);
}

const circle = (x: number, y: number, size: number): Box => ({
  x: x - size / 2,
  y: y - size / 2,
  w: size,
  h: size,
  r: size / 2,
});

// The photo of someone, or the initials, in a fine metal ring on the podium.
function face(
  art: Drawing,
  person: PicturePerson,
  x: number,
  y: number,
  size: number,
  ringed = false,
) {
  if (ringed) {
    const [light, mid, deep] = metalOf(person.place).ring;
    const ring = circle(x, y, size + 22);
    art.shadow(ring, 16, 32, -6, SHADE, 0.6);
    art.box(ring, toned(ring, 155, even([light, 0], [mid, 0.45], [deep, 1])));
    art.box(circle(x, y, size + 10), "#0A1652");
  }
  const disc = circle(x, y, size);
  art.box(disc, toned(disc, 160, even(["#4C6EE6", 0], ["#2B46B0", 0.5], ["#1A2E86", 1])));
  if (size > 60) art.edge(disc, 2, WHITE, 0.2);
  art.text(person.initials, HEAVY, size * 0.33, WHITE, disc.x, y, size, {
    align: "center",
    spacing: -0.01,
    digits: false,
  });
  if (person.photo) art.photo(person.photo, disc.x, disc.y, size);
}

function markWidth(person: PicturePerson, height: number): number {
  return person.mark ? widthOf(person.mark, BOLD, height * 0.6) + height * 0.66 : 0;
}

// "PR" or "Record" on a small plate. `x` is its left, middle or right.
function mark(
  art: Drawing,
  person: PicturePerson,
  x: number,
  middle: number,
  height: number,
  text: string,
  plate: Parameters<Drawing["box"]>[1] | ((box: Box) => Parameters<Drawing["box"]>[1]),
  { align = "left", opacity }: { align?: "left" | "center" | "right"; opacity?: number } = {},
) {
  if (!person.mark) return;
  const w = markWidth(person, height);
  const left = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  const box = { x: left, y: middle - height / 2, w, h: height, r: height * 0.28 };
  art.box(box, typeof plate === "function" ? plate(box) : plate, opacity);
  art.text(person.mark, BOLD, height * 0.6, text, left, middle, w, {
    align: "center",
    digits: false,
  });
}

// ---- Text parts

// The icon and name of the event. Returns where it ends.
function eventLine(
  art: Drawing,
  content: PictureContent,
  middle: number,
  wanted: number,
  {
    from,
    room,
    color = WHITE,
    text = content.event,
    lines = 0,
  }: { from?: number; room: number; color?: string; text?: string; lines?: number },
): number {
  const iconShare = content.icon ? 0.86 + 0.36 : 0;
  const whole = widthOf(text, HEAVY, wanted, -0.02) + wanted * iconShare;
  const size = Math.min(wanted, (wanted * room) / whole);
  const total = Math.min(whole, room);
  const x = from ?? art.width / 2 - total / 2;
  if (content.icon) art.icon(content.icon, x, middle - size * 0.43, size * 0.86, color);
  art.text(text, HEAVY, size, color, x + size * iconShare, middle, 0, {
    spacing: -0.02,
    digits: true,
  });
  // A thin line at both sides that fades away.
  if (lines > 0 && x - 34 - lines > 40) {
    for (const left of [true, false]) {
      const box = { x: left ? x - 34 - lines : x + total + 34, y: middle - 1, w: lines, h: 2 };
      art.box({ ...box, r: 0 }, toned(box, left ? 90 : 270, even([PALE, 0, 0], [PALE, 1, 0.6])));
    }
  }
  return x + total;
}

function whenAndWhere(
  art: Drawing,
  content: PictureContent,
  middle: number,
  size: number,
  from?: number,
) {
  const room = art.width - 2 * (from ?? 70);
  const fits = fit(content.line, MEDIUM, size, room, 0, size * 0.8);
  art.text(
    cut(content.line, MEDIUM, fits, room),
    MEDIUM,
    fits,
    SOFT,
    from ?? 0,
    middle,
    art.width,
    { align: from === undefined ? "center" : "left", digits: false },
  );
}

type RowsLook = {
  x: number;
  y: number;
  w: number;
  row: number;
  size: number;
  inset: number;
  // Where the places have their middle, the faces theirs, and where the names start.
  columns?: [number, number, number];
};

// Everyone below the top 3, on dark glass.
function otherPlaces(art: Drawing, people: PicturePerson[], look: RowsLook) {
  if (people.length === 0) return;
  const { x, y, w, row, size, inset, columns } = look;
  const side = columns ? 34 : 30;
  const panel = { x, y, w, h: people.length * row + 2 * inset, r: 22 };
  art.shadow(panel, 26, 50, -14, SHADE, 0.6);
  // The deep blue under the glass, so the shadow stays outside.
  art.box(panel, "#122A8C", 0.55);
  art.box(panel, toned(panel, 180, even(["#7494FF", 0, 0.2], ["#4A6AE8", 1, 0.08])));
  art.path(boxPath(panel), { stroke: "#A4BEFF", strokeWidth: 1.5, strokeOpacity: 0.2 });

  const left = x + side;
  const right = x + w - side;
  const faceSize = row * 0.62;
  const [, faceAt, nameAt] = columns ?? [
    0,
    left + size * 1.65 + faceSize / 2,
    left + size * 1.65 + faceSize + size * 0.55,
  ];
  const timeSize = size * 1.08;
  const plate = size * 0.92;
  const roomFor = (person: PicturePerson) =>
    right -
    widthOf(person.time, HEAVY, timeSize, -0.03) -
    (person.mark ? markWidth(person, plate) + 18 : 0) -
    22 -
    nameAt;
  // The names have one size, unless one of them is very long.
  const nameSize = Math.min(
    ...people.map((person) =>
      fit(person.name, SEMIBOLD, size, roomFor(person), -0.005, size * 0.88),
    ),
  );
  people.forEach((person, index) => {
    const middle = y + inset + row * (index + 0.5);
    if (index > 0) {
      art.box({ x: left, y: middle - row / 2 - 1, w: right - left, h: 2, r: 0 }, PALE, 0.14);
    }
    art.text(
      String(person.place),
      HEAVY,
      size,
      SOFT,
      columns ? columns[0] - 60 : left,
      middle,
      120,
      { align: columns ? "center" : "left", spacing: -0.02, digits: true },
    );
    face(art, person, faceAt, middle, faceSize);
    art.text(person.time, HEAVY, timeSize, WHITE, left, middle, right - left, {
      align: "right",
      spacing: -0.03,
      digits: true,
    });
    const timeWidth = widthOf(person.time, HEAVY, timeSize, -0.03);
    mark(art, person, right - timeWidth - 18, middle, plate, WHITE, WHITE, {
      align: "right",
      opacity: 0.17,
    });
    const room = roomFor(person);
    const own = fit(person.name, SEMIBOLD, nameSize, room, -0.005, size * 0.62);
    art.text(
      cut(person.name, SEMIBOLD, own, room + 1, -0.005),
      SEMIBOLD,
      own,
      WHITE,
      nameAt,
      middle,
      0,
      {
        spacing: -0.005,
        digits: false,
      },
    );
  });
}

// ---- 1 Podium

const PODIUM = {
  story: {
    top: 204,
    title: 92,
    event: [376, 56],
    when: [440, 34],
    floor: 1236,
    high: [450, 374, 322],
    face: [212, 160],
    place: [124, 100],
    name: [40, 36],
    time: [122, 92],
    rows: 5,
    row: 63,
    rowSize: 35,
    inset: 10,
    line: 150,
    cube: 640,
    air: 1,
    scan: [1624, 42, 30],
  },
  portrait: {
    top: 60,
    title: 76,
    event: [202, 48],
    when: [256, 31],
    floor: 872,
    high: [356, 296, 256],
    face: [146, 114],
    place: [100, 82],
    name: [36, 32],
    time: [100, 78],
    rows: 4,
    row: 57,
    rowSize: 33,
    inset: 10,
    line: 130,
    cube: 520,
    air: 0.72,
    scan: [1160, 40, 29],
  },
  square: {
    top: 42,
    title: 60,
    event: [153, 39],
    when: [199, 28],
    floor: 688,
    high: [276, 232, 206],
    face: [112, 90],
    place: [80, 66],
    name: [31, 29],
    time: [84, 66],
    rows: 3,
    row: 52,
    rowSize: 31,
    inset: 7,
    line: 110,
    cube: 440,
    air: 0.72,
    scan: [896, 38, 28],
  },
};

function podium(content: PictureContent, size: PictureSize): Drawing {
  const W = PICTURE_WIDTH;
  const H = PICTURE_HEIGHT[size];
  const S = PODIUM[size];
  const { people } = content;
  const others = people.slice(3, 3 + S.rows);
  // Fewer people below: the podium stands lower and grows a little.
  const full = S.rows * S.row + 2 * S.inset;
  const free = full - (others.length > 0 ? others.length * S.row + 2 * S.inset : -10);
  const floor = S.floor + Math.round(free * 0.6);
  let high = S.high.map((value) => value + Math.round(Math.min(free * 0.24, 96)));
  let faces = S.face.map((value) => Math.round(value * (1 + Math.min(0.2, free / 1800))));
  const title = linesOf(content.cubemeet, HEAVY, S.title, W - 140, {
    spacing: -0.03,
    single: 0.78,
  });
  if (title.lines.length > 1) {
    high = high.map((value) => value - (size === "story" ? 44 : 16));
    faces = faces.map((value) => Math.round(value * 0.92));
  }

  const light = floor - high[0] - faces[0] * 0.62;
  const art = new Drawing(W, H);
  nightSky(art, light + faces[0] * 0.6, 0.46, 620);
  cubePattern(art, W - 70, S.cube * 0.36, S.cube, [W - 40, 60], S.cube * 0.62, 0.2);
  cubePattern(art, 60, H - S.cube * 0.12, S.cube * 0.9, [40, H - 60], S.cube * 0.55, 0.15);

  const top = people.slice(0, 3);
  const gap = 10;
  const wide = ((W - 120 - 2 * gap) / 3) * (top.length < 3 ? 1.24 : 1);
  const start = (W - top.length * wide - (top.length - 1) * gap) / 2;
  // Three: the first in the middle. Fewer: from left to right.
  const columns = top.length < 3 ? [0, 1] : [1, 0, 2];
  const leftOf = (index: number) => start + columns[index] * (wide + gap);
  art.glow(
    leftOf(0) + wide / 2,
    light,
    faces[0] * 2.2,
    faces[0] * 1.9,
    even([LIGHT, 0, 0.46], [LIGHT, 0.5, 0.166], [LIGHT, 1, 0]),
  );

  title.lines.forEach((line, index) =>
    art.textFrom(
      line,
      HEAVY,
      title.size,
      WHITE,
      40,
      S.top + index * title.size * 1.06,
      W - 80,
      1.16,
      {
        align: "center",
        spacing: -0.03,
      },
    ),
  );
  const lower = (title.lines.length - 1) * title.size * 0.98 - (S.title - title.size) * 0.6;
  eventLine(art, content, S.event[0] + lower, S.event[1], { room: W - 160, lines: S.line });
  whenAndWhere(art, content, S.when[0] + lower, S.when[1]);

  const times = top.map((person, index) =>
    fit(person.time, BLACK, S.time[index === 0 ? 0 : 1], wide - 60, -0.035),
  );
  if (top.length > 2) times[1] = times[2] = Math.min(times[1], times[2]);
  // The first one last, so it lies over its neighbors.
  for (const index of [1, 2, 0].filter((at) => at < top.length)) {
    const person = top[index];
    const metal = metalOf(person.place);
    const other = index === 0 ? 0 : 1;
    const h = high[Math.min(person.place, 3) - 1];
    const x = leftOf(index);
    const y = floor - h;
    const middle = x + wide / 2;
    const lip = Math.round(S.place[1] * 0.13);
    metalBox(art, { x, y, w: wide, h, r: 20 }, person.place, {
      shine: person.place === 1 ? 0.22 : 0.16,
      angle: 180,
      lip,
    });
    const faceAt = y - faces[other] / 2 - (other === 0 ? 40 : 30) * S.air;
    if (person.place === 1) {
      laurel(art, middle, faceAt, (faces[other] / 2) * 1.36, 0.29, 0.086);
    }
    face(art, person, middle, faceAt, faces[other], true);

    const numberSize = S.place[other];
    const numberAt = y + numberSize * 0.8;
    placeNumber(art, person.place, numberSize, x, numberAt, wide);
    const name = linesOf(person.name, BOLD, S.name[other], wide - 48);
    let down = numberAt + numberSize * 0.54;
    name.lines.forEach((line, at) =>
      art.textFrom(line, BOLD, name.size, INK, x, down + at * name.size * 1.1, wide, 1.2, {
        align: "center",
        spacing: -0.01,
      }),
    );
    down += name.lines.length * name.size * 1.1 + name.size * 0.1;
    art.textFrom(person.time, BLACK, times[index], INK, x, down, wide, 1.06, {
      align: "center",
      spacing: -0.035,
    });
    // The mark stands in the corner, clear of the number.
    const plate = S.name[1] * 1.04;
    const room = wide / 2 - 18 - widthOf(String(person.place), BLACK, numberSize, -0.02) / 2 - 16;
    mark(
      art,
      person,
      x + wide - 18,
      y + lip + 16 + S.name[1] * 0.53,
      plate * Math.min(1, room / Math.max(1, markWidth(person, plate))),
      metal.high,
      INK,
      { align: "right" },
    );
  }
  otherPlaces(art, others, {
    x: 60,
    y: floor + gap,
    w: W - 120,
    row: S.row,
    size: S.rowSize,
    inset: S.inset,
  });
  scanLine(art, S.scan, 60);
  return art;
}

// ---- 2 Leaderboard

const LEADERBOARD = {
  story: {
    top: 208,
    title: 110,
    twoLines: true,
    event: 54,
    from: 602,
    high: [222, 166, 166],
    face: [136, 104],
    place: [120, 96],
    name: [46, 40],
    time: [128, 92],
    rows: 5,
    row: 71,
    rowSize: 38,
    inset: 8,
    side: 60,
    when: 34,
    cube: 760,
    scan: [1624, 42, 30],
  },
  portrait: {
    top: 58,
    title: 86,
    twoLines: true,
    event: 46,
    from: 366,
    high: [166, 126, 126],
    face: [110, 86],
    place: [98, 80],
    name: [42, 36],
    time: [110, 79],
    rows: 5,
    row: 58,
    rowSize: 34,
    inset: 7,
    side: 60,
    when: 31,
    cube: 600,
    scan: [1160, 40, 29],
  },
  square: {
    top: 44,
    title: 72,
    twoLines: false,
    event: 42,
    from: 250,
    high: [158, 122, 122],
    face: [98, 80],
    place: [90, 74],
    name: [38, 34],
    time: [98, 71],
    rows: 3,
    row: 54,
    rowSize: 31,
    inset: 6,
    side: 54,
    when: 28,
    cube: 480,
    scan: [896, 38, 28],
  },
};

// A short name in two lines looks better large; a long one shrinks until it fits in two.
function bigTitle(text: string, wanted: number, room: number) {
  const spacing = -0.035;
  const longest = Math.max(...text.split(" ").map((word) => widthOf(word, HEAVY, wanted, spacing)));
  const half = Math.max(longest, widthOf(text, HEAVY, wanted, spacing) * 0.8);
  let size = wanted;
  let lines = split(text, HEAVY, size, Math.min(room, half), spacing);
  while (!lines && size > wanted * 0.55) {
    size *= 0.97;
    lines = split(text, HEAVY, size, room, spacing);
  }
  return lines ? { size, lines } : linesOf(text, HEAVY, wanted, room, { spacing, least: 0.55 });
}

function leaderboard(content: PictureContent, size: PictureSize): Drawing {
  const W = PICTURE_WIDTH;
  const H = PICTURE_HEIGHT[size];
  const S = LEADERBOARD[size];
  const x = S.side;
  const wide = W - 2 * x;
  const top = content.people.slice(0, 3);
  const others = content.people.slice(3, 3 + S.rows);

  // Fewer people: the rows of the top 3 grow and everything stands lower.
  const free =
    S.rows * S.row +
    2 * S.inset -
    (others.length > 0 ? others.length * S.row + 2 * S.inset : -10) +
    S.high.slice(top.length).reduce((sum, value) => sum + value, 0);
  const more = free > 0 ? 1 + Math.min(0.34, (free / top.length / S.high[0]) * 0.8) : 1;
  const text = 1 + (more - 1) * 0.45;
  const high = S.high.map((value) => Math.round(value * more));
  const [faces, places, timeSizes, names] = [S.face, S.place, S.time, S.name].map((pair) =>
    pair.map((value) => value * text),
  );
  const used = high.slice(0, top.length).reduce((sum, value) => sum + value, 0);
  const lower = free > 0 ? Math.round((free - used * (1 - 1 / more)) * 0.26) : 0;

  const art = new Drawing(W, H);
  nightSky(art, S.from + lower + high[0] * 0.5, 0.4, 620);
  cubePattern(art, W - 60, S.cube * 0.52, S.cube, [W - 20, S.cube * 0.22], S.cube * 0.6, 0.22);
  cubePattern(art, W - 40, H - S.cube * 0.02, S.cube * 0.8, [W - 40, H - 40], S.cube * 0.45, 0.13);

  const title = S.twoLines
    ? bigTitle(content.cubemeet, S.title, wide - 40)
    : linesOf(content.cubemeet, HEAVY, S.title, wide, { spacing: -0.035, least: 0.72 });
  const titleTop = S.top + lower;
  title.lines.forEach((line, index) =>
    art.textFrom(
      line,
      HEAVY,
      title.size,
      WHITE,
      x - title.size * 0.045,
      titleTop + index * title.size * 1.02,
      wide,
      1.12,
      { spacing: -0.035 },
    ),
  );
  const eventAt = titleTop + title.lines.length * title.size * 1.02 + S.event * 1.16;
  const formatWidth = widthOf(content.format, MEDIUM, S.event * 0.68);
  const end = eventLine(art, content, eventAt, S.event, {
    from: x,
    room: wide - S.event * 0.5 - formatWidth,
  });
  art.text(
    content.format,
    MEDIUM,
    S.event * 0.68,
    SOFT,
    end + S.event * 0.5,
    eventAt + S.event * 0.03,
    0,
    { digits: false },
  );
  const whenAt = eventAt + S.event * 0.62 + S.when * 0.75;
  whenAndWhere(art, content, whenAt, S.when, x + 2);

  let y = Math.max(S.from + lower, whenAt + S.when * 1.25);
  const gap = 10;
  const side = 34;
  const placeAt = x + side + places[0] * 0.31;
  const faceAt = placeAt + places[0] * 0.42 + 12 + faces[0] / 2;
  const nameAt = faceAt + faces[0] / 2 + 28;
  art.glow(
    W / 2,
    y + high[0] * 0.5,
    W * 0.62,
    high[0] * 1.5,
    even([LIGHT, 0, 0.3], [LIGHT, 0.5, 0.108], [LIGHT, 1, 0]),
  );
  const second = Math.min(
    timeSizes[1],
    ...top.slice(1).map((person) => fit(person.time, BLACK, timeSizes[1], wide * 0.272, -0.035)),
  );
  top.forEach((person, index) => {
    const other = index === 0 ? 0 : 1;
    const metal = metalOf(person.place);
    const h = high[index];
    const middle = y + h / 2;
    metalBox(art, { x, y, w: wide, h, r: 22 }, person.place, {
      shine: person.place === 1 ? 0.26 : 0.2,
      angle: 172,
    });
    placeNumber(art, person.place, places[other], placeAt - 80, middle, 160);
    const ring = circle(faceAt, middle, faces[other] + 10);
    art.shadow(ring, 8, 16, -4, metal.deep, 0.55);
    art.box(ring, WHITE, 0.8);
    face(art, person, faceAt, middle, faces[other]);

    const timeSize =
      other === 0 ? fit(person.time, BLACK, timeSizes[0], wide * 0.325, -0.035) : second;
    art.text(person.time, BLACK, timeSize, INK, x, middle, wide - side, {
      align: "right",
      spacing: -0.035,
      digits: true,
    });
    const room = x + wide - side - widthOf(person.time, BLACK, timeSize, -0.035) - 38 - nameAt;
    const name = linesOf(person.name, BOLD, names[other], room, { single: 0.8 });
    const plate = person.mark ? S.name[1] * 0.98 : 0;
    const block = name.lines.length * name.size * 1.1 + (plate > 0 ? plate + name.size * 0.22 : 0);
    const from = middle - block / 2 - name.size * 0.03;
    name.lines.forEach((line, at) =>
      art.textFrom(line, BOLD, name.size, INK, nameAt, from + at * name.size * 1.1, room, 1.2, {
        spacing: -0.01,
      }),
    );
    mark(art, person, nameAt, from + block - plate / 2, plate, metal.high, INK);
    y += h + gap;
  });
  otherPlaces(art, others, {
    x,
    y,
    w: wide,
    row: S.row,
    size: S.rowSize,
    inset: S.inset,
    columns: [placeAt, faceAt, nameAt],
  });
  scanLine(art, S.scan, x);
  return art;
}

// ---- 3 Champion

const CHAMPION = {
  story: {
    event: [250, 62],
    wreath: 286,
    middle: 622,
    time: 210,
    name: [952, 100],
    two: [1134, 190],
    place: 100,
    otherName: 40,
    otherTime: 86,
    title: [1382, 62],
    when: [1494, 35],
    scan: [1624, 42, 30],
  },
  portrait: {
    event: [92, 50],
    wreath: 204,
    middle: 356,
    time: 156,
    name: [592, 84],
    two: [736, 162],
    place: 86,
    otherName: 36,
    otherTime: 74,
    title: [944, 56],
    when: [1048, 32],
    scan: [1160, 40, 29],
  },
  square: {
    event: [70, 42],
    wreath: 158,
    middle: 274,
    time: 122,
    name: [450, 66],
    two: [560, 130],
    place: 72,
    otherName: 31,
    otherTime: 62,
    title: [724, 48],
    when: [812, 29],
    scan: [896, 38, 28],
  },
};

function champion(content: PictureContent, size: PictureSize): Drawing {
  const W = PICTURE_WIDTH;
  const S = CHAMPION[size];
  const R = S.wreath;
  const art = new Drawing(W, PICTURE_HEIGHT[size]);
  nightSky(art, S.middle, 0.56, R * 2.4);
  cubePattern(art, W / 2, S.middle + R * 0.08, R * 3.3, [W / 2, S.middle - R * 0.4], R * 2, 0.13);
  art.glow(
    W / 2,
    S.middle,
    R * 1.75,
    R * 1.6,
    even([LIGHT, 0, 0.42], [LIGHT, 0.5, 0.151], [LIGHT, 1, 0]),
  );

  const [first, ...rest] = content.people;
  const two = rest.slice(0, 2);
  eventLine(art, content, S.event[0], S.event[1], {
    room: W - 140,
    color: GOLD_TEXT,
    text: content.event + " champion",
  });
  laurel(art, W / 2, S.middle, R, 0.32, 0.09);
  const timeSize = fit(first.time, BLACK, S.time, R * 1.4, -0.04);
  art.text(first.time, BLACK, timeSize, WHITE, 0, S.middle, W, {
    align: "center",
    spacing: -0.04,
    digits: true,
  });
  mark(
    art,
    first,
    W / 2,
    S.middle + timeSize * 0.36 + S.time * 0.34,
    S.time * 0.23,
    INK,
    (box) => toned(box, 180, even([METALS[0].high, 0], ["#DDB05A", 1])),
    { align: "center" },
  );
  const name = linesOf(first.name, HEAVY, S.name[1], W - 120, { spacing: -0.03, single: 0.74 });
  name.lines.forEach((line, index) =>
    art.textFrom(
      line,
      HEAVY,
      name.size,
      WHITE,
      40,
      S.name[0] + index * name.size * 1.04 - (name.lines.length - 1) * name.size * 0.3,
      W - 80,
      1.14,
      { align: "center", spacing: -0.03 },
    ),
  );

  const gap = 10;
  const wide = (W - 120 - gap) / 2;
  const start = two.length === 2 ? 60 : (W - wide) / 2;
  const [, h] = S.two;
  const y = S.two[0] + (name.lines.length - 1) * name.size * 0.55;
  const room = wide - 26 - S.place * 0.8 - 26 - 26;
  const plate = S.otherName * 0.96;
  const second = Math.min(
    S.otherTime,
    ...two.map((person) =>
      fit(
        person.time,
        BLACK,
        S.otherTime,
        room - (person.mark ? markWidth(person, plate) + 16 : 0),
        -0.035,
      ),
    ),
  );
  two.forEach((person, index) => {
    const x = start + index * (wide + gap);
    const middle = y + h / 2;
    metalBox(art, { x, y, w: wide, h, r: 22 }, person.place, { shine: 0.2, angle: 172 });
    placeNumber(art, person.place, S.place, x + 26, middle, S.place * 0.8);
    const textAt = x + 26 + S.place * 0.8 + 26;
    const own = linesOf(person.name, BOLD, S.otherName, room, { single: 0.8 });
    const names = own.lines.length * own.size * 1.08;
    const from = middle - (names + second * 0.98) / 2 - own.size * 0.05;
    own.lines.forEach((line, at) =>
      art.textFrom(line, BOLD, own.size, INK, textAt, from + at * own.size * 1.08, room, 1.2, {
        spacing: -0.01,
      }),
    );
    const timeAt = from + names + own.size * 0.04;
    art.textFrom(person.time, BLACK, second, INK, textAt - second * 0.04, timeAt, room, 1.06, {
      spacing: -0.035,
    });
    mark(
      art,
      person,
      textAt + widthOf(person.time, BLACK, second, -0.035) + 14,
      timeAt + second * 0.6,
      plate,
      metalOf(person.place).high,
      INK,
    );
  });

  const title = linesOf(content.cubemeet, HEAVY, S.title[1], W - 140, {
    spacing: -0.03,
    single: 0.72,
  });
  title.lines.forEach((line, index) =>
    art.textFrom(
      line,
      HEAVY,
      title.size,
      WHITE,
      40,
      S.title[0] + index * title.size * 1.06,
      W - 80,
      1.16,
      {
        align: "center",
        spacing: -0.03,
      },
    ),
  );
  whenAndWhere(art, content, S.when[0] + (title.lines.length - 1) * title.size * 0.9, S.when[1]);
  scanLine(art, S.scan, 60);
  return art;
}

const DRAW = { podium, leaderboard, champion };

// Nobody is the one champion when the first place is shared.
export function designsFor(content: PictureContent): PictureDesign[] {
  const winners = content.people.filter((person) => person.place === 1).length;
  return winners === 1 ? ["podium", "leaderboard", "champion"] : ["podium", "leaderboard"];
}

export function drawPicture(
  design: PictureDesign,
  size: PictureSize,
  content: PictureContent,
): Drawing {
  return DRAW[design](content, size);
}
