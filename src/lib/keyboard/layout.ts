/**
 * キーボード配列（JIS / US）と運指。仮想キーボードのガイドと、Phase 5 のヒートマップで共用する。
 * 判定は KeyboardEvent.key（実際に入力された文字）で行うため、配列はガイドの見た目にだけ影響する。
 */
export type Finger = "L5" | "L4" | "L3" | "L2" | "thumb" | "R2" | "R3" | "R4" | "R5";

export const FINGER_NAMES: Record<Finger, string> = {
  L5: "左小指",
  L4: "左薬指",
  L3: "左中指",
  L2: "左人差し指",
  thumb: "親指",
  R2: "右人差し指",
  R3: "右中指",
  R4: "右薬指",
  R5: "右小指",
};

export type KeyDef = {
  id: string;
  /** キートップの表示 */
  label: string;
  shiftLabel?: string;
  /** Shift なしで入力される文字（Tab="\t"、Enter="\n"、Space=" "） */
  char?: string;
  shiftChar?: string;
  /** 幅（標準キー = 1） */
  width: number;
  finger: Finger;
  /** ホームポジションの突起（F・J） */
  bump?: boolean;
};

export type LayoutId = "jis" | "us";

export type KeyboardLayout = {
  id: LayoutId;
  name: string;
  rows: KeyDef[][];
};

const FINGER_BY_BASE: Record<string, Finger> = {};
const assign = (finger: Finger, chars: string) => {
  for (const c of chars.split(" ")) FINGER_BY_BASE[c] = finger;
};
assign("L5", "` 1 q a z Tab CapsLock ShiftLeft Zenkaku");
assign("L4", "2 w s x");
assign("L3", "3 e d c");
assign("L2", "4 5 r t f g v b");
assign("R2", "6 7 y u h j n m");
assign("R3", "8 i k ,");
assign("R4", "9 o l .");
assign("R5", "0 - = ^ ¥ p [ ] @ ; ' : / \\ Ro Enter Backspace ShiftRight");
assign("thumb", "Space");

/** "a" のような 1 文字キー、または "1!" のような「通常+Shift」の 2 文字指定からキーを作る */
function charKey(spec: string, id?: string): KeyDef {
  const [base, shifted] = [...spec];
  const isLetter = /^[a-z]$/.test(base);
  const shiftChar = isLetter ? base.toUpperCase() : shifted;
  const keyId = id ?? base;
  return {
    id: keyId,
    label: isLetter ? base.toUpperCase() : base,
    shiftLabel: isLetter ? undefined : shifted,
    char: base,
    shiftChar,
    width: 1,
    finger: FINGER_BY_BASE[keyId] ?? FINGER_BY_BASE[base] ?? "R5",
    bump: base === "f" || base === "j",
  };
}

function special(id: string, label: string, width: number, char?: string): KeyDef {
  return { id, label, width, char, finger: FINGER_BY_BASE[id] ?? "R5" };
}

const keys = (specs: string) => specs.split(" ").map((s) => charKey(s));
const letters = (s: string) => [...s].map((c) => charKey(c));

const US: KeyboardLayout = {
  id: "us",
  name: "US 配列",
  rows: [
    [...keys("`~ 1! 2@ 3# 4$ 5% 6^ 7& 8* 9( 0) -_ =+"), special("Backspace", "Back", 2)],
    [special("Tab", "Tab", 1.5, "\t"), ...letters("qwertyuiop"), ...keys("[{ ]}"), { ...charKey("\\|"), width: 1.5 }],
    [special("CapsLock", "Caps", 1.75), ...letters("asdfghjkl"), ...keys(";: '\""), special("Enter", "Enter", 2.25, "\n")],
    [special("ShiftLeft", "Shift", 2.25), ...letters("zxcvbnm"), ...keys(",< .> /?"), special("ShiftRight", "Shift", 2.75)],
    [special("Space", "", 6.25, " ")],
  ],
};

const JIS: KeyboardLayout = {
  id: "jis",
  name: "JIS 配列",
  rows: [
    [
      special("Zenkaku", "半/全", 1),
      ...keys(`1! 2" 3# 4$ 5% 6& 7' 8( 9)`),
      { ...charKey("0"), shiftLabel: undefined, shiftChar: undefined },
      ...keys("-= ^~"),
      { ...charKey("\\|", "¥"), label: "¥" },
      special("Backspace", "Back", 1),
    ],
    [special("Tab", "Tab", 1.5, "\t"), ...letters("qwertyuiop"), ...keys("@` [{"), special("Enter", "Enter", 1.5, "\n")],
    [special("CapsLock", "Caps", 1.75), ...letters("asdfghjkl"), ...keys(";+ :* ]}"), { ...special("EnterSpacer", "", 1.25), finger: "R5" }],
    [special("ShiftLeft", "Shift", 2.25), ...letters("zxcvbnm"), ...keys(",< .> /?"), { ...charKey("\\_", "Ro"), label: "\\" }, special("ShiftRight", "Shift", 1.75)],
    [special("Space", "", 6.25, " ")],
  ],
};

export const LAYOUTS: Record<LayoutId, KeyboardLayout> = { jis: JIS, us: US };

export type KeyLocation = {
  key: KeyDef;
  shift: boolean;
  /** Shift が必要なときに押す側（打鍵する指と反対の手） */
  shiftKeyId?: "ShiftLeft" | "ShiftRight";
};

const locationCache = new Map<string, KeyLocation | null>();

/** 文字を入力するためのキーと Shift の要否を返す（配列にない文字は null） */
export function locateChar(layoutId: LayoutId, char: string): KeyLocation | null {
  const cacheKey = `${layoutId}|${char}`;
  if (locationCache.has(cacheKey)) return locationCache.get(cacheKey)!;

  let found: KeyLocation | null = null;
  outer: for (const row of LAYOUTS[layoutId].rows) {
    for (const key of row) {
      if (key.char === char) {
        found = { key, shift: false };
        break outer;
      }
      if (key.shiftChar === char) {
        const leftHand = key.finger.startsWith("L");
        found = { key, shift: true, shiftKeyId: leftHand ? "ShiftRight" : "ShiftLeft" };
        break outer;
      }
    }
  }
  locationCache.set(cacheKey, found);
  return found;
}

/** 表示用: 改行・Tab・空白をキー名で表す */
export function describeKey(char: string): string {
  if (char === "\n") return "Enter";
  if (char === "\t") return "Tab";
  if (char === " ") return "スペース";
  return char;
}
