export const LANDING_ACCESSIBILITY_COLORS = {
  background: "#fdfcf9",
  text: "#3d3630",
  interactiveBackground: "#1a7474",
  interactiveText: "#ffffff",
  focusRing: "#005f5f",
} as const;

export const LANDING_FOCUS_RING_WIDTH_PX = 3;

const CHANNEL_MAX = 255;
const LINEAR_THRESHOLD = 0.04045;
const LINEAR_DIVISOR = 12.92;
const GAMMA_OFFSET = 0.055;
const GAMMA_SCALE = 1.055;
const GAMMA_EXPONENT = 2.4;
const RED_WEIGHT = 0.2126;
const GREEN_WEIGHT = 0.7152;
const BLUE_WEIGHT = 0.0722;
const CONTRAST_OFFSET = 0.05;
const HEX_RADIX = 16;
const RED_START = 1;
const GREEN_START = 3;
const BLUE_START = 5;
const CHANNEL_LENGTH = 2;

function channel(value: number): number {
  const normalized = value / CHANNEL_MAX;
  return normalized <= LINEAR_THRESHOLD
    ? normalized / LINEAR_DIVISOR
    : ((normalized + GAMMA_OFFSET) / GAMMA_SCALE) ** GAMMA_EXPONENT;
}

function luminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/iu.test(hex)) {
    throw new Error(`Expected a six-digit hex colour, received ${hex}`);
  }
  const red = hex.slice(RED_START, RED_START + CHANNEL_LENGTH);
  const green = hex.slice(GREEN_START, GREEN_START + CHANNEL_LENGTH);
  const blue = hex.slice(BLUE_START, BLUE_START + CHANNEL_LENGTH);
  return (
    RED_WEIGHT * channel(Number.parseInt(red, HEX_RADIX)) +
    GREEN_WEIGHT * channel(Number.parseInt(green, HEX_RADIX)) +
    BLUE_WEIGHT * channel(Number.parseInt(blue, HEX_RADIX))
  );
}

// WCAG contrast ratio used by the coming-soon page style decision and its unit contract.
export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + CONTRAST_OFFSET) / (darker + CONTRAST_OFFSET);
}
