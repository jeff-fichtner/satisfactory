using CUE4Parse.FileProvider;
using CUE4Parse.MappingsProvider.Usmap;
using CUE4Parse.UE4.Versions;

namespace WorldData;

/// <summary>Opens the game's paks with CUE4Parse, using the usmap the game ships.</summary>
public static class GameFiles
{
    public const string MapFolder = "FactoryGame/Content/FactoryGame/Map/GameLevel01/";

    public static string UsmapPath(string install)
    {
        return Path.Combine(install, "CommunityResources", "FactoryGame.usmap");
    }

    /// <summary>
    /// Mounts the install's paks. The game is built on Unreal Engine 5.6 (the usmap's UE5 file
    /// version is 1017), and its paks need no key.
    /// </summary>
    public static DefaultFileProvider Open(string install)
    {
        var usmap = UsmapPath(install);
        if (!File.Exists(usmap))
        {
            throw new InvalidDataException($"The install has no usmap at {usmap}.");
        }

        var paks = Path.Combine(install, "FactoryGame", "Content", "Paks");
        if (!Directory.Exists(paks))
        {
            throw new InvalidDataException($"The install has no paks folder at {paks}.");
        }

        var provider = new DefaultFileProvider(
            paks,
            SearchOption.TopDirectoryOnly,
            new VersionContainer(EGame.GAME_UE5_6),
            StringComparer.OrdinalIgnoreCase);
        provider.MappingsContainer = new BytesUsmapProvider(Usmap.ToCue4Parse(File.ReadAllBytes(usmap)));
        provider.Initialize();
        provider.Mount();
        return provider;
    }

    /// <summary>A CUE4Parse type mappings provider loaded from bytes in memory.</summary>
    private sealed class BytesUsmapProvider : UsmapTypeMappingsProvider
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
}
