using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>The game build an install holds, as save headers record it (the changelist), and its version.</summary>
public sealed record GameBuild(int Changelist, string GameVersion)
{
    /// <summary>Reads <c>Engine/Binaries/Win64/*-Win64-Shipping.version</c>; each store's build has exactly one.</summary>
    public static GameBuild Read(string install)
    {
        var folder = Path.Combine(install, "Engine", "Binaries", "Win64");
        var files = Directory.Exists(folder) ? Directory.GetFiles(folder, "*-Win64-Shipping.version") : [];
        if (files.Length != 1)
        {
            throw new InvalidDataException(
                $"Expected one *-Win64-Shipping.version in {folder}, found {files.Length}; the install's build cannot be told.");
        }

        var json = JObject.Parse(File.ReadAllText(files[0]));
        var changelist = json["Changelist"]?.Value<int>()
            ?? throw new InvalidDataException($"{files[0]} has no Changelist.");
        var version = json["GameVersion"]?.ToString()
            ?? throw new InvalidDataException($"{files[0]} has no GameVersion.");
        return new GameBuild(changelist, version);
    }
}
