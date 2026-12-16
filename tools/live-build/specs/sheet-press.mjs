// The sheet press: Copper Ore from the west outpost's overflow box smelted and pressed into Copper
// Sheet, on the meadow east of the screw press. Three smelters each pass straight to a constructor:
// 60 ore a minute make 30 sheets. haul.mjs fills the first box and empties the second.
import { press } from "./plate-press.mjs";
import { HUB } from "./screw-press.mjs";

export default press({
  name: "Sheet press",
  X: -500,
  Y: 2530,
  stages: [
    { part: "smelter", recipe: "Copper Ingot" },
    { part: "constructor", recipe: "Copper Sheet" },
  ],
  feed: HUB,
});
