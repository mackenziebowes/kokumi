export interface FontViolation {
  file: string;
  line: number;
  match: string;
  px: number;
}

export function toPx(value: number, unit: string): number {
  switch (unit.toLowerCase()) {
    case "rem":
      return value * 16;
    case "pt":
      return value * (4 / 3);
    case "px":
    case "":
      return value;
    default:
      throw new Error(`Unsupported font unit: ${unit}`);
  }
}

const CHECKS: { re: RegExp; valIdx: number; unitIdx?: number }[] = [
  { re: /\btext-\[(?:clamp\(\s*)?([0-9.]+)(px|rem|pt)\b/gi, valIdx: 1, unitIdx: 2 },
  { re: /\bfont-size:\s*([0-9.]+)(px|rem|pt)\b/gi, valIdx: 1, unitIdx: 2 },
  { re: /\bfont-?size\s*=\s*["{]\s*([0-9.]+)(px|rem|pt)?\s*["}]/gi, valIdx: 1, unitIdx: 2 },
  { re: /\bfontSize\s*:\s*(?:["']\s*)?([0-9.]+)(px|rem|pt)?(?:\s*["'])?/g, valIdx: 1, unitIdx: 2 },
  { re: /\.font\s*=\s*["'`][^"'`]*?\b([0-9.]+)(px|rem|pt)\b/gi, valIdx: 1, unitIdx: 2 },
];

export function findSubFloorFonts(
  source: string,
  file: string,
  minPx = 12,
): FontViolation[] {
  const out: FontViolation[] = [];
  const lines = source.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes("allow-micro-text:")) continue;

    for (const { re, valIdx, unitIdx } of CHECKS) {
      re.lastIndex = 0;
      for (const m of line.matchAll(re)) {
        const val = Number.parseFloat(m[valIdx]);
        if (!Number.isFinite(val)) continue;
        const unit = (unitIdx ? m[unitIdx] : undefined) || "px";
        const px = toPx(val, unit);
        if (px > 0 && px < minPx) {
          out.push({ file, line: i + 1, match: m[0], px });
        }
      }
    }
  }

  return out;
}
