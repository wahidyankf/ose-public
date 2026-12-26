export const HUES = ["terracotta", "honey", "sage", "teal", "sky", "plum"] as const;
export type HueName = (typeof HUES)[number];
