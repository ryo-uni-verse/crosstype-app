import { describe, expect, it } from "vitest";
import {
  buildCourseProgress,
  expandUnitIds,
  masteredPercent,
  parseUnitParam,
  rangeLabel,
  unlearned,
  type ProgressCourse,
} from "@/lib/game/curriculum-progress";

const course: ProgressCourse = {
  id: "chem-basic",
  name: "化学基礎",
  units: [
    { id: "chem-basic.structure", name: "物質の構成", parentId: null },
    { id: "chem-basic.structure.atom", name: "原子の構造", parentId: "chem-basic.structure" },
    { id: "chem-basic.change", name: "物質の変化", parentId: null },
    { id: "chem-basic.empty", name: "準備中", parentId: null },
  ],
};

describe("buildCourseProgress", () => {
  it("親の単元に子の単元の数を足し、問題のない単元を省く", () => {
    const p = buildCourseProgress(course, [
      { courseId: "chem-basic", unitId: "chem-basic.structure", total: 4, learning: 1, mastered: 1, due: 0, explain: 0 },
      { courseId: "chem-basic", unitId: "chem-basic.structure.atom", total: 6, learning: 2, mastered: 3, due: 2, explain: 0 },
      { courseId: "chem-basic", unitId: "chem-basic.change", total: 5, learning: 0, mastered: 0, due: 0, explain: 0 },
      { courseId: "info-1", unitId: "info-1.python", total: 99, learning: 0, mastered: 0, due: 0, explain: 0 },
    ]);
    expect(p.units.map((u) => u.id)).toEqual(["chem-basic.structure", "chem-basic.change"]);
    expect(p.units[0].counts).toEqual({ total: 10, learning: 3, mastered: 4, due: 2, explain: 0 });
    expect(p.units[0].children.map((u) => u.id)).toEqual(["chem-basic.structure.atom"]);
    expect(p.counts).toEqual({ total: 15, learning: 3, mastered: 4, due: 2, explain: 0 });
    expect(masteredPercent(p.units[0].counts)).toBe(40);
    expect(unlearned(p.units[0].counts)).toBe(3);
  });

  it("問題がなければ定着 0%", () => {
    expect(masteredPercent({ total: 0, learning: 0, mastered: 0, due: 0, explain: 0 })).toBe(0);
    expect(masteredPercent({ total: 3, learning: 0, mastered: 2, due: 0, explain: 0 })).toBe(66);
  });
});

describe("expandUnitIds", () => {
  it("親を選ぶと子も含め、マスタにない ID は捨てる", () => {
    expect(expandUnitIds(course.units, ["chem-basic.structure", "bogus"]).sort()).toEqual([
      "chem-basic.structure",
      "chem-basic.structure.atom",
    ]);
    expect(expandUnitIds(course.units, ["chem-basic.structure.atom", "chem-basic.structure.atom"])).toEqual([
      "chem-basic.structure.atom",
    ]);
  });
});

describe("parseUnitParam", () => {
  it("カンマ区切りを読み、形のおかしい ID と重複を捨てる", () => {
    expect(parseUnitParam("chem-basic.change, info-1.python,,DROP TABLE,chem-basic.change")).toEqual([
      "chem-basic.change",
      "info-1.python",
    ]);
    expect(parseUnitParam(["a.b", "c.d"])).toEqual(["a.b", "c.d"]);
    expect(parseUnitParam(undefined)).toEqual([]);
    expect(parseUnitParam(Array.from({ length: 70 }, (_, i) => `u.${i}`).join(","))).toHaveLength(60);
  });
});

describe("rangeLabel", () => {
  it("単元が複数なら「ほか n 単元」", () => {
    expect(rangeLabel("化学基礎", ["物質の構成"])).toBe("化学基礎：物質の構成");
    expect(rangeLabel("化学基礎", ["物質の構成", "物質の変化", "原子"])).toBe("化学基礎：物質の構成 ほか 2 単元");
    expect(rangeLabel(null, ["情報I 情報社会"])).toBe("情報I 情報社会");
  });
});
