// Where everything stands on the getting-in screens, worked out from the size of the screen. The badge
// has to fit between the bar and the keyboard, so a short screen gets a smaller badge.

export type LayoutInput = {
  width: number;
  height: number;
  // The safe areas.
  top: number;
  bottom: number;
  // How much of the screen the keyboard covers.
  keyboard: number;
  // Chosen once per phone, so the badge does not change its size while the keyboard moves.
  compact: boolean;
  // The text size of the phone, at most MAX_FONT.
  font: number;
  // The accounts on this phone.
  accounts: number;
};

export const MAX_FONT = 1.3;
export const BAR = 46;
// How far the edge of the badge and the buttons stay from the edge of the screen.
export const EDGE = 24;

// The room for the badge above an open keyboard is too small for the full one.
export function isCompact(height: number, top: number, keyboard: number): boolean {
  return height - keyboard - barTop(top) - BAR < 370;
}

function barTop(top: number): number {
  return Math.max(top + 4, 16);
}

export function layOut(input: LayoutInput) {
  const { width, height, keyboard, compact, font } = input;
  const line = (size: number) => Math.round(size * font);
  const top = barTop(input.top);
  const bottom = Math.max(input.bottom, 12);
  const tall = height >= 740;
  const inner = Math.min(width - EDGE * 2, 400);
  const under = top + BAR;

  // Inside the badge, from its top edge.
  const blue = compact ? 66 : 104;
  const row = line(18) + line(22) + (compact ? 6 : 16);
  const field = line(18) + line(22) + (compact ? 10 : 18);
  const hintGap = compact ? 7 : 10;
  const questionY = blue + (compact ? 16 : 26);
  const fieldY = questionY + line(28) + (compact ? 9 : 14);
  const hintY = fieldY + field + hintGap;
  const loginY = blue + (compact ? 12 : 16);
  const helpY = loginY + 2 * row + (compact ? 4 : 7);
  const switchY = blue + (compact ? 14 : 24);
  const emailY = switchY + BAR + (compact ? 10 : 20);
  const emailHintY = emailY + field + hintGap;
  const privateY = compact ? 48 : 66;
  const rulesY = privateY + 2 * row + (compact ? 7 : 13);
  const agreeY = rulesY + line(18) + (compact ? 4 : 13);
  const agree = Math.max(compact ? 44 : 50, line(20) * 2 + 4);
  const card = Math.max(
    compact ? 222 : 292,
    hintY + line(18) + 14,
    helpY + 44 + 4,
    emailHintY + line(18) + 10,
    agreeY + agree + 8,
  );
  const accountRow = Math.max(68, line(22) + line(20) + 26);
  const accountsY = blue + 28 + line(30) + 18;
  const accountsCard = accountsY + accountRow * (input.accounts + 1) + 20;

  // The badge and the button under it, between the bar and the keyboard.
  const button = compact ? 48 : 56;
  const floor = keyboard > 0 ? (compact ? 12 : 14) : bottom + 14;
  const place = (size: number) => {
    const spare = height - keyboard - floor - button - under - size;
    const gap = Math.max(4, Math.min(spare / 2, 28));
    const cardY = under + gap + Math.max(0, (spare - 2 * gap) / 2);
    return { cardY, buttonY: cardY + size + gap };
  };
  const badge = place(card);
  const accountsCardY = under + 19;
  const accounts = {
    cardY: accountsCardY,
    buttonY: Math.max(
      accountsCardY + accountsCard + 14,
      Math.min(height - bottom - 82 - 56 - 12, accountsCardY + accountsCard + 200),
    ),
  };

  // The first screen.
  const glass = tall ? 48 : 44;
  const pairY = height - bottom - (tall ? 14 : 6) - glass;
  const createY = pairY - 12 - 56;
  const nameY = top + 11;
  const tagline = line(tall ? 38 : 34);
  const logoWidth = tall ? Math.min(width * 0.385, 164) : 118;
  const logo = logoWidth * (189.25 / 170.5);
  const logoGap = tall ? 46 : 32;
  const free = nameY + line(24);
  const logoTop = free + Math.max(4, 0.46 * (createY - free - logo - logoGap - 2 * tagline));

  // The code: from the keypad up. Without a keypad the group stands in the middle.
  const sentence = line(23) * 2;
  const boxes = tall ? 56 : 50;
  const codeBlock = line(30) + (tall ? 6 : 2) + sentence + (tall ? 22 : 12) + boxes + 54;
  const room = height - keyboard - (keyboard > 0 ? 0 : bottom);
  const codeBottom = keyboard > 0 ? room : Math.min(room, under + 270 + codeBlock);
  const codeLift = keyboard > 0 ? 0 : (room - codeBottom) / 2;
  const codeY = codeLift + codeBottom - (tall ? 12 : 3) - codeBlock;
  const cubeTop = under + codeLift - (tall ? 22 : 42);
  const cubeRoom = codeY - (tall ? 26 : 8) - cubeTop;
  const cube = Math.max(110, Math.min((cubeRoom / 205) * 280, tall ? 216 : 176));

  // "Nice to meet you": the logo and two lines, a little above the middle.
  const helloLogo = ((tall ? 126 : 102) * 92) / 83;
  const helloGap = tall ? 34 : 26;
  const helloTop = 0.45 * (height - helloLogo - helloGap - line(32) - line(tall ? 38 : 34));

  return {
    width,
    height,
    top,
    tall,
    compact,
    inner,
    left: (width - inner) / 2,
    font,
    blue,
    logoY: compact ? 42 : 62,
    logoSize: compact ? 38 : 58,
    row,
    field,
    questionY,
    nameY: blue + (compact ? 12 : 22),
    nameHeight: line(compact ? 30 : 36),
    fieldY,
    hintY,
    loginY,
    helpY,
    switchY,
    emailY,
    emailHintY,
    lineY: compact ? 23 : 34,
    privateY,
    rulesY,
    agreeY,
    agree,
    card,
    accountRow,
    accountsTitleY: blue + 28,
    accountsY,
    accountsCard,
    button,
    badge,
    accounts,
    // What has to fit: more than the screen on a very small phone, and then the page scrolls.
    needed: under + 4 + card + 4 + button + floor,
    neededAccounts: accounts.buttonY + 56 + bottom + 8,
    first: {
      nameY,
      logo,
      logoY: logoTop + logo / 2,
      taglineY: logoTop + logo + logoGap,
      createY,
      pairY,
      glass,
    },
    hello: {
      logo: helloLogo,
      logoY: helloTop + helloLogo / 2,
      leadY: helloTop + helloLogo + helloGap,
    },
    code: { y: codeY, boxes, sentence, cube, cubeY: cubeTop + cubeRoom / 2 },
  };
}

export type Layout = ReturnType<typeof layOut>;
