import type { Drawing } from "./drawing";

const TONES = ["#9C6E25", "#DCAF58", "#FBE6B2"];
// Where the light comes from.
const LIGHT = [-0.42, -0.91];
const LEAVES = 12;
const FROM = 0.36;
const TO = 2.44;

function mix(one: string, other: string, share: number): string {
  const part = (color: string, at: number) => parseInt(color.slice(at, at + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((at) => Math.round(part(one, at) + (part(other, at) - part(one, at)) * share))
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("")
  );
}

function tone(x: number, y: number): string {
  const lit = 0.5 + 0.5 * (x * LIGHT[0] + y * LIGHT[1]);
  return lit < 0.55
    ? mix(TONES[0], TONES[1], lit / 0.55)
    : mix(TONES[1], TONES[2], (lit - 0.55) / 0.45);
}

// Two branches of slender leaves around a point. Each leaf is folded, so one half catches the light.
export function laurel(
  art: Drawing,
  cx: number,
  cy: number,
  radius: number,
  length: number,
  width: number,
) {
  const halves: { d: string; color: string }[] = [];
  const stems: string[] = [];
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  function leaf(
    x: number,
    y: number,
    degrees: number,
    l: number,
    w: number,
    curl: number,
    side: number,
  ) {
    const turn = (degrees * Math.PI) / 180;
    const [ax, ay, bx, by] = [Math.cos(turn), Math.sin(turn), -Math.sin(turn), Math.cos(turn)];
    const q = (u: number, v: number) =>
      p(cx + side * (x + u * ax + v * bx), cy + y + u * ay + v * by);
    const tip = curl * l;
    const bend = curl * l * 0.3;
    const back = `C${q(bend + tip * 0.25, -l * 0.7)} ${q(bend * 0.4, -l * 0.35)} ${q(0, 0)}` + "Z";
    halves.push(
      {
        d:
          `M${q(0, 0)}C${q(bend + w * 0.92, -l * 0.16)} ` +
          `${q(bend + w * 0.92 + tip * 0.25, -l * 0.64)} ${q(tip, -l)}${back}`,
        color: tone(side * ax, ay),
      },
      {
        d:
          `M${q(0, 0)}C${q(bend - w * 0.72, -l * 0.18)} ` +
          `${q(bend - w * 0.62 + tip * 0.15, -l * 0.68)} ${q(tip, -l)}${back}`,
        color: tone(-side * ax, -ay),
      },
    );
  }

  const degrees = (angle: number) => 90 - (angle * 180) / Math.PI;
  for (const side of [1, -1]) {
    const start = FROM - 0.22;
    const end = TO + 0.04;
    const at = (angle: number) =>
      p(cx + side * radius * Math.sin(angle), cy + radius * Math.cos(angle));
    stems.push(`M${at(start)}A${p(radius, radius)} 0 0 ${side === 1 ? 0 : 1} ${at(end)}`);
    for (let index = 0; index < LEAVES; index++) {
      const share = index / (LEAVES - 1);
      const angle = FROM + (TO - FROM) * share;
      const size =
        radius *
        (0.8 + 0.26 * Math.sin(Math.PI * Math.min(1, 0.12 + share * 0.95))) *
        (1 - (0.24 * Math.max(0, share - 0.55)) / 0.45);
      const x = radius * Math.sin(angle);
      const y = radius * Math.cos(angle);
      const along = degrees(angle);
      leaf(x, y, along - 31, size * length * 0.84, size * width * 0.92, -0.1, side);
      leaf(x, y, along + 35, size * length, size * width, 0.1, side);
    }
    leaf(
      radius * Math.sin(end),
      radius * Math.cos(end),
      degrees(end) + 3,
      radius * length * 0.76,
      radius * width * 0.8,
      -0.05,
      side,
    );
  }

  // The shadow under it: the whole shape a few times, each a little beside the other.
  const whole = halves.map((half) => half.d).join("");
  const soft = radius * 0.034;
  for (let index = 0; index < 8; index++) {
    const angle = (index * Math.PI) / 4;
    const far = index % 2 === 0 ? soft : soft * 0.5;
    art.path(whole, {
      fill: "#02061E",
      opacity: 0.062,
      move: [Math.cos(angle) * far, radius * 0.05 + Math.sin(angle) * far],
    });
  }
  for (const d of stems) {
    art.path(d, { stroke: TONES[1], strokeWidth: radius * 0.024, round: true });
  }
  for (const { d, color } of halves) art.path(d, { fill: color });
}
