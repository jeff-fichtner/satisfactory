// What of the old lines no outpost took down. The loose box's contents are in the stock yard
// (its hard drives and coupons with Jeff); the pole's one line ran to the sink pole and fed
// nothing; the light stands half inside the copper outpost's floor, beside the outpost's own.
const remove = [
  ["Build_StorageContainerMk1_C", -542.8, 2381.66, -39.18],
  ["Build_PowerPoleMk1_C", -548.7, 2377.7, -39.2],
  ["Build_StreetLight_C", -321.78, 2319.26, -13.99],
  ["Build_WorkBench_C", -437.4, 2383.4, -38.3],
].map(([cls, x, y, z]) => ({ cls, x, y, z }));

export default {
  name: "Old lines' leftovers",
  remove,
  pieces: [],
};
