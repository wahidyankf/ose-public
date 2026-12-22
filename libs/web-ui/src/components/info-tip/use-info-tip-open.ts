"use client";
import { useState } from "react";

/**
 * Holds whether the tip's panel is open.
 * @returns {readonly [boolean, (open: boolean) => void]} The open flag and its setter.
 */
export function useInfoTipOpen(): readonly [boolean, (open: boolean) => void] {
  return useState(false);
}
