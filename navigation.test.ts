import { expect, test } from "bun:test";
import { Box3, Vector3 } from "three";
import { projectToWalkable, routeAround } from "./navigation";

const point = (x: number, z: number) => new Vector3(x, 0, z);
const table = new Box3(point(-1, -1), point(1, 1));
const start = point(-3, 0);
const goal = point(3, 0);

test("un trajet libre mène directement à destination", () => {
  expect(routeAround(start, goal, [])).toEqual([goal]);
});

test("le trajet contourne la table par deux coins du même côté", () => {
  const path = routeAround(start, goal, [table]);
  expect(path.length).toBe(3);
  const [a, b, end] = path;
  expect(a.x < -1 && b.x > 1).toBe(true);
  expect(Math.abs(a.z) > 1 && a.z === b.z).toBe(true);
  expect(end).toEqual(goal);
});

test("un clic dans le meuble est projeté au bord le plus proche", () => {
  expect(projectToWalkable(point(0.9, 0), [table])).toEqual(point(1.08, 0));
});

test("un mur continu empêche la traversée", () => {
  const wall = new Box3(point(-1, -10), point(1, 10));
  expect(routeAround(start, goal, [wall])).toEqual([]);
});
