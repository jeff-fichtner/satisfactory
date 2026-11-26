using CUE4Parse.UE4.Assets.Exports;
using CUE4Parse.UE4.Assets;
using CUE4Parse.UE4.Objects.UObject;
using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>
/// An object's properties followed by those of each template up its chain (class defaults). The
/// game omits a property whose value equals the template's, so a lookup walks the chain. Chains of
/// templates are cached, since many objects share them.
/// </summary>
public sealed class TemplateChains
{
    private readonly Dictionary<string, IReadOnlyList<JObject>> cache = [];

    /// <summary>The object's own properties, then each template's up the chain.</summary>
    public IReadOnlyList<JObject> Of(UObject start)
    {
        var chain = new List<JObject> { Properties(start) };
        chain.AddRange(Templates(start.Template));
        return chain;
    }

    /// <summary>An object's own properties as CUE4Parse serializes them.</summary>
    public static JObject Properties(UObject obj)
    {
        return JObject.FromObject(obj)["Properties"] as JObject ?? [];
    }

    private IReadOnlyList<JObject> Templates(ResolvedObject? template)
    {
        if (template is null)
        {
            return [];
        }

        var key = template.GetFullName();
        if (cache.TryGetValue(key, out var cached))
        {
            return cached;
        }

        var chain = new List<JObject>();
        if (template.TryLoad(out var loaded) && loaded is UObject templateObject)
        {
            chain.Add(Properties(templateObject));
            chain.AddRange(Templates(templateObject.Template));
        }

        cache[key] = chain;
        return chain;
    }
}
