import { copy, type Lang } from './copy';
import { plan, type Source } from './planner';
import levels from '../data/levels.json';

export const SIZES = [10, 20, 50, 500];
export const LENGTHS = [10, 20, 30, 45, 60, 90, 120, 180, 300, 420, 600, 900, 1200, 1800, 2700, 3600];
export const START = LENGTHS.indexOf(90);
/** The recording on the page. */
export const RECORDING: Source = { height: 1080, fps: 30, aspect: 16 / 9 };

export function describe(lang: Lang, size: number, seconds: number) {
  const t = copy[lang].fits;
  const result = plan(size, seconds, RECORDING);
  // The clip comes from the file whose bitrate is the closest to this one.
  const distance = (kbps: number) => Math.abs(Math.log(kbps / result.videoKbps));
  const level = levels.reduce((best, item) => (distance(item.kbps) < distance(best.kbps) ? item : best));
  const words = result.height >= 1080 ? 0 : result.height >= 720 ? 1 : result.height >= 432 ? 2 : 3;
  const minutes = seconds / 60;
  const length = seconds < 60 ? `${seconds} ${t.seconds}` : `${minutes.toLocaleString(copy[lang].html)} ${t.minutes}`;
  return {
    level: level.id,
    length,
    words: result.fits ? t.words[words] : t.no,
    detail: result.fits ? `${t.result(result.height, result.fps)}, ${result.audioKbps ? t.sound : t.mute}.` : '',
  };
}
