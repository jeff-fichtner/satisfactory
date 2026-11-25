namespace WorldData;

/// <summary>A required setting is missing or wrong.</summary>
public sealed class ConfigException(string message) : Exception(message);

/// <summary>Settings from the environment. Each one is required; none has a default.</summary>
public static class Config
{
    /// <summary>The game install folder (<c>SATISFACTORY_INSTALL</c>).</summary>
    public static string Install(IDictionary<string, string?>? env = null)
    {
        return Folder("SATISFACTORY_INSTALL", env);
    }

    /// <summary>The folder world files are written to (<c>SATISFACTORY_WORLD_DATA</c>).</summary>
    public static string WorldData(IDictionary<string, string?>? env = null)
    {
        return Folder("SATISFACTORY_WORLD_DATA", env);
    }

    private static string Folder(string name, IDictionary<string, string?>? env)
    {
        var value = env is null ? Environment.GetEnvironmentVariable(name) : env.TryGetValue(name, out var v) ? v : null;
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new ConfigException($"Required setting {name} is not set.");
        }

        if (File.Exists(value))
        {
            throw new ConfigException($"{name} is a file, not a folder: {value}");
        }

        if (!Directory.Exists(value))
        {
            throw new ConfigException($"{name} does not exist: {value}");
        }

        return value;
    }
}
