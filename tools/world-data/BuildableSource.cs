using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>
/// One component of a buildable class as the game files hold it. Native components are default
/// subobjects of the class's C++ parent; the others come from the class's construction script.
/// Parent is the component it is attached to, absent when it hangs from the building's root.
/// Properties holds its own properties first, then its templates'.
/// </summary>
public sealed record ComponentSource(
    string Name,
    string ComponentClass,
    bool Native,
    string? Parent,
    IReadOnlyList<JObject> Properties);

/// <summary>
/// A buildable class as the game files hold it: its class default object's property chain and its
/// components. The mapper turns it into a <see cref="Buildable"/>.
/// </summary>
public sealed record BuildableSource(
    string ClassName,
    string ClassPath,
    IReadOnlyList<JObject> Defaults,
    IReadOnlyList<ComponentSource> Components);
