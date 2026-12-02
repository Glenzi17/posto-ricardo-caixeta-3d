import { OIL_CHANGE } from './dimensions.js';

const POST = 0.12;
const FASCIA_DEPTH = 0.12;
const STRIPE = { from: 0.66, to: 0.78 };

function frame(kit, M, decals) {
  const { left, right, front, back, clearance, fasciaHeight } = OIL_CHANGE;
  const width = right - left;
  const depth = front - back;
  const cx = (left + right) / 2;
  const cz = (front + back) / 2;
  const fasciaY = clearance + fasciaHeight / 2;
  const fasciaTop = clearance + fasciaHeight;
  const stripeHeight = (STRIPE.to - STRIPE.from) * fasciaHeight;
  const stripeY = fasciaTop - ((STRIPE.from + STRIPE.to) / 2) * fasciaHeight;

  [
    [right - POST / 2, front - POST / 2, M.postYellow],
    [right - POST / 2, back + POST / 2, M.postYellow],
    [left + POST / 2, front - POST / 2, M.postBrown],
    [left + POST / 2, back + POST / 2, M.postBrown],
  ].forEach(([x, z, material]) => kit.box(POST, clearance, POST, material, [x, clearance / 2, z], { round: 0.02 }));

  kit.box(width + FASCIA_DEPTH, fasciaHeight, FASCIA_DEPTH, M.brandPanel, [cx, fasciaY, front], { round: 0.025 });
  kit.box(FASCIA_DEPTH, fasciaHeight, depth, M.brandPanel, [left, fasciaY, cz], { round: 0.025 });
  kit.box(0.01, stripeHeight, depth, M.stripeWhite, [left - FASCIA_DEPTH / 2 - 0.006, stripeY, cz]);
  kit.decal(width + FASCIA_DEPTH, fasciaHeight, decals.oilChange((width + FASCIA_DEPTH) / fasciaHeight), [cx, fasciaY, front + FASCIA_DEPTH / 2 + 0.006], 0);

  kit.box(width + 0.1, 0.05, depth + 0.1, M.roof, [cx, fasciaTop - 0.22, cz], { rotation: [-0.035, 0, 0] });
  Array.from({ length: 5 }, (_, i) => left + 0.3 + (i * (width - 0.6)) / 4).forEach((x) =>
    kit.box(0.07, 0.12, depth, M.postBrown, [x, fasciaTop - 0.34, cz]),
  );

  const top = clearance - 0.05;
  const bottom = clearance - 0.55;
  const trussX = right - POST / 2;
  kit.strut([trussX, top, back], [trussX, top, front], 0.06, M.trussRed, { tube: true });
  kit.strut([trussX, bottom, back], [trussX, bottom, front], 0.06, M.trussRed, { tube: true });
  const panels = 8;
  Array.from({ length: panels }, (_, i) => i).forEach((i) => {
    const [a, b] = i % 2 ? [top, bottom] : [bottom, top];
    kit.strut([trussX, a, back + (i * depth) / panels], [trussX, b, back + ((i + 1) * depth) / panels], 0.04, M.trussRed, { tube: true });
  });
}

function bay(kit, M) {
  const { left, right, front, back } = OIL_CHANGE;
  const cx = (left + right) / 2;
  const depth = front - back;
  const liftZ = back + depth * 0.45;
  [-1.4, 1.4].forEach((dx) => {
    kit.box(0.35, 3, 0.35, M.liftBlue, [cx + dx, 1.5, liftZ], { round: 0.04 });
    kit.box(0.6, 0.05, 0.6, M.liftBlue, [cx + dx, 0.025, liftZ]);
    [-1, 1].forEach((dz) => kit.box(0.12, 0.1, 1.3, M.liftBlue, [cx + dx * 0.75, 0.9, liftZ + dz * 0.7]));
  });
  kit.box(3.15, 0.18, 0.3, M.liftBlue, [cx, 3.05, liftZ], { round: 0.04 });
  kit.box(0.2, 1.2, depth, M.lowWall, [left + 0.2, 0.6, (front + back) / 2], { round: 0.03 });
  kit.box(2, 1.2, 0.2, M.lowWall, [left + 1.2, 0.6, front - 0.25], { round: 0.03 });
  Array.from({ length: 4 }, (_, i) => left - 0.45 - i * 0.2).forEach((x) => {
    kit.cylinder(0.045, 0.05, 7, M.silver, [x, 3.5, front + 0.4]);
    kit.cylinder(0.07, 0.07, 0.12, M.silver, [x, 7.05, front + 0.4]);
  });
}

export function buildOilChange(kit, M, decals) {
  frame(kit, M, decals);
  bay(kit, M);
}
