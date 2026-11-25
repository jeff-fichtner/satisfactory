using Newtonsoft.Json;
using Newtonsoft.Json.Serialization;

namespace WorldData;

/// <summary>Writes world files: one per game build, named <c>world-&lt;build&gt;.json</c>.</summary>
public static class WorldWriter
{
    private static readonly JsonSerializerSettings Settings = new()
    {
        ContractResolver = new CamelCasePropertyNamesContractResolver(),
        Formatting = Formatting.Indented,
    };

    public static string FileName(int build)
    {
        return $"world-{build}.json";
    }

    public static string Serialize(WorldFile world)
    {
        return JsonConvert.SerializeObject(world, Settings);
    }

    /// <summary>Writes the file beside its final name, then moves it into place, so a reader never sees half a file.</summary>
    public static string Write(string folder, WorldFile world)
    {
        var path = Path.Combine(folder, FileName(world.Build));
        var temporary = path + ".writing";
        File.WriteAllText(temporary, Serialize(world));
        File.Move(temporary, path, overwrite: true);
        return path;
    }
}
