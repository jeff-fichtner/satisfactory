using CUE4Parse.FileProvider;
using CUE4Parse.UE4.Assets.Exports;
using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>
/// Reads every buildable class (<c>Build_*</c> Blueprint classes) from the game's paks: its class
/// default object and the components a placed building gets, both the native ones its C++ parent
/// creates and the ones its construction script adds, including those inherited from Blueprint
/// parents.
/// </summary>
public sealed class BuildablesReader(IFileProvider provider)
{
    private const string ContentPrefix = "FactoryGame/Content/";
    private const string Extension = ".uasset";

    private readonly TemplateChains chains = new();

    /// <summary>Every buildable class, or only the named ones (class names such as <c>Build_SmelterMk1_C</c>).</summary>
    public List<BuildableSource> Read(IReadOnlySet<string>? only = null)
    {
        var sources = new List<BuildableSource>();
        var files = provider.Files.Keys
            .Where(k => k.StartsWith(ContentPrefix + "FactoryGame/", StringComparison.OrdinalIgnoreCase)
                && k.EndsWith(Extension, StringComparison.OrdinalIgnoreCase)
                && Path.GetFileName(k).StartsWith("Build_", StringComparison.Ordinal))
            .Order(StringComparer.Ordinal);
        foreach (var file in files)
        {
            var className = Path.GetFileNameWithoutExtension(file) + "_C";
            if (only is not null && !only.Contains(className))
            {
                continue;
            }

            var gamePath = "/Game/" + file[ContentPrefix.Length..^Extension.Length];
            if (ReadClass(gamePath, className) is { } source)
            {
                sources.Add(source);
            }
        }

        return sources;
    }

    /// <summary>How far (cm) a factory leg can reach, from the game's factory settings; throws when the setting is missing.</summary>
    public double MaxFeetLength()
    {
        const string settings = "/Game/FactoryGame/Buildable/Factory/BP_FactorySettings";
        var defaults = provider.LoadPackage(settings).GetExports().FirstOrDefault(e => e.Name == "Default__BP_FactorySettings_C")
            ?? throw new InvalidOperationException($"{settings} has no class defaults.");
        return WorldMapper.Find(chains.Of(defaults), "mMaxFeetLength")?.Value<double>()
            ?? throw new InvalidOperationException($"{settings} does not set mMaxFeetLength.");
    }

    private BuildableSource? ReadClass(string gamePath, string className)
    {
        var classPackage = Load(gamePath, className);
        if (classPackage is null)
        {
            return null;
        }

        var defaults = classPackage.Exports.FirstOrDefault(e => e.Name == "Default__" + className);
        if (defaults is null)
        {
            return null;
        }

        var components = new List<ComponentSource>();
        foreach (var export in classPackage.Exports.Where(e => e.Outer?.Name == defaults.Name))
        {
            var properties = chains.Of(export);
            components.Add(new ComponentSource(export.Name, export.Class?.Name.ToString() ?? "", Native: true, AttachedTo(properties), properties));
        }

        components.AddRange(ConstructionScript(classPackage));
        return new BuildableSource(className, $"{gamePath}.{className}", chains.Of(defaults), components);
    }

    /// <summary>
    /// The construction script's components, from the root-most Blueprint ancestor down to the class:
    /// each class may override an inherited component's template, and the override's own template
    /// chain then holds the inherited values.
    /// </summary>
    private List<ComponentSource> ConstructionScript(ClassPackage leaf)
    {
        var ancestry = new List<ClassPackage> { leaf };
        for (var parent = Parent(leaf); parent is not null; parent = Parent(parent))
        {
            ancestry.Insert(0, parent);
        }

        var nodes = new Dictionary<string, (string ComponentClass, string? Parent, UObject Template)>();
        foreach (var package in ancestry)
        {
            var children = new Dictionary<string, string>();
            var scsNodes = package.Exports.Where(e => e.Class?.Name.ToString() == "SCS_Node").ToList();
            var byNodeName = scsNodes.ToDictionary(n => n.Name, n => TemplateChains.Properties(n));
            foreach (var (_, properties) in byNodeName)
            {
                var name = properties["InternalVariableName"]?.ToString();
                foreach (var child in properties["ChildNodes"]?.Children() ?? [])
                {
                    var childName = Tail(Quoted(child["ObjectName"]?.ToString()), '.');
                    if (name is not null && childName is not null && byNodeName.TryGetValue(childName, out var childProperties)
                        && childProperties["InternalVariableName"]?.ToString() is { } childVariable)
                    {
                        children[childVariable] = name;
                    }
                }
            }

            foreach (var (_, properties) in byNodeName)
            {
                var name = properties["InternalVariableName"]?.ToString();
                var template = package.Find(Tail(Quoted(properties["ComponentTemplate"]?["ObjectName"]?.ToString()), ':'));
                if (name is null || template is null)
                {
                    continue;
                }

                var parent = children.TryGetValue(name, out var parentNode) ? parentNode : properties["ParentComponentOrVariableName"]?.ToString();
                var componentClass = Quoted(properties["ComponentClass"]?["ObjectName"]?.ToString()) ?? "";
                nodes[name] = (componentClass, parent is "RootComponent" or "" ? null : parent, template);
            }

            foreach (var record in package.Exports
                .Where(e => e.Class?.Name.ToString() == "InheritableComponentHandler")
                .SelectMany(e => TemplateChains.Properties(e)["Records"]?.Children() ?? []))
            {
                var name = record["ComponentKey"]?["SCSVariableName"]?.ToString();
                var template = package.Find(Tail(Quoted(record["ComponentTemplate"]?["ObjectName"]?.ToString()), ':'));
                if (name is not null && template is not null && nodes.TryGetValue(name, out var inherited))
                {
                    nodes[name] = inherited with { Template = template };
                }
            }
        }

        return nodes
            .Select(n => new ComponentSource(n.Key, n.Value.ComponentClass, Native: false, n.Value.Parent, chains.Of(n.Value.Template)))
            .ToList();
    }

    /// <summary>The Blueprint class a class derives from, or null when its parent is a native class.</summary>
    private ClassPackage? Parent(ClassPackage child)
    {
        var super = JObject.FromObject(child.Class)["SuperStruct"];
        var path = super?["ObjectPath"]?.ToString();
        var name = Quoted(super?["ObjectName"]?.ToString());
        if (path is null || name is null || !path.StartsWith("/Game/", StringComparison.Ordinal))
        {
            return null;
        }

        return Load(path[..path.LastIndexOf('.')], name);
    }

    private ClassPackage? Load(string gamePath, string className)
    {
        var exports = provider.LoadPackage(gamePath).GetExports().ToList();
        var cls = exports.FirstOrDefault(e => e.Name == className && e.Class?.Name.ToString() == "BlueprintGeneratedClass");
        return cls is null ? null : new ClassPackage(cls, exports);
    }

    /// <summary>The component another is attached to, from its AttachParent; null for the building's root.</summary>
    private static string? AttachedTo(IReadOnlyList<JObject> properties)
    {
        var parent = Tail(Quoted(WorldMapper.Find(properties, "AttachParent")?["ObjectName"]?.ToString()), ':');
        return parent is null or "RootComponent" ? null : parent;
    }

    /// <summary><c>Class'Default__X_C:Input0'</c> → <c>Default__X_C:Input0</c>.</summary>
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

    /// <summary>The part after the last separator, or the whole text when there is none.</summary>
    private static string? Tail(string? text, char separator)
    {
        return text?[(text.LastIndexOf(separator) + 1)..];
    }

    private sealed record ClassPackage(UObject Class, List<UObject> Exports)
    {
        public UObject? Find(string? name)
        {
            return name is null ? null : Exports.FirstOrDefault(e => e.Name == name);
        }
    }
}
