// Heart rate zones, as percent of the maximum. The profile in use decides where they start.
let cuts: number[] = [60, 70, 80, 90];
export const setCuts = (v: number[]) => { cuts = v; };
/** 0 to 4 for zones 1 to 5. */
export const zoneOf = (bpm: number, max: number) => cuts.reduce((z, c) => z + (max > 0 && (bpm / max) * 100 + 1e-9 >= c ? 1 : 0), 0);
