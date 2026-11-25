using System.Text.RegularExpressions;
using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>Turns what the reader took from the game files into the world file. No game files are touched here.</summary>
public static partial class WorldMapper
{
    /// <summary>Saves name every world object as this prefix plus the object's name in its map cell.</summary>
    public const string LevelPrefix = "Persistent_Level:PersistentLevel.";

    public const string DropPodClass = "BP_DropPod_C";
    public const string CrashSiteDebrisClass = "BP_CrashSiteDebris_C";
    public const string PickupClass = "FGItemPickup_Spawnable";
    private const string HardDriveItem = "Desc_HardDrive_C";

    private static readonly Dictionary<string, string> NodeKinds = new()
    {
        ["BP_ResourceNode_C"] = "node",
        ["BP_ResourceNodeGeyser_C"] = "geyser",
        ["BP_FrackingSatellite_C"] = "well satellite",
        ["BP_FrackingCore_C"] = "well core",
    };

    private static readonly Dictionary<string, string> CollectibleKinds = new()
    {
        ["BP_WAT1_C"] = "somersloop",
        ["BP_WAT2_C"] = "mercer sphere",
        ["BP_Crystal_C"] = "power slug blue",
        ["BP_Crystal_mk2_C"] = "power slug yellow",
        ["BP_Crystal_mk3_C"] = "power slug purple",
    };

    /// <summary>Pieces a crash site lists as its debris; the game gives most of them a loot pool.</summary>
    private static readonly string[] DebrisClasses = ["BP_DebrisActor_01_C", "BP_DebrisActor_02_C", "BP_DebrisActor_03_C", "BP_Ship_C"];

    private static readonly Dictionary<string, string> Purities = new()
    {
        ["RP_Inpure"] = "impure",
        ["RP_Normal"] = "normal",
        ["RP_Pure"] = "pure",
    };

    /// <summary>The classes of placed objects the reader collects.</summary>
    public static IReadOnlySet<string> WantedClasses { get; } = NodeKinds.Keys
        .Concat(CollectibleKinds.Keys)
        .Concat(DebrisClasses)
        .Append(DropPodClass)
        .Append(CrashSiteDebrisClass)
        .Append(PickupClass)
        .ToHashSet();

    public static WorldFile Map(WorldSource source, int build, string gameVersion, DateTimeOffset extractedAt)
    {
        var problems = new List<string>();
        var byId = new Dictionary<string, ActorSource>();
        foreach (var actor in source.Actors)
        {
            if (!byId.TryAdd(LevelPrefix + actor.Name, actor))
            {
                problems.Add($"{actor.Name}: the name appears more than once in the map; the first is used.");
            }
        }

        var actors = byId.Values.OrderBy(a => a.Name, StringComparer.Ordinal).ToList();
        var nodes = actors
            .Where(a => NodeKinds.ContainsKey(a.ClassName))
            .Select(a => MapNode(a, problems))
            .ToList();
        var collectibles = actors
            .Where(a => CollectibleKinds.ContainsKey(a.ClassName))
            .Select(a => new WorldCollectible(LevelPrefix + a.Name, CollectibleKinds[a.ClassName], Position(a, problems)))
            .ToList();
        var pickups = actors
            .Where(a => a.ClassName == PickupClass)
            .Select(a => new WorldPickup(LevelPrefix + a.Name, Position(a, problems)))
            .ToList();
        var crashSites = actors
            .Where(a => a.ClassName == DropPodClass)
            .Select(a => MapCrashSite(a, byId, source, problems))
            .ToList();
        var phases = source.Phases
            .Select(p => MapPhase(p, problems))
            .OfType<WorldPhase>()
            .OrderBy(p => p.Phase)
            .ToList();
        return new WorldFile(build, gameVersion, extractedAt, nodes, crashSites, collectibles, pickups, phases, problems);
    }

    private static WorldNode MapNode(ActorSource actor, List<string> problems)
    {
        var id = LevelPrefix + actor.Name;
        var kind = NodeKinds[actor.ClassName];
        var resource = ClassName(Find(actor.Properties, "mResourceClass"));
        if (resource is null)
        {
            problems.Add($"{actor.Name}: no resource class.");
        }

        string? purity;
        if (kind == "well core")
        {
            // A well core has no purity of its own; its satellites carry one each.
            purity = null;
        }
        else if (Find(actor.Properties, "mPurity") is { } value)
        {
            if (!Purities.TryGetValue(value.ToString(), out purity))
            {
                problems.Add($"{actor.Name}: unknown purity {value}.");
                purity = "unknown";
            }
        }
        else
        {
            // The game writes a property only when it differs from the class default. Impure and
            // pure nodes carry mPurity and no node carries RP_Normal, so an absent value is normal.
            purity = "normal";
        }

        var core = kind == "well satellite" ? ObjectId(Find(actor.Properties, "mCore")) : null;
        return new WorldNode(id, kind, resource ?? "unknown", purity, Position(actor, problems), core);
    }

    private static WorldCrashSite MapCrashSite(
        ActorSource pod,
        Dictionary<string, ActorSource> byId,
        WorldSource source,
        List<string> problems)
    {
        var id = LevelPrefix + pod.Name;
        var hardDrive = ClassName(Find(pod.Properties, "mUnlockRewardClass")) == HardDriveItem;
        var loot = new List<LootSource>();
        AddLoot(loot, pod, source, problems);
        var debrisId = SoftObjectId(Find(pod.Properties, "mLinkedCrashSiteDebris"));
        if (debrisId is not null)
        {
            if (byId.TryGetValue(debrisId, out var debris))
            {
                AddLoot(loot, debris, source, problems);
                foreach (var pieceRef in Find(debris.Properties, "mSavedSimulatedDebrisActors")?.Children() ?? [])
                {
                    var pieceId = SoftObjectId(pieceRef);
                    if (pieceId is null)
                    {
                        // An empty slot in the list refers to no piece.
                        continue;
                    }

                    if (byId.TryGetValue(pieceId, out var piece))
                    {
                        AddLoot(loot, piece, source, problems);
                    }
                    else
                    {
                        problems.Add($"{pod.Name}: debris piece {pieceId} is not in the map.");
                    }
                }
            }
            else
            {
                problems.Add($"{pod.Name}: linked debris {debrisId} is not in the map.");
            }
        }

        return new WorldCrashSite(id, Position(pod, problems), hardDrive, MapRequirement(pod, problems), loot);
    }

    /// <summary>Adds the object's loot pool, when the game gives that kind of object one.</summary>
    private static void AddLoot(List<LootSource> loot, ActorSource actor, WorldSource source, List<string> problems)
    {
        if (!source.PoolByClass.TryGetValue(actor.ClassName, out var poolName))
        {
            return;
        }

        var id = LevelPrefix + actor.Name;
        if (!source.Pools.TryGetValue(poolName, out var pool))
        {
            problems.Add($"{actor.Name}: loot pool {poolName} could not be read.");
            loot.Add(new LootSource(id, poolName, null));
            return;
        }

        var bundles = new List<LootBundle>();
        foreach (var entry in pool["Entries"]?.Children() ?? [])
        {
            // Weight defaults to 1 (FFGDropPodRefundsLootEntry), and is omitted when it is.
            var weight = entry["Weight"]?.Value<double>() ?? 1;
            var items = (entry["DismantleRefunds"]?.Children() ?? [])
                .Select(ItemCountOf)
                .OfType<ItemCount>()
                .ToList();
            bundles.Add(new LootBundle(weight, items));
        }

        loot.Add(new LootSource(id, poolName, bundles));
    }

    private static OpenRequirement MapRequirement(ActorSource pod, List<string> problems)
    {
        var cost = Find(pod.Properties, "mUnlockCost");
        // CostType defaults to None (FFGDropPodUnlockCost), and the whole cost is omitted when it is.
        var type = cost?["CostType"]?.ToString() ?? "EFGDropPodUnlockCostType::None";
        switch (type)
        {
            case "EFGDropPodUnlockCostType::None":
                return new OpenRequirement("none", null, null);
            case "EFGDropPodUnlockCostType::Item":
                var item = ItemCountOf(cost?["ItemCost"]);
                if (item is null)
                {
                    problems.Add($"{pod.Name}: item cost without an item.");
                    return new OpenRequirement("unknown", null, null);
                }

                return new OpenRequirement("items", null, [item]);
            case "EFGDropPodUnlockCostType::Power":
                return new OpenRequirement("power", cost?["PowerConsumption"]?.Value<double>() ?? 0, null);
            default:
                problems.Add($"{pod.Name}: unknown cost type {type}.");
                return new OpenRequirement("unknown", null, null);
        }
    }

    private static WorldPhase? MapPhase(PhaseSource phase, List<string> problems)
    {
        var match = PhaseNumber().Match(phase.Name);
        if (!match.Success)
        {
            problems.Add($"{phase.Name}: no phase number in the name.");
            return null;
        }

        var items = (phase.Properties["mCosts"]?.Children() ?? [])
            .Select(ItemCountOf)
            .OfType<ItemCount>()
            .ToList();
        var lastTier = phase.Properties["mLastTierOfPhase"]?.Value<int>();
        return new WorldPhase(int.Parse(match.Groups[1].Value), phase.Name, lastTier, items);
    }

    private static Vec? Position(ActorSource actor, List<string> problems)
    {
        if (actor.RootAttached)
        {
            problems.Add($"{actor.Name}: its root is attached to another object, so its location is relative.");
            return null;
        }

        if (Find(actor.RootProperties, "RelativeLocation") is not { } location)
        {
            problems.Add($"{actor.Name}: no location.");
            return null;
        }

        return new Vec(location["X"]!.Value<double>(), location["Y"]!.Value<double>(), location["Z"]!.Value<double>());
    }

    /// <summary>The first value of a property along the object's chain (its own, then each template's).</summary>
    public static JToken? Find(IReadOnlyList<JObject> chain, string name)
    {
        foreach (var properties in chain)
        {
            if (properties.TryGetValue(name, out var value) && value.Type != JTokenType.Null)
            {
                return value;
            }
        }

        return null;
    }

    private static ItemCount? ItemCountOf(JToken? token)
    {
        var item = ClassName(token?["ItemClass"]);
        if (item is null)
        {
            return null;
        }

        // Amount is omitted when it is zero.
        return new ItemCount(item, token?["Amount"]?.Value<double>() ?? 0);
    }

    /// <summary><c>BlueprintGeneratedClass'Desc_LiquidOil_C'</c> → <c>Desc_LiquidOil_C</c>.</summary>
    public static string? ClassName(JToken? reference)
    {
        return Quoted(reference?["ObjectName"]?.ToString());
    }

    /// <summary><c>BP_FrackingCore_C'Persistent_Level:PersistentLevel.BP_FrackingCore2'</c> → the quoted object name.</summary>
    public static string? ObjectId(JToken? reference)
    {
        return Quoted(reference?["ObjectName"]?.ToString());
    }

    /// <summary>A soft reference into a map cell (<c>PersistentLevel.BP_CrashSiteDebris_61</c>) → the save's object name.</summary>
    public static string? SoftObjectId(JToken? reference)
    {
        var subPath = reference?["SubPathString"]?.ToString();
        return string.IsNullOrEmpty(subPath) ? null : "Persistent_Level:" + subPath;
    }

    private static string? Quoted(string? text)
    {
        if (text is null)
        {
            return null;
        }

        var start = text.IndexOf('\'');
        var end = text.LastIndexOf('\'');
        return start >= 0 && end > start ? text[(start + 1)..end] : null;
    }

    [GeneratedRegex(@"_(\d+)$")]
    private static partial Regex PhaseNumber();
}
