/**
 * Low-precision planetary positions, good to a fraction of a degree between 1800 and 2050.
 * Planets: JPL approximate Keplerian elements. Moon: leading terms of the lunar series.
 * Sidereal longitudes use the Lahiri ayanamsa, as Vedic charts do.
 */
const RAD = Math.PI / 180;
const norm = (d: number) => ((d % 360) + 360) % 360;

type Elements = [number, number, number, number, number, number];
type Body = "mercury" | "venus" | "earth" | "mars" | "jupiter" | "saturn";

// a (au), e, i, L, long. of perihelion, long. of node: value at J2000, then change per century
const ELEMENTS: Record<Body, [Elements, Elements]> = {
  mercury: [
    [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  ],
  venus: [
    [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  ],
  earth: [
    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  ],
  mars: [
    [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  ],
  jupiter: [
    [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  ],
  saturn: [
    [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  ],
};

const LAHIRI_J2000 = 23.853;
const PRECESSION = 1.39697;

export const RASHIS = [
  "Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
  "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena",
];

export const toJulian = (date: Date) => date.getTime() / 86400000 + 2440587.5;
const centuries = (jd: number) => (jd - 2451545) / 36525;

function heliocentric(body: Body, T: number): [number, number, number] {
  const [base, rate] = ELEMENTS[body];
  const [a, e, i, L, peri, node] = base.map((v, k) => v + rate[k] * T);
  const M = norm(L - peri) * RAD;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (peri - node) * RAD;
  const O = node * RAD;
  const I = i * RAD;
  const [cw, sw, cO, sO, cI, sI] = [Math.cos(w), Math.sin(w), Math.cos(O), Math.sin(O), Math.cos(I), Math.sin(I)];
  return [
    (cw * cO - sw * sO * cI) * x + (-sw * cO - cw * sO * cI) * y,
    (cw * sO + sw * cO * cI) * x + (-sw * sO + cw * cO * cI) * y,
    sw * sI * x + cw * sI * y,
  ];
}

/** Heliocentric longitude in degrees, for placing a planet on its orbit. */
export function orbitLongitude(body: Body, jd: number): number {
  const [x, y] = heliocentric(body, centuries(jd));
  return norm(Math.atan2(y, x) / RAD);
}

function moonOfDate(T: number): number {
  const s = (d: number) => Math.sin(d * RAD);
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const m = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  return norm(
    218.3164477 + 481267.88123421 * T +
      6.288774 * s(m) + 1.274027 * s(2 * D - m) + 0.658314 * s(2 * D) + 0.213618 * s(2 * m) -
      0.185116 * s(M) - 0.114332 * s(2 * F) + 0.058793 * s(2 * D - 2 * m) + 0.057066 * s(2 * D - M - m) +
      0.053322 * s(2 * D + m) + 0.045758 * s(2 * D - M) - 0.040923 * s(M - m) - 0.03472 * s(D) -
      0.030383 * s(M + m)
  );
}

export const moonLongitude = (jd: number) => moonOfDate(centuries(jd));

export interface Graha {
  key: string;
  name: string;
  english: string;
  /** Sidereal longitude, 0 to 360. */
  longitude: number;
  rashi: string;
  degree: number;
}

/** The nine grahas as seen from Earth, in Lahiri sidereal longitude. */
export function grahas(jd: number): Graha[] {
  const T = centuries(jd);
  const earth = heliocentric("earth", T);
  const fromEarth = (body: Body) => {
    const p = heliocentric(body, T);
    return norm(Math.atan2(p[1] - earth[1], p[0] - earth[0]) / RAD - LAHIRI_J2000);
  };
  const sun = norm(Math.atan2(-earth[1], -earth[0]) / RAD - LAHIRI_J2000);
  const ofDate = (deg: number) => norm(deg - LAHIRI_J2000 - PRECESSION * T);
  const rahu = ofDate(125.0445479 - 1934.1362891 * T);

  const rows: [string, string, string, number][] = [
    ["sun", "Surya", "Sun", sun],
    ["moon", "Chandra", "Moon", ofDate(moonOfDate(T))],
    ["mars", "Mangal", "Mars", fromEarth("mars")],
    ["mercury", "Budha", "Mercury", fromEarth("mercury")],
    ["jupiter", "Guru", "Jupiter", fromEarth("jupiter")],
    ["venus", "Shukra", "Venus", fromEarth("venus")],
    ["saturn", "Shani", "Saturn", fromEarth("saturn")],
    ["rahu", "Rahu", "North node", rahu],
    ["ketu", "Ketu", "South node", norm(rahu + 180)],
  ];
  return rows.map(([key, name, english, longitude]) => ({
    key,
    name,
    english,
    longitude,
    rashi: RASHIS[Math.floor(longitude / 30)],
    degree: Math.floor(longitude % 30),
  }));
}
