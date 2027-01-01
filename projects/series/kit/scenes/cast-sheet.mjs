/**
 * cast-sheet.mjs — the seven bodies of «خانهٔ سارا», standing in a row.
 *
 * This is not an episode. It exists so a design can be approved, or a
 * continuity error noticed, without rendering eight minutes of film:
 *
 *   node studio/cli.mjs still projects/series/kit/scenes/cast-sheet.mjs --time 1.2 --out renders/cast-sheet.png
 *
 * Everyone is drawn from the same `cast()` the episodes use, at the same
 * heights and colours, so what you approve here is what the scenes will draw.
 */

import { g, rect, text, ellipse } from '#studio/svg.mjs';
import { cast, CHAR, sheetPose } from '../cast.mjs';
import { clamp, breathe } from '#studio/time.mjs';

const ORDER = ['sara', 'alex', 'mother', 'teacher', 'reza', 'rezaei', 'grandmother'];
const ROLE = {
  sara: 'محورِ دید', alex: 'موتورِ خطا', mother: 'خانه و زبانِ درست', teacher: 'صاحبِ قاعده',
  reza: 'بهترین دوست', rezaei: 'دو پیشخوان، یک آدم', grandmother: 'حافظهٔ خانواده',
};

function backdrop(t) {
  const glow = 0.5 + Math.sin(t * 0.5) * 0.05;
  return g(
    {},
    rect({ x: 0, y: 0, width: 1920, height: 1080, fill: '#FBF7EF' }),
    ellipse({ cx: 960, cy: 700, rx: 900, ry: 320, fill: '#F2E6D2', opacity: glow }),
    rect({ x: 0, y: 900, width: 1920, height: 4, fill: '#0E1116', opacity: 0.12 }),
  );
}

export default {
  width: 1920,
  height: 1080,
  fps: 24,
  duration: 4,
  shots: [
    {
      id: 'sheet',
      from: 0,
      to: 4,
      draw: (t) =>
        g(
          {},
          backdrop(t),
          text({ x: 960, y: 96, size: 44, weight: 700, fill: '#0E1116', anchor: 'middle', children: 'خانهٔ سارا — هفت بدن، هفت صدا' }),
          ORDER.map((who, i) => {
            const x = 210 + i * 250;
            const bob = Math.sin(t * 1.1 + i) * 2;
            return g(
              {},
              cast(who, { x, y: 880 + bob, pose: sheetPose(t, i * 0.7), t, look: [0, 0] }),
              text({ x, y: 960, size: 34, weight: 700, fill: '#0E1116', children: CHAR[who].name }),
              text({ x, y: 1000, size: 24, fill: '#4A4A4A', children: ROLE[who], opacity: clamp(0.6 + bob * 0.02) }),
            );
          }),
        ),
    },
  ],
};
