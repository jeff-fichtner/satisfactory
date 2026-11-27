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
        var reader = new BuildablesReader(provider);
        LegReach = reader.MaxFeetLength();
        Buildables = BuildablesMapper.Map(reader.Read(), BuildableProblems, LegReach).ToDictionary(b => b.ClassName);
    }

    public double LegReach { get; }

    public WorldFile World { get; }

    public IReadOnlyDictionary<string, Buildable> Buildables { get; }

    public List<string> BuildableProblems { get; } = [];
}

/// <summary>
/// The current build's world against what the game shows (in the real-data suite, not the gate).
/// These values change only when a game update changes the map; a failure after an update says
/// which part to re-check.
/// </summary>
[Trait("Category", "Real")]
public sealed class RealGameTests(RealWorld real) : IClassFixture<RealWorld>
{
    private static readonly string[] EarlyMachines =
    [
        "Build_SmelterMk1_C", "Build_ConstructorMk1_C", "Build_AssemblerMk1_C", "Build_MinerMk1_C",
        "Build_StorageContainerMk1_C", "Build_GeneratorBiomass_Automated_C",
    ];

    private static readonly string[] EarlyLogisticsAndStructures =
    [
        "Build_ConveyorBeltMk1_C", "Build_ConveyorLiftMk1_C", "Build_ConveyorAttachmentSplitter_C",
        "Build_ConveyorAttachmentMerger_C", "Build_PowerPoleMk1_C", "Build_PowerLine_C",
        "Build_Foundation_8x4_01_C", "Build_Foundation_8x2_01_C", "Build_Foundation_8x1_01_C",
        "Build_Wall_8x4_01_C", "Build_Ramp_8x4_01_C",
    ];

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

    [Fact]
    public void EveryEarlyBuildableIsReadAndEveryEarlyMachineHasASolidBoxAndPlacedPorts()
    {
        Assert.All(EarlyMachines.Concat(EarlyLogisticsAndStructures), c => Assert.True(real.Buildables.ContainsKey(c), c));
        Assert.All(EarlyMachines, c =>
        {
            var buildable = real.Buildables[c];
            Assert.Contains(buildable.Clearance, b => b.Kind == "solid");
            Assert.All(buildable.Components.Where(p => p.Kind is "port" or "power"), p => Assert.NotNull(p.Position));
        });
    }

    [Fact]
    public void TheSmeltersPortsAndTheMinersOutputAreWhereBeltsMeetThem()
    {
        var smelter = real.Buildables["Build_SmelterMk1_C"].Components.ToDictionary(p => p.Name);
        Assert.Equal(new Vec(0, -300, 100), smelter["Input0"].Position);
        Assert.Equal(new Vec(0, 200, 100), smelter["Output2"].Position);
        Assert.Equal(new Vec(220, -310, 480), smelter["PowerConnection"].Position);
        var miner = real.Buildables["Build_MinerMk1_C"].Components.Single(p => p.Name == "Output0");
        Assert.Equal(new Vec(0, 800, 100), miner.Position);
    }

    [Fact]
    public void FactoryLegsReachThreeMetresAndAMinersFeetAreTheOnesItsSaveObjectsRecord()
    {
        Assert.Equal(300, real.LegReach);
        var legs = real.Buildables["Build_MinerMk1_C"].Components.Single(p => p.Kind == "legs");
        Assert.Equal([1, 2, 4, 5], legs.Feet);
        Assert.Equal(300, legs.MaxLegLength);
    }

    [Fact]
    public void AnEightByFourFoundationIsEightMetresSquareAndFourHigh()
    {
        var box = Assert.Single(real.Buildables["Build_Foundation_8x4_01_C"].Clearance);
        Assert.Equal((new Vec(-400, -400, -200), new Vec(400, 400, 200)), (box.Min, box.Max));
    }

    [Fact]
    public void TheOnlyBuildableProblemsAreTheGamesOwnInvertedBoxes()
    {
        Assert.All(real.BuildableProblems, p => Assert.EndsWith(": a clearance box has its minimum above its maximum.", p));
    }
}
