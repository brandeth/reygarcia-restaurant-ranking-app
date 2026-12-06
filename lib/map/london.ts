/*
 * A rough sketch of London for the drawn maps that stand in before the real
 * one loads: the landing page's pictures and the app's map stand-in.
 */

/**
 * The Thames, roughly, from Twickenham to Greenwich. It starts well west of
 * the drawings, so wide windows (which show more than a drawing) never see it end.
 */
export const THAMES: [number, number][] = [
  [51.445, -0.42],
  [51.46, -0.375],
  [51.4685, -0.3405],
  [51.481, -0.32],
  [51.4875, -0.2875],
  [51.4718, -0.2687],
  [51.47, -0.255],
  [51.4884, -0.2302],
  [51.478, -0.224],
  [51.4665, -0.2165],
  [51.4745, -0.199],
  [51.4795, -0.19],
  [51.4823, -0.1675],
  [51.4846, -0.1497],
  [51.4881, -0.127],
  [51.4945, -0.1236],
  [51.5008, -0.1219],
  [51.5065, -0.1203],
  [51.5087, -0.1166],
  [51.5097, -0.1046],
  [51.5085, -0.0945],
  [51.5079, -0.0877],
  [51.5055, -0.0754],
  [51.5043, -0.06],
  [51.5075, -0.045],
  [51.5085, -0.032],
  [51.4985, -0.02],
  [51.4925, -0.012],
  [51.5005, 0.005],
  [51.507, 0.03],
  [51.5, 0.07],
];

/**
 * Hyde Park and Regent's Park, as soft blobs: enough to say "London". Radii
 * are in pixels at zoom 12 (the landing drawing is drawn at about that scale).
 */
export const PARKS: { lat: number; lng: number; rx: number; ry: number }[] = [
  { lat: 51.5073, lng: -0.1657, rx: 58, ry: 24 },
  { lat: 51.5313, lng: -0.157, rx: 34, ry: 30 },
];
