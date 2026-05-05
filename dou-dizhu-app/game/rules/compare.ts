import type { Combination } from "./combinations";


export function beats(a: Combination, b: Combination): boolean {

  // Rocket beats everything
  if (a.type === "rocket") return true;
  if (b.type === "rocket") return false;

  // Bomb beats everything except rocket
  if (a.type === "bomb" && b.type !== "bomb") return true;
  if (b.type === "bomb" && a.type !== "bomb") return false;

  // Must be same type to compare normally
  if (a.type !== b.type) return false;

  // Compare rank
  return a.mainRank > b.mainRank;
}