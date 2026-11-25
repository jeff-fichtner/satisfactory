namespace WorldData;

/// <summary>A position in game units (centimetres).</summary>
public sealed record Vec(double X, double Y, double Z);

public sealed record ItemCount(string Item, double Amount);

/// <summary>A resource node, well satellite, well core or geyser. Its id is the save's object name for it.</summary>
public sealed record WorldNode(string Id, string Kind, string Resource, string? Purity, Vec? Position, string? Core);

/// <summary>What opening a drop pod takes: nothing, items, or power.</summary>
public sealed record OpenRequirement(string Kind, double? PowerMW, IReadOnlyList<ItemCount>? Items);

/// <summary>One weighted outcome of a loot pool: the game picks one bundle per pool.</summary>
public sealed record LootBundle(double Weight, IReadOnlyList<ItemCount> Items);

/// <summary>An object at a crash site that gives loot when dismantled (the pod or a debris piece), and its pool.</summary>
public sealed record LootSource(string Id, string? Pool, IReadOnlyList<LootBundle>? Bundles);

public sealed record WorldCrashSite(
    string Id,
    Vec? Position,
    bool HardDrive,
    OpenRequirement OpenRequirement,
    IReadOnlyList<LootSource> Loot);

/// <summary>A somersloop, Mercer sphere or power slug. Its id is the save's object name for it.</summary>
public sealed record WorldCollectible(string Id, string Kind, Vec? Position);

/// <summary>An item stack placed in the world. The save holds its item and count; the asset files do not.</summary>
public sealed record WorldPickup(string Id, Vec? Position);

/// <summary>A space elevator phase and what it costs.</summary>
public sealed record WorldPhase(int Phase, string Id, int? LastTier, IReadOnlyList<ItemCount> Items);

/// <summary>Everything the advisor needs from the game's asset files for one game build.</summary>
public sealed record WorldFile(
    int Build,
    string GameVersion,
    DateTimeOffset ExtractedAt,
    IReadOnlyList<WorldNode> Nodes,
    IReadOnlyList<WorldCrashSite> CrashSites,
    IReadOnlyList<WorldCollectible> Collectibles,
    IReadOnlyList<WorldPickup> Pickups,
    IReadOnlyList<WorldPhase> Phases,
    IReadOnlyList<string> Problems);
