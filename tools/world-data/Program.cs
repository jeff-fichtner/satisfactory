using CUE4Parse.FileProvider;
using CUE4Parse.MappingsProvider.Usmap;
using CUE4Parse.UE4.Versions;
using Newtonsoft.Json;
using WorldData;

try
{
    return Run(args);
}
catch (ConfigException e)
{
    Console.Error.WriteLine($"world-data: {e.Message}");
    return 1;
}

static int Run(string[] args)
{
    var command = args.Length > 0 ? args[0] : "";
    switch (command)
    {
        case "usmap":
            return DiagnoseUsmap(Config.Install());
        case "find":
            return Find(Config.Install(), args.Skip(1).ToArray());
        case "dump":
            return Dump(Config.Install(), args.Skip(1).ToArray());
        case "classes":
            return Classes(Config.Install(), args.Skip(1).ToArray());
        default:
            Console.Error.WriteLine("usage: world-data usmap | find <text>... | dump <package path>... | classes <path prefix> [class filter]");
            return 2;
    }
}

static int Classes(string install, string[] args)
{
    var provider = Open(install);
    var prefix = args[0];
    var filter = args.Length > 1 ? args[1] : null;
    var counts = new Dictionary<string, int>();
    var where = new Dictionary<string, string>();
    var packages = provider.Files.Keys
        .Where(k => k.StartsWith(prefix, StringComparison.OrdinalIgnoreCase) && (k.EndsWith(".umap") || k.EndsWith(".uasset")))
        .ToList();
    var failed = 0;
    var started = DateTime.UtcNow;
    foreach (var path in packages)
    {
        try
        {
            var package = provider.LoadPackage(path);
            for (var i = 0; i < package.ExportMapLength; i++)
            {
                var className = package.ExportsLazy[i].Value.Class?.Name.ToString() ?? "?";
                if (filter is not null && !className.Contains(filter, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                counts[className] = counts.GetValueOrDefault(className) + 1;
                where.TryAdd(className, path);
            }
        }
        catch (Exception e)
        {
            if (failed++ < 5)
            {
                Console.WriteLine($"  cannot read {path}: {e.GetType().Name}: {e.Message}");
            }
        }
    }

    Console.WriteLine($"{packages.Count} packages read in {(DateTime.UtcNow - started).TotalSeconds:F0} s, {failed} failed.");
    foreach (var (className, count) in counts.OrderByDescending(c => c.Value).Take(60))
    {
        Console.WriteLine($"  {count,7} {className}   e.g. {where[className]}");
    }

    return 0;
}

static string UsmapPath(string install)
{
    return Path.Combine(install, "CommunityResources", "FactoryGame.usmap");
}

static int DiagnoseUsmap(string install)
{
    var (asCue4Parse, asShipped) = Usmap.Diagnose(File.ReadAllBytes(UsmapPath(install)));
    foreach (var (label, walk) in new[] { ("As CUE4Parse reads it", asCue4Parse), ("With optional properties carrying no inner type", asShipped) })
    {
        Console.WriteLine($"{label}: {walk.NameCount} names, {walk.EnumCount} enums, {walk.StructsRead} of {walk.StructCount} structs read.");
        if (walk.Failure is { } f)
        {
            Console.WriteLine($"  First unreadable part: byte {f.Offset}, {f.Context}: {f.Reason}.");
        }

        Console.WriteLine($"  Optional properties seen: {walk.OptionalUses.Count}");
    }

    if (asShipped.Failure is null)
    {
        Console.WriteLine("Optional properties in the shipped usmap:");
        foreach (var use in asShipped.OptionalUses)
        {
            Console.WriteLine($"  {use}");
        }
    }

    return asShipped.Failure is null ? 0 : 1;
}

static DefaultFileProvider Open(string install)
{
    var mappings = new BytesUsmapProvider(Usmap.ToCue4Parse(File.ReadAllBytes(UsmapPath(install))));
    var paks = Path.Combine(install, "FactoryGame", "Content", "Paks");
    var provider = new DefaultFileProvider(
        paks,
        SearchOption.TopDirectoryOnly,
        new VersionContainer(EGame.GAME_UE5_6),
        StringComparer.OrdinalIgnoreCase);
    provider.MappingsContainer = mappings;
    provider.Initialize();
    provider.Mount();
    return provider;
}

static int Find(string install, string[] terms)
{
    var provider = Open(install);
    Console.WriteLine($"{provider.Files.Count} files mounted.");
    var matches = provider.Files.Keys
        .Where(k => terms.All(t => k.Contains(t, StringComparison.OrdinalIgnoreCase)))
        .ToList();
    Console.WriteLine($"{matches.Count} match.");
    foreach (var path in matches.Take(60))
    {
        Console.WriteLine($"  {path}");
    }

    return 0;
}

static int Dump(string install, string[] args)
{
    // dump <package> [class] [count] [name filter]
    var provider = Open(install);
    var package = provider.LoadPackage(args[0]);
    var className = args.Length > 1 ? args[1] : null;
    var count = args.Length > 2 ? int.Parse(args[2]) : int.MaxValue;
    var nameFilter = args.Length > 3 ? args[3] : null;
    var shown = 0;
    for (var i = 0; i < package.ExportMapLength && shown < count; i++)
    {
        var export = package.ExportsLazy[i].Value;
        if (className is not null && export.Class?.Name.ToString() != className)
        {
            continue;
        }

        if (nameFilter is not null && !export.Name.Contains(nameFilter, StringComparison.OrdinalIgnoreCase))
        {
            continue;
        }

        Console.WriteLine(JsonConvert.SerializeObject(export, Formatting.Indented));
        shown++;
    }

    return 0;
}

/// <summary>A CUE4Parse type mappings provider loaded from bytes in memory.</summary>
internal sealed class BytesUsmapProvider : UsmapTypeMappingsProvider
{
    private readonly byte[] bytes;

    public BytesUsmapProvider(byte[] bytes)
    {
        this.bytes = bytes;
        Load(bytes);
    }

    public override void Reload()
    {
        Load(bytes);
    }
}
