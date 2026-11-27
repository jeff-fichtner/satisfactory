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

/// <summary>
/// A part of a building the save stores as a component: a belt port, pipe connection, power
/// connection, inventory, power info or legs. Kind is one of "port", "pipe", "power", "inventory",
/// "power info", "legs" or "connection" (any other kind of connection). Position (cm) and yaw
/// (degrees) are relative to the building's origin and facing; they are absent for parts with no
/// place (inventories, power info) and for ports the game places from a belt's shape. Direction is
/// "in", "out", "any" or "snap" for ports, absent where native code sets it. MaxLinks is how many
/// wires a power connection takes, where the game files set it.
/// </summary>
public sealed record BuildablePart(
    string Name,
    string Kind,
    string ComponentClass,
    bool Native,
    Vec? Position,
    double? Yaw,
    string? Direction,
    int? MaxLinks)
{
    /// <summary>For legs: each leg's foot number, from its socket's name (<c>foot_04</c> is 4), as saves record them.</summary>
    public IReadOnlyList<int>? Feet { get; init; }

    /// <summary>For legs: how far (cm) a leg can reach down from its socket.</summary>
    public double? MaxLegLength { get; init; }
}

/// <summary>
/// A clearance box relative to the building's origin (cm). Kind is "solid" (other buildings may not
/// overlap it) or "soft" (they may).
/// </summary>
public sealed record ClearanceBox(Vec Min, Vec Max, string Kind);

/// <summary>One buildable class: the parts its save objects carry, and the space it takes.</summary>
public sealed record Buildable(
    string ClassName,
    string ClassPath,
    IReadOnlyList<BuildablePart> Components,
    IReadOnlyList<ClearanceBox> Clearance);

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
    IReadOnlyList<string> Problems)
{
    /// <summary>Every buildable class in the game files.</summary>
    public IReadOnlyList<Buildable> Buildables { get; init; } = [];
}
