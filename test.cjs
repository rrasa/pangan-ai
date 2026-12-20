const assert = require("node:assert/strict"),
  d = require("./public/prices.json"),
  geo = require("./public/map.json");
assert.equal(d.codes.length, 9);
assert.equal(d.metrics.length, 90);
assert(d.names.slice(1).every((x) => geo[x]));
for (let k = 0; k < 9; k++) assert(d.data["0-" + k]);
for (const row of Object.values(d.data)) {
  assert.equal(row.y.length, d.dates.length);
  assert(row.y.at(-1) > 0);
  assert.equal(row.fc.length, 10);
  for (const [p, e, fx, h] of row.fc) {
    assert(p > e && e >= 0);
    if ([7, 14, 30].includes(h)) {
      assert.equal(fx.length, 4);
      for (const [a, b, y, f, v] of row.tests[h])
        assert(a < b && b <= d.dates.at(-1) && y > 0 && v > 0 && f > 0);
    }
  }
}
console.log("Passed", Object.keys(d.data).length, "series", d.dates.at(-1));
