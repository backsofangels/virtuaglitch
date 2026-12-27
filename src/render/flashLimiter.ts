// Limits flashes (a pair of opposite luminance changes, WCAG 2.3.1) to 3 per second.
// Lowers the risk for photosensitive viewers; it is not a certified analysis.
const DELTA = 0.1; // relative luminance change that counts
const MIN_CELLS = 4; // cells changing at once before it is a visible flash
const MAX_TRANSITIONS = 6; // 3 flashes = 6 opposite changes

export class FlashLimiter {
  private ref: number[] = [];
  private dir: number[] = [];
  private times: number[] = [];

  /** grid: relative luminance per screen cell. Returns false if the frame must not be shown. */
  allow(seconds: number, grid: ArrayLike<number>): boolean {
    const ref = Array.from(grid, (v, i) => this.ref[i] ?? v);
    const dir = Array.from(grid, (_, i) => this.dir[i] ?? 0);
    let changed = 0;
    for (let i = 0; i < grid.length; i++) {
      const diff = grid[i] - ref[i];
      if (Math.abs(diff) >= DELTA && Math.sign(diff) !== dir[i]) {
        changed++;
        dir[i] = Math.sign(diff);
        ref[i] = grid[i];
      } else if (diff * dir[i] > 0) {
        ref[i] = grid[i]; // still going the same way: follow the extreme
      }
    }
    if (changed >= MIN_CELLS) {
      this.times = this.times.filter((t) => seconds - t < 1);
      if (this.times.length >= MAX_TRANSITIONS) return false;
      this.times.push(seconds);
    }
    this.ref = ref;
    this.dir = dir;
    return true;
  }
}
