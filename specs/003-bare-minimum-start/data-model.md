# Data model: Bare-minimum start

Amounts are items; rates are per minute; positions are centimetres in world space unless noted.

| Entity | Fields | Notes |
|---|---|---|
| Target | kind (phase, part), phase?, item?, ratePerMin? | Default: the next space elevator phase. |
| UnlockPath | target, steps [UnlockStep], blocked [reason] | Steps in order; `blocked` names what cannot be reached (e.g. a recipe nothing unlockable gives). |
| UnlockStep | schematic, displayName, kind (HUB upgrade, milestone, phase delivery), tier, why [building or recipe it unlocks that the target needs], cost [PartStatus] | A phase delivery step appears when a needed tier is not open. |
| PartStatus | item, needed, held (inventory, depot, containers), madePerMin, stillToMake, how (recipe + machine, or craft bench) | `held` covers the part across the whole path, nearest step first. |
| SiteChoice | resource, nodes [node id, purity, distance], groupedWith [resource] | From the base, within the reach. |
| Outpost | nodes, miners [class, node, output per minute], floor (cells, top), walls (unlocked?), roof (unlocked?), exits [resource, position, facing], gainsLater [walls, roof] | One per node group. |
| StarterLine | item, recipe, machines, clockSpeed, ratePerMin, feeds [from outpost exit or line], container | One per part at a site. |
| SitePower | burners, suppliedMW, drawnMW, fuelBox, fuelPerHour [item, amount] | One per site. |
| Site | resource(s), outpost, lines [StarterLine], power, storage | Production beside its outpost. |
| BootstrapPlan | save, target, path, step (the next UnlockStep), sites [Site], layout id, cost, shortfalls, notes | One per request; `layout id` builds through the builder's `build`. |

## Rules

- A step is in the path only if removing it leaves something the target needs locked.
- A part's `stillToMake` is `needed − held − madePerMin × minutes`, never below zero.
- Nodes are free (no extractor) and within the reach; groups join nodes within 40 m of any member.
- A site's lines make only what the next steps need beyond what the save makes.
- The plan adds; nothing in the save moves or is removed.
