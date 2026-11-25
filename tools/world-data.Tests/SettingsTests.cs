using WorldData;

namespace WorldData.Tests;

public sealed class ConfigTests : IDisposable
{
    private readonly string folder = Directory.CreateTempSubdirectory("world-data-config").FullName;

    public void Dispose()
    {
        Directory.Delete(folder, recursive: true);
    }

    [Fact]
    public void AFolderThatExistsIsReturned()
    {
        Assert.Equal(folder, Config.Install(new Dictionary<string, string?> { ["SATISFACTORY_INSTALL"] = folder }));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void AMissingOrBlankSettingNamesItself(string? value)
    {
        var env = new Dictionary<string, string?>();
        if (value is not null)
        {
            env["SATISFACTORY_WORLD_DATA"] = value;
        }

        var error = Assert.Throws<ConfigException>(() => Config.WorldData(env));
        Assert.Equal("Required setting SATISFACTORY_WORLD_DATA is not set.", error.Message);
    }

    [Fact]
    public void AFolderThatDoesNotExistIsRefused()
    {
        var missing = Path.Combine(folder, "missing");
        var error = Assert.Throws<ConfigException>(() => Config.Install(new Dictionary<string, string?> { ["SATISFACTORY_INSTALL"] = missing }));
        Assert.Equal($"SATISFACTORY_INSTALL does not exist: {missing}", error.Message);
    }

    [Fact]
    public void AFileIsRefused()
    {
        var file = Path.Combine(folder, "file.txt");
        File.WriteAllText(file, "");
        var error = Assert.Throws<ConfigException>(() => Config.Install(new Dictionary<string, string?> { ["SATISFACTORY_INSTALL"] = file }));
        Assert.Contains("is a file, not a folder", error.Message);
    }
}

public sealed class GameBuildTests : IDisposable
{
    private readonly string install = Directory.CreateTempSubdirectory("world-data-install").FullName;

    private string Binaries => Directory.CreateDirectory(Path.Combine(install, "Engine", "Binaries", "Win64")).FullName;

    public void Dispose()
    {
        Directory.Delete(install, recursive: true);
    }

    [Fact]
    public void TheVersionFileGivesTheChangelistAndGameVersion()
    {
        File.WriteAllText(Path.Combine(Binaries, "FactoryGameSteam-Win64-Shipping.version"), """{"Changelist": 520140, "GameVersion": "1.2.5.1"}""");
        Assert.Equal(new GameBuild(520140, "1.2.5.1"), GameBuild.Read(install));
    }

    [Fact]
    public void NoVersionFileIsRefused()
    {
        _ = Binaries;
        Assert.Contains("found 0", Assert.Throws<InvalidDataException>(() => GameBuild.Read(install)).Message);
    }

    [Fact]
    public void TwoVersionFilesAreRefused()
    {
        File.WriteAllText(Path.Combine(Binaries, "A-Win64-Shipping.version"), "{}");
        File.WriteAllText(Path.Combine(Binaries, "B-Win64-Shipping.version"), "{}");
        Assert.Contains("found 2", Assert.Throws<InvalidDataException>(() => GameBuild.Read(install)).Message);
    }
}

public sealed class PoolPathsTests
{
    [Fact]
    public void EachClassMapsToItsPool()
    {
        const string ini = """
            [/Script/FactoryGame.FGDropPodSettings]
            mDropPodRefundsPool=(("/Game/FactoryGame/World/Benefit/DropPod/BP_DropPod.BP_DropPod_C", "/Game/FactoryGame/World/Benefit/DropPod/Settings/DPLT_DropPod.DPLT_DropPod"),("/Game/FactoryGame/World/Benefit/DropPod/BP_Ship.BP_Ship_C", "/Game/FactoryGame/World/Benefit/DropPod/Settings/DPLT_Ship.DPLT_Ship"))
            """;
        var pools = MapReader.PoolPaths(ini);
        Assert.Equal(2, pools.Count);
        Assert.Equal("/Game/FactoryGame/World/Benefit/DropPod/Settings/DPLT_Ship.DPLT_Ship", pools["BP_Ship_C"]);
    }

    [Fact]
    public void AnIniWithoutPoolsIsRefused()
    {
        Assert.Contains("mDropPodRefundsPool", Assert.Throws<InvalidDataException>(() => MapReader.PoolPaths("[x]\na=b")).Message);
    }
}

public sealed class WorldWriterTests : IDisposable
{
    private readonly string folder = Directory.CreateTempSubdirectory("world-data-out").FullName;

    public void Dispose()
    {
        Directory.Delete(folder, recursive: true);
    }

    [Fact]
    public void TheFileIsNamedByBuildAndNothingIsLeftBeside()
    {
        var world = new WorldFile(42, "1.0", DateTimeOffset.UnixEpoch, [], [], [], [], [new WorldPhase(1, "GP_1", 4, [new ItemCount("Desc_X_C", 5)])], []);
        var path = WorldWriter.Write(folder, world);
        Assert.Equal(Path.Combine(folder, "world-42.json"), path);
        Assert.Equal(["world-42.json"], Directory.GetFiles(folder).Select(Path.GetFileName));
        Assert.Contains("\"lastTier\": 4", File.ReadAllText(path));
    }
}
