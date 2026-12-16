// The coal plant's trunk (Jeff's plant north of the base): Mk.2 from the miner's output to the
// first generator splitter, so the miner at 200% (120 coal a minute) reaches generators
// overclocked with shards. It crosses a gorge; each leg is under the 56 m belt limit, with a
// merger as the joint between legs, since the mod cannot join a belt to a belt.
const MK2 = "Conveyor Belt Mk.2";

export default {
  name: "Coal trunk Mk.2",
  P: -37,
  remove: [],
  pieces: [
    // The miner's belt comes into this one's side.
    { id: "j1", part: "merger", x: -886.1, y: 1426.8, z: -42.8, yaw: -11 },
    { id: "j2", part: "merger", x: -855, y: 1458, z: -43, yaw: 80 },
  ],
  belts: [
    { id: "trunk1", from: { x: -896.53, y: 1375.15, z: -36.96 }, to: "j1.Input3", query: MK2 },
    { id: "trunk2", from: "j1.Output1", to: "j2.Input1", query: MK2 },
    { id: "trunk3", from: "j2.Output1", to: { x: -843.27, y: 1499.02, z: -43.07 }, query: MK2 },
  ],
  wires: [],
};
