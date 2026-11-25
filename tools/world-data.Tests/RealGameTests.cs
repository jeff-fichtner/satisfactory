using System.Text;
using WorldData;

namespace WorldData.Tests;

/// <summary>Reads the game once, from <c>SATISFACTORY_INSTALL</c>, for the real-data tests.</summary>
public sealed class RealWorld
{
    public RealWorld()
    {
        var install = Config.Install();
        var build = GameBuild.Read(install);
        var provider = GameFiles.Open(install);
        var ini = Encoding.UTF8.GetString(provider.SaveAsset("FactoryGame/Config/DefaultGame.ini"));
        World = WorldMapper.Map(new MapReader(provider, ini).Read(), build.Changelist, build.GameVersion, DateTimeOffset.UtcNow);
    }

    public WorldFile World { get; }
}

/// <summary>
/// The current build's world against what the game shows (in the real-data suite, not the gate).
/// These values change only when a game update changes the map; a failure after an update says
/// which part to re-check.
/// </summary>
[Trait("Category", "Real")]
public sealed class RealGameTests(RealWorld real) : IClassFixture<RealWorld>
{
    private WorldFile World => real.World;

    [Fact]
    public void TheMapHoldsTheGamesCounts()
    {
        Assert.Equal(118, World.CrashSites.Count);
        Assert.Equal(459, World.Nodes.Count(n => n.Kind == "node"));
        var kinds = World.Collectibles.GroupBy(c => c.Kind).ToDictionary(g => g.Key, g => g.Count());
        Assert.Equal(106, kinds["somersloop"]);
        Assert.Equal(298, kinds["mercer sphere"]);
        Assert.Equal((596, 389, 257), (kinds["power slug blue"], kinds["power slug yellow"], kinds["power slug purple"]));
    }

    [Fact]
    public void IronNodesSplitByPurityAsInTheGame()
    {
        var iron = World.Nodes.Where(n => n.Kind == "node" && n.Resource == "Desc_OreIron_C").GroupBy(n => n.Purity).ToDictionary(g => g.Key!, g => g.Count());
        Assert.Equal((39, 42, 46), (iron["impure"], iron["normal"], iron["pure"]));
    }

    [Fact]
    public void AKnownCrashSiteNeedsFiveModularFrames()
    {
        var site = World.CrashSites.Single(s => s.Id == WorldMapper.LevelPrefix + "BP_DropPod14_389");
        Assert.Equal(new ItemCount("Desc_ModularFrame_C", 5), Assert.Single(site.OpenRequirement.Items!));
        Assert.True(site.HardDrive);
    }

    [Fact]
    public void PhaseOneCostsFiftySmartPlating()
    {
        Assert.Equal(new ItemCount("Desc_SpaceElevatorPart_1_C", 50), Assert.Single(World.Phases.Single(p => p.Phase == 1).Items));
    }

    [Fact]
    public void EveryObjectHasAPositionAndTheOnlyProblemIsTheGamesOwn()
    {
        Assert.All(World.Nodes, n => Assert.NotNull(n.Position));
        Assert.All(World.CrashSites, s => Assert.NotNull(s.Position));
        Assert.All(World.Collectibles, c => Assert.NotNull(c.Position));
        Assert.Contains("BP_DropPod2: linked debris", Assert.Single(World.Problems));
    }
}
