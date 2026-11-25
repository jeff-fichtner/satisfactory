using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>
/// A placed object as CUE4Parse serializes it. <c>Properties</c> holds the object's own
/// properties first, then those of each template up its chain (class defaults): the game omits a
/// property whose value equals the template's, so a lookup walks the chain.
/// </summary>
public sealed record ActorSource(
    string ClassName,
    string Name,
    IReadOnlyList<JObject> Properties,
    IReadOnlyList<JObject> RootProperties,
    bool RootAttached);

public sealed record PhaseSource(string Name, JObject Properties);

/// <summary>What the reader takes from the game files; the mapper turns it into a <see cref="WorldFile"/>.</summary>
public sealed record WorldSource(
    IReadOnlyList<ActorSource> Actors,
    IReadOnlyDictionary<string, string> PoolByClass,
    IReadOnlyDictionary<string, JObject> Pools,
    IReadOnlyList<PhaseSource> Phases);
