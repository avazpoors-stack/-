/**
 * sets-sheet.mjs — the four locations the season still had to build.
 *
 * Four quadrants, each drawn by the same function an episode will call, so a
 * missing chair or an unreadable sign is caught here and not in an 8-minute
 * render:
 *
 *   node studio/cli.mjs still projects/series/kit/scenes/sets-sheet.mjs --time 1.2 --out renders/sets-sheet.png
 */

import { g, rect, text } from '#studio/svg.mjs';
import { hotelLobby, street, computerRoom, clinic } from '#studio/sets.mjs';
import { cast, sheetPose } from '../cast.mjs';

const QUAD = [
  { key: 'lobby', label: 'ق۲ — لابی هتل', draw: hotelLobby, who: ['rezaei'], actorX: 1300 },
  { key: 'street', label: 'ق۲ و ق۴ — خیابان، بانک، ایستگاه', draw: street, who: ['sara', 'alex'], actorX: 660, actorY: 992 },
  { key: 'computer', label: 'ق۵ — اتاق کامپیوتر', draw: computerRoom, who: ['alex'], actorX: 1500, actorY: 900 },
  { key: 'clinic', label: 'ق۶ — درمانگاه', draw: clinic, who: ['sara'], actorX: 700 },
];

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
      draw: (t) => {
        const quads = QUAD.map((q, i) => {
          const ox = (i % 2) * 960;
          const oy = Math.floor(i / 2) * 540;
          const actors = q.who
            .map((who, j) =>
              cast(who, { x: q.actorX + j * 150, y: q.actorY ?? 880, pose: sheetPose(t, i + j), t, scale: 0.9 }),
            )
            .join('');
          return g(
            {},
            g({ transform: `translate(${ox} ${oy}) scale(0.5)` }, q.draw({ t, actors: g({}, actors) })),
            rect({ x: ox + 16, y: oy + 16, width: 520, height: 54, rx: 10, fill: '#0E1116', opacity: 0.72 }),
            text({ x: ox + 36, y: oy + 54, size: 28, weight: 700, fill: '#FBF7EF', anchor: 'start', children: q.label }),
            rect({ x: ox, y: oy, width: 960, height: 540, fill: 'none', stroke: '#0E1116', strokeWidth: 3, opacity: 0.25 }),
          );
        });
        return g({}, rect({ x: 0, y: 0, width: 1920, height: 1080, fill: '#FBF7EF' }), quads);
      },
    },
  ],
};
