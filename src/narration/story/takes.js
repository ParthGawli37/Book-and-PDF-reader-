// Decides how much to say in one breath.
//
// Longer stretches sound more natural, because the tone carries from sentence
// to sentence. But they take longer to make, so the first one is short and
// they grow as more finished speech is waiting to be played.

const LONGEST = 240;
const SECONDS_PER_LETTER = 0.065;

export const effortFor = (take, effort) =>
  take.reduce((sum, unit) => sum + unit.speech.length, 0) * SECONDS_PER_LETTER * effort;

// `units` are the sentences coming up. `has` says whether one is ready.
// `ready` is how many seconds of speech are waiting, and `effort` how many
// seconds of work one second of speech needs on this device.
export function nextTake(units, has, ready, effort) {
  const first = units.findIndex((unit) => !has(unit));
  if (first < 0) return [];
  const affordable = ready / (effort * SECONDS_PER_LETTER);
  const limit = Math.min(LONGEST, Math.max(affordable, 40));
  const take = [units[first]];
  let letters = units[first].speech.length;
  for (const unit of units.slice(first + 1)) {
    const last = take.at(-1);
    const together = unit.blockIndex === last.blockIndex && unit.index === last.index + 1;
    if (!together || has(unit) || letters + unit.speech.length > limit) break;
    take.push(unit);
    letters += unit.speech.length;
  }
  return take;
}
