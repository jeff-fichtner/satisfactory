using System.Text;
using CUE4Parse.FileProvider;
using CUE4Parse.UE4.Objects.UObject;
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
    var rest = args.Skip(1).ToArray();
    switch (command)
    {
        case "extract":
            return Extract(Config.Install(), Config.WorldData());
        case "fixture":
            return Fixture(Config.Install(), rest[0], rest.Skip(1).ToHashSet());
        case "fixture-buildables":
            return FixtureBuildables(Config.Install(), rest[0], rest.Skip(1).ToHashSet());
        case "usmap":
            return DiagnoseUsmap(Config.Install());
        case "find":
            return Find(GameFiles.Open(Config.Install()), rest);
        case "classes":
            return Classes(GameFiles.Open(Config.Install()), rest);
        case "dump":
            return Dump(GameFiles.Open(Config.Install()), rest);
        case "sample":
            return Sample(GameFiles.Open(Config.Install()), rest);
        case "cat":
            Console.Write(Encoding.UTF8.GetString(GameFiles.Open(Config.Install()).SaveAsset(rest[0])));
            return 0;
        default:
            Console.Error.WriteLine(
                """
                usage: world-data <command>
                  extract                         write world-<build>.json into SATISFACTORY_WORLD_DATA
                  fixture <file> <name>...        write what the reader takes for the named map objects, for the mapper's tests
                  fixture-buildables <file> <class>...
                                                  write what the reader takes for the named buildable classes, for the mapper's tests
                  usmap                           walk the shipped usmap and report what CUE4Parse cannot read
                  find <text>...                  list pak files whose path contains every text
                  classes <path prefix> [filter]  count object classes in the packages under a path
                  dump <package> [class] [count]  print a package's objects as JSON
                  sample <class>...               print the first placed object of each class and its root component
                  cat <file>                      print a text file from the paks
                """);
            return 2;
    }
}

static int Extract(string install, string worldData)
{
    var started = DateTime.UtcNow;
    var build = GameBuild.Read(install);
    var provider = GameFiles.Open(install);
    var ini = Encoding.UTF8.GetString(provider.SaveAsset("FactoryGame/Config/DefaultGame.ini"));
    var source = new MapReader(provider, ini).Read();
    var world = WorldMapper.Map(source, build.Changelist, build.GameVersion, DateTimeOffset.UtcNow);
    var buildableProblems = new List<string>();
    var reader = new BuildablesReader(provider);
    var buildables = BuildablesMapper.Map(reader.Read(), buildableProblems, reader.MaxFeetLength());
    world = world with { Buildables = buildables, Problems = [.. world.Problems, .. buildableProblems] };
    var path = WorldWriter.Write(worldData, world);
    Console.WriteLine($"Wrote {path} in {(DateTime.UtcNow - started).TotalSeconds:F0} s (game {build.GameVersion}, build {build.Changelist}):");
    Console.WriteLine($"  {world.Nodes.Count} nodes, {world.CrashSites.Count} crash sites, {world.Collectibles.Count} collectibles, {world.Pickups.Count} pickups, {world.Phases.Count} phases, {world.Buildables.Count} buildables.");
    Console.WriteLine($"  {world.Problems.Count} problems{(world.Problems.Count > 0 ? ":" : ".")}");
    foreach (var problem in world.Problems.Take(20))
    {
        Console.WriteLine($"    {problem}");
    }

    return 0;
}

/// <summary>
/// Writes what the reader takes for the named objects (each pod with its debris and pieces), with
/// every loot pool and phase, as a test fixture for the mapper.
/// </summary>
static int Fixture(string install, string outFile, HashSet<string> names)
{
    var provider = GameFiles.Open(install);
    var ini = Encoding.UTF8.GetString(provider.SaveAsset("FactoryGame/Config/DefaultGame.ini"));
    var source = new MapReader(provider, ini).Read();
    var byId = source.Actors.ToDictionary(a => WorldMapper.LevelPrefix + a.Name, a => a);
    var chosen = new List<ActorSource>();
    void Add(ActorSource actor)
    {
        if (!chosen.Contains(actor))
        {
            chosen.Add(actor);
        }
    }

    foreach (var actor in source.Actors.Where(a => names.Contains(a.Name)))
    {
        Add(actor);
        if (WorldMapper.SoftObjectId(WorldMapper.Find(actor.Properties, "mLinkedCrashSiteDebris")) is { } debrisId && byId.TryGetValue(debrisId, out var debris))
        {
            Add(debris);
            foreach (var piece in WorldMapper.Find(debris.Properties, "mSavedSimulatedDebrisActors")?.Children() ?? [])
            {
                if (WorldMapper.SoftObjectId(piece) is { } pieceId && byId.TryGetValue(pieceId, out var pieceActor))
                {
                    Add(pieceActor);
                }
            }
        }
    }

    var missing = names.Except(chosen.Select(a => a.Name)).ToList();
    if (missing.Count > 0)
    {
        Console.Error.WriteLine($"Not in the map: {string.Join(", ", missing)}");
        return 1;
    }

    var fixture = source with { Actors = chosen };
    File.WriteAllText(outFile, JsonConvert.SerializeObject(fixture, Formatting.Indented));
    Console.WriteLine($"Wrote {chosen.Count} objects, {fixture.Pools.Count} pools and {fixture.Phases.Count} phases to {outFile}.");
    return 0;
}

/// <summary>Writes what the buildables reader takes for the named classes, as a test fixture for the mapper.</summary>
static int FixtureBuildables(string install, string outFile, HashSet<string> classNames)
{
    var sources = new BuildablesReader(GameFiles.Open(install)).Read(classNames);
    var missing = classNames.Except(sources.Select(s => s.ClassName)).ToList();
    if (missing.Count > 0)
    {
        Console.Error.WriteLine($"Not buildable classes in the game files: {string.Join(", ", missing)}");
        return 1;
    }

    File.WriteAllText(outFile, JsonConvert.SerializeObject(sources, Formatting.Indented));
    Console.WriteLine($"Wrote {sources.Count} buildable classes to {outFile}.");
    return 0;
}

static int DiagnoseUsmap(string install)
{
    var (asCue4Parse, asShipped) = Usmap.Diagnose(File.ReadAllBytes(GameFiles.UsmapPath(install)));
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

static int Find(IFileProvider provider, string[] terms)
{
    var matches = provider.Files.Keys
        .Where(k => terms.All(t => k.Contains(t, StringComparison.OrdinalIgnoreCase)))
        .ToList();
    Console.WriteLine($"{matches.Count} of {provider.Files.Count} files match.");
    foreach (var path in matches.Take(60))
    {
        Console.WriteLine($"  {path}");
    }

    return 0;
}

static int Classes(IFileProvider provider, string[] args)
{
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

static int Dump(IFileProvider provider, string[] args)
{
    var package = provider.LoadPackage(args[0]);
    var className = args.Length > 1 ? args[1] : null;
    var count = args.Length > 2 ? int.Parse(args[2]) : int.MaxValue;
    var shown = 0;
    for (var i = 0; i < package.ExportMapLength && shown < count; i++)
    {
        var export = package.ExportsLazy[i].Value;
        if (className is null || export.Class?.Name.ToString() == className)
        {
            Console.WriteLine(JsonConvert.SerializeObject(export, Formatting.Indented));
            shown++;
        }
    }

    return 0;
}

static int Sample(IFileProvider provider, string[] classNames)
{
    var wanted = new HashSet<string>(classNames);
    var packages = provider.Files.Keys
        .Where(k => k.StartsWith(GameFiles.MapFolder, StringComparison.OrdinalIgnoreCase) && k.EndsWith(".umap"))
        .OrderBy(k => k.Contains("_Generated_"))
        .ToList();
    foreach (var path in packages)
    {
        if (wanted.Count == 0)
        {
            break;
        }

        var package = provider.LoadPackage(path);
        for (var i = 0; i < package.ExportMapLength; i++)
        {
            var export = package.ExportsLazy[i].Value;
            if (!wanted.Remove(export.Class?.Name.ToString() ?? ""))
            {
                continue;
            }

            Console.WriteLine($"=== {export.Class?.Name} in {path}");
            Console.WriteLine(JsonConvert.SerializeObject(export, Formatting.Indented));
            if (export.TryGetValue(out FPackageIndex root, "RootComponent") && root.TryLoad(out var component))
            {
                Console.WriteLine("--- root component");
                Console.WriteLine(JsonConvert.SerializeObject(component, Formatting.Indented));
            }
        }
    }

    return 0;
}
