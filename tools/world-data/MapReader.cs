using System.Text.RegularExpressions;
using CUE4Parse.FileProvider;
using CUE4Parse.UE4.Assets;
using CUE4Parse.UE4.Assets.Exports;
using CUE4Parse.UE4.Objects.UObject;
using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>Reads the placed world objects, loot pools and space elevator phases from the game's paks.</summary>
public sealed partial class MapReader(IFileProvider provider, string defaultGameIni)
{
    private const string PhaseFolder = "FactoryGame/Content/FactoryGame/GamePhases/";

    private readonly Dictionary<string, IReadOnlyList<JObject>> templateChains = [];

    public WorldSource Read()
    {
        var poolPaths = PoolPaths(defaultGameIni);
        return new WorldSource(
            ReadActors(),
            poolPaths.ToDictionary(p => p.Key, p => Tail(p.Value)),
            ReadPools(poolPaths.Values.Distinct()),
            ReadPhases());
    }

    private List<ActorSource> ReadActors()
    {
        var actors = new List<ActorSource>();
        var packages = provider.Files.Keys
            .Where(k => k.StartsWith(GameFiles.MapFolder, StringComparison.OrdinalIgnoreCase) && k.EndsWith(".umap", StringComparison.OrdinalIgnoreCase))
            .Order(StringComparer.Ordinal);
        foreach (var path in packages)
        {
            var package = provider.LoadPackage(path);
            for (var i = 0; i < package.ExportMapLength; i++)
            {
                var export = package.ExportsLazy[i].Value;
                var className = export.Class?.Name.ToString() ?? "";
                if (!WorldMapper.WantedClasses.Contains(className))
                {
                    continue;
                }

                IReadOnlyList<JObject> root = [];
                var attached = false;
                if (export.TryGetValue(out FPackageIndex rootRef, "RootComponent") && rootRef.TryLoad(out var component) && component is UObject rootObject)
                {
                    root = Chain(rootObject);
                    attached = WorldMapper.Find(root, "AttachParent") is not null;
                }

                actors.Add(new ActorSource(className, export.Name, Chain(export), root, attached));
            }
        }

        return actors;
    }

    private Dictionary<string, JObject> ReadPools(IEnumerable<string> poolPaths)
    {
        var pools = new Dictionary<string, JObject>();
        foreach (var poolPath in poolPaths)
        {
            var name = Tail(poolPath);
            var package = provider.LoadPackage(poolPath[..poolPath.LastIndexOf('.')]);
            var export = package.GetExports().FirstOrDefault(e => e.Name == name);
            if (export is not null)
            {
                pools[name] = Properties(export);
            }
        }

        return pools;
    }

    private List<PhaseSource> ReadPhases()
    {
        var phases = new List<PhaseSource>();
        var packages = provider.Files.Keys
            .Where(k => k.StartsWith(PhaseFolder + "GP_", StringComparison.OrdinalIgnoreCase) && k.EndsWith(".uasset", StringComparison.OrdinalIgnoreCase))
            .Order(StringComparer.Ordinal);
        foreach (var path in packages)
        {
            foreach (var export in provider.LoadPackage(path).GetExports().Where(e => e.Class?.Name.ToString() == "FGGamePhase"))
            {
                phases.Add(new PhaseSource(export.Name, Properties(export)));
            }
        }

        return phases;
    }

    /// <summary>The object's own properties, then each template's up the chain, cached per template.</summary>
    private IReadOnlyList<JObject> Chain(UObject start)
    {
        var chain = new List<JObject> { Properties(start) };
        chain.AddRange(TemplateChain(start.Template));
        return chain;
    }

    private IReadOnlyList<JObject> TemplateChain(ResolvedObject? template)
    {
        if (template is null)
        {
            return [];
        }

        var key = template.GetFullName();
        if (templateChains.TryGetValue(key, out var cached))
        {
            return cached;
        }

        var chain = new List<JObject>();
        if (template.TryLoad(out var loaded) && loaded is UObject templateObject)
        {
            chain.Add(Properties(templateObject));
            chain.AddRange(TemplateChain(templateObject.Template));
        }

        templateChains[key] = chain;
        return chain;
    }

    private static JObject Properties(UObject obj)
    {
        return JObject.FromObject(obj)["Properties"] as JObject ?? [];
    }

    /// <summary>The loot pool of each object class, from <c>FGDropPodSettings.mDropPodRefundsPool</c> in DefaultGame.ini.</summary>
    public static Dictionary<string, string> PoolPaths(string ini)
    {
        var line = ini
            .Split('\n')
            .Select(l => l.Trim())
            .FirstOrDefault(l => l.StartsWith("mDropPodRefundsPool=", StringComparison.Ordinal));
        if (line is null)
        {
            throw new InvalidDataException("DefaultGame.ini has no mDropPodRefundsPool, so crash-site loot pools cannot be found.");
        }

        return PoolPair()
            .Matches(line)
            .ToDictionary(m => Tail(m.Groups[1].Value), m => m.Groups[2].Value);
    }

    /// <summary><c>/Game/…/BP_DropPod.BP_DropPod_C</c> → <c>BP_DropPod_C</c>.</summary>
    private static string Tail(string path)
    {
        return path[(path.LastIndexOf('.') + 1)..];
    }

    [GeneratedRegex("""\("([^"]+)",\s*"([^"]+)"\)""")]
    private static partial Regex PoolPair();
}
