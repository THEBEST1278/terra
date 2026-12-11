import { COUNTRIES } from "../../../data/countries";
import { project } from "../../../utils/geo";
import {
  BORDERS,
  GRATICULE,
  LABEL_IDS,
  LABEL_ORDER,
  LABEL_SIZE,
  LABEL_XYZ,
  MARKER_IDS,
  MARKER_XYZ,
  MAX_RING_LENGTH,
  hexToArgb,
  hitTest,
  nearestAngle,
  rotationToCenter,
} from "../globeData";

const byId = new Map(COUNTRIES.map((c) => [c.id, c]));
const centeredOn = (id: string, radius = 150) => {
  const c = byId.get(id)!;
  return { rotation: rotationToCenter(c.latlng[0], c.latlng[1]), radius, cx: radius, cy: radius };
};

describe("flattened geometry", () => {
  it("stores every border point as a unit-sphere triple", () => {
    const totalPoints = BORDERS.ringLength.reduce((a, b) => a + b, 0);
    expect(BORDERS.xyz).toHaveLength(totalPoints * 3);
    expect(BORDERS.ringStart).toHaveLength(BORDERS.ringLength.length);
    for (let i = 0; i < BORDERS.xyz.length; i += 3) {
      const [x, y, z] = BORDERS.xyz.slice(i, i + 3);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 9);
    }
  });

  it("has a graticule and one marker ring per microstate", () => {
    expect(GRATICULE.ringStart.length).toBeGreaterThan(10);
    // Only microstates (no outline at this scale) get a marker ring.
    const microstates = COUNTRIES.filter((c) => !c.hasBorderGeometry);
    expect(MARKER_IDS).toEqual(microstates.map((c) => c.id));
    expect(MARKER_IDS).toContain("VAT");
    expect(MARKER_IDS).not.toContain("FRA");
    expect(MARKER_XYZ).toHaveLength(microstates.length * 3);
  });
});

describe("rotation helpers", () => {
  it("centers a country", () => {
    const c = byId.get("JPN")!;
    const p = project(c.latlng[1], c.latlng[0], rotationToCenter(c.latlng[0], c.latlng[1]));
    expect(p.x).toBeCloseTo(0, 9);
    expect(p.y).toBeCloseTo(0, 9);
  });

  it("takes the short way round", () => {
    expect(nearestAngle(350, 10)).toBe(370);
    expect(nearestAngle(10, 350)).toBe(-10);
    expect(nearestAngle(725, 0)).toBe(720);
  });

  it("converts hex colors to ARGB integers", () => {
    expect(hexToArgb("#C9A24B")).toBe(0xffc9a24b);
    expect(hexToArgb("#000000", 0)).toBe(0x00000000);
  });
});

describe("hitTest", () => {
  it("finds the country at the center of the view", () => {
    expect(hitTest(150, 150, centeredOn("BRA")).countryId).toBe("BRA");
  });

  it("reports open ocean with a location, and misses outside the disk", () => {
    const pacific = { rotation: rotationToCenter(-10, -150), radius: 150, cx: 150, cy: 150 };
    const ocean = hitTest(150, 150, pacific);
    expect(ocean.countryId).toBeNull();
    expect(ocean.lonLat![0]).toBeCloseTo(-150, 6);
    expect(hitTest(2, 2, pacific)).toEqual({ countryId: null, lonLat: null, nearbyIds: [] });
  });

  it("lets a microstate's marker win over the country around it", () => {
    expect(hitTest(150, 150, centeredOn("SMR")).countryId).toBe("SMR");
  });

  it("reports small countries within reach, nearest first", () => {
    const hit = hitTest(150, 150, centeredOn("LUX"));
    expect(hit.nearbyIds[0]).toBe("LUX");
  });

  it("doesn't treat big countries' centres as extra targets", () => {
    expect(hitTest(150, 150, centeredOn("FRA")).nearbyIds).not.toContain("FRA");
  });
});

describe("country name labels", () => {
  it("has an anchor and a size for every country, biggest first", () => {
    expect(LABEL_IDS).toHaveLength(COUNTRIES.length);
    expect(LABEL_XYZ).toHaveLength(COUNTRIES.length * 3);
    expect(LABEL_ORDER).toHaveLength(COUNTRIES.length);
    expect(new Set(LABEL_ORDER).size).toBe(COUNTRIES.length);
    expect(LABEL_IDS[LABEL_ORDER[0]]).toBe("RUS");
    for (let i = 0; i < COUNTRIES.length; i++) {
      expect(Math.hypot(LABEL_XYZ[i * 3], LABEL_XYZ[i * 3 + 1], LABEL_XYZ[i * 3 + 2])).toBeCloseTo(1, 6);
      // Only microstates (no outline) have no size; they get a name when zoomed right in.
      expect(LABEL_SIZE[i] === 0).toBe(!COUNTRIES[i].hasBorderGeometry);
    }
    const size = (id: string) => LABEL_SIZE[LABEL_IDS.indexOf(id)];
    expect(size("RUS")).toBeGreaterThan(size("FRA"));
    expect(size("FRA")).toBeGreaterThan(size("BEL"));
  });

  it("anchors names on land", () => {
    // (Archipelagos like Indonesia are labelled between their islands, as in an atlas.)
    for (const id of ["FRA", "USA", "NOR", "CHL", "BRA", "CAN"]) {
      const i = LABEL_IDS.indexOf(id);
      const [x, y, z] = LABEL_XYZ.slice(i * 3, i * 3 + 3);
      const lon = (Math.atan2(z, x) * 180) / Math.PI;
      const lat = (Math.asin(y) * 180) / Math.PI;
      const view = { rotation: rotationToCenter(lat, lon), radius: 150, cx: 150, cy: 150 };
      // The anchor is on (or a short tap from) the country itself.
      const hit = hitTest(150, 150, view);
      const nearIt = [hitTest(150, 150, view), hitTest(158, 150, view), hitTest(142, 150, view), hitTest(150, 158, view), hitTest(150, 142, view)];
      expect([id, hit.countryId === id || nearIt.some((h) => h.countryId === id)]).toEqual([id, true]);
    }
  });

  it("sizes the reusable projection buffer for the longest ring", () => {
    expect(MAX_RING_LENGTH).toBe(Math.max(...BORDERS.ringLength));
  });
});

describe("anchored dragging", () => {
  // Imported lazily so the describe blocks above stay readable.
  const { screenToSphere, solveAnchorRotation, RING_CAPS } = require("../globeData") as typeof import("../globeData");
  const toLonLat = ([x, y, z]: number[]): [number, number] => [(Math.atan2(z, x) * 180) / Math.PI, (Math.asin(y) * 180) / Math.PI];

  it("keeps the grabbed point exactly under the finger", () => {
    let seed = 7;
    const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    let solved = 0;
    for (let i = 0; i < 500; i++) {
      const lambda = rand() * 360 - 180;
      const phi = rand() * 120 - 60;
      // Grab a point, then move the finger somewhere else on the globe.
      const p = screenToSphere(rand() * 1.2 - 0.6, rand() * 1.2 - 0.6, lambda, phi);
      if (!p) continue;
      const u = rand() * 1.2 - 0.6;
      const v = rand() * 1.2 - 0.6;
      const rot = solveAnchorRotation(p, u, v, lambda, phi);
      if (!rot) continue;
      const [lon, lat] = toLonLat(p);
      const q = project(lon, lat, { lambda: rot[0], phi: rot[1] });
      expect(q.x).toBeCloseTo(u, 6);
      expect(q.y).toBeCloseTo(v, 6);
      expect(Math.abs(rot[1])).toBeLessThanOrEqual(80);
      solved++;
    }
    expect(solved).toBeGreaterThan(300);
  });

  it("is a no-op when the finger hasn't moved", () => {
    const p = screenToSphere(0.2, -0.1, 30, 20)!;
    const [lambda, phi] = solveAnchorRotation(p, 0.2, -0.1, 30, 20)!;
    expect(lambda).toBeCloseTo(30, 6);
    expect(phi).toBeCloseTo(20, 6);
  });

  it("misses off the globe", () => {
    expect(screenToSphere(0.9, 0.9, 0, 0)).toBeNull();
    expect(solveAnchorRotation([1, 0, 0], 0.9, 0.9, 0, 0)).toBeNull();
  });

  it("bounds every ring with a cap that contains its points", () => {
    expect(RING_CAPS).toHaveLength(BORDERS.ringStart.length * 4);
    for (let r = 0; r < BORDERS.ringStart.length; r++) {
      const [cx, cy, cz, a] = RING_CAPS.slice(r * 4, r * 4 + 4);
      for (let k = 0; k < BORDERS.ringLength[r]; k++) {
        const i = (BORDERS.ringStart[r] + k) * 3;
        const dot = cx * BORDERS.xyz[i] + cy * BORDERS.xyz[i + 1] + cz * BORDERS.xyz[i + 2];
        expect(Math.acos(Math.min(1, dot))).toBeLessThanOrEqual(a + 1e-9);
      }
    }
  });
});
