using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using WorldData;

namespace WorldData.Tests;

/// <summary>The mapper on objects taken from the game files (fixtures/source.json, written by <c>world-data fixture</c>).</summary>
public sealed class MapperOnGameDataTests
{
    private static readonly WorldFile World = WorldMapper.Map(Fixture.Source(), 520140, "1.2.5.1", DateTimeOffset.UnixEpoch);

    private static string Id(string name)
    {
        return WorldMapper.LevelPrefix + name;
    }

    [Fact]
    public void ANodeWithPurityKeepsIt()
    {
        var node = World.Nodes.Single(n => n.Id == Id("BP_ResourceNode12_91"));
        Assert.Equal(("node", "Desc_OreIron_C", "impure"), (node.Kind, node.Resource, node.Purity));
        Assert.NotNull(node.Position);
    }

    [Fact]
    public void ANodeWithoutPurityIsNormal()
    {
        var node = World.Nodes.Single(n => n.Id == Id("BP_ResourceNode105_2463"));
        Assert.Equal(("Desc_OreIron_C", "normal"), (node.Resource, node.Purity));
    }

    [Fact]
    public void AGeyserTakesItsResourceFromItsClassDefault()
    {
        var geyser = World.Nodes.Single(n => n.Id == Id("BP_ResourceNodeGeyser10_3650"));
        Assert.Equal(("geyser", "Desc_Geyser_C", "impure"), (geyser.Kind, geyser.Resource, geyser.Purity));
        Assert.Equal(new Vec(49337, -54670, 5773), geyser.Position);
    }

    [Fact]
    public void AWellSatelliteNamesItsCoreAndTheCoreHasNoPurity()
    {
        var satellite = World.Nodes.Single(n => n.Id == Id("BP_FrackingSatellite10"));
        Assert.Equal(("well satellite", "Desc_NitrogenGas_C", "pure"), (satellite.Kind, satellite.Resource, satellite.Purity));
        Assert.Equal(Id("BP_FrackingCore2"), satellite.Core);
        var core = World.Nodes.Single(n => n.Id == satellite.Core);
        Assert.Equal("well core", core.Kind);
        Assert.Null(core.Purity);
    }

    [Fact]
    public void CollectiblesTakeTheirKindFromTheirClass()
    {
        var kinds = World.Collectibles.Select(c => c.Kind).Order().ToList();
        Assert.Equal(["mercer sphere", "power slug blue", "power slug purple", "power slug yellow", "somersloop"], kinds);
        Assert.All(World.Collectibles, c => Assert.NotNull(c.Position));
    }

    [Fact]
    public void APickupIsListedWithItsPosition()
    {
        var pickup = Assert.Single(World.Pickups);
        Assert.Equal(Id("FGItemPickup_Spawnable114"), pickup.Id);
        Assert.NotNull(pickup.Position);
    }

    [Fact]
    public void ACrashSiteHasItsHardDriveItemCostAndLootFromPodDebrisAndPieces()
    {
        var site = World.CrashSites.Single(s => s.Id == Id("BP_DropPod14_389"));
        Assert.True(site.HardDrive);
        Assert.Equal(new Vec(-43144, 145820, 7472), site.Position);
        Assert.Equal("items", site.OpenRequirement.Kind);
        Assert.Equal(new ItemCount("Desc_ModularFrame_C", 5), Assert.Single(site.OpenRequirement.Items!));
        Assert.Equal(("DPLT_DropPod", site.Id), (site.Loot[0].Pool, site.Loot[0].Id));
        Assert.Equal("DPLT_CrashSiteDebris", site.Loot[1].Pool);
        Assert.True(site.Loot.Count > 2, "the debris pieces add pools of their own");
        var first = site.Loot[0].Bundles![0];
        Assert.Equal(35, first.Weight);
        Assert.Equal(new ItemCount("Desc_IronRod_C", 12), first.Items[0]);
    }

    [Fact]
    public void APowerCostCarriesItsMegawatts()
    {
        var site = World.CrashSites.Single(s => s.Id == Id("BP_DropPod1_0"));
        Assert.Equal(("power", 120.0), (site.OpenRequirement.Kind, site.OpenRequirement.PowerMW));
    }

    [Fact]
    public void APodWithoutACostNeedsNothing()
    {
        var site = World.CrashSites.Single(s => s.Id == Id("BP_DropPod1"));
        Assert.Equal("none", site.OpenRequirement.Kind);
    }

    [Fact]
    public void ShipWreckageAtACrashSiteHasItsOwnPool()
    {
        var site = World.CrashSites.Single(s => s.Id == Id("BP_DropPod21_2"));
        Assert.Contains(site.Loot, l => l.Pool == "DPLT_Ship");
    }

    [Fact]
    public void ADanglingDebrisLinkIsTheOnlyProblemAndThePodStaysListed()
    {
        var problem = Assert.Single(World.Problems);
        Assert.Contains("BP_DropPod2:", problem);
        var site = World.CrashSites.Single(s => s.Id == Id("BP_DropPod2"));
        Assert.Equal("DPLT_DropPod", Assert.Single(site.Loot).Pool);
    }

    [Fact]
    public void PhasesAreInOrderWithTheirCosts()
    {
        Assert.Equal(Enumerable.Range(0, 8), World.Phases.Select(p => p.Phase));
        var phase1 = World.Phases[1];
        Assert.Equal(("GP_Project_Assembly_Phase_1", 4), (phase1.Id, phase1.LastTier));
        Assert.Equal(new ItemCount("Desc_SpaceElevatorPart_1_C", 50), Assert.Single(phase1.Items));
        Assert.Empty(World.Phases[0].Items);
    }

    [Fact]
    public void TheSameSourceGivesTheSameFile()
    {
        var again = WorldMapper.Map(Fixture.Source(), 520140, "1.2.5.1", DateTimeOffset.UnixEpoch);
        Assert.Equal(WorldWriter.Serialize(World), WorldWriter.Serialize(again));
    }
}

/// <summary>The mapper's rules on hand-built objects.</summary>
public sealed class MapperRuleTests
{
    private static readonly WorldSource Empty = new([], new Dictionary<string, string>(), new Dictionary<string, JObject>(), []);

    private static ActorSource Actor(string className, string name, string properties, string? root = """{"RelativeLocation":{"X":1,"Y":2,"Z":3}}""", bool attached = false)
    {
        return new ActorSource(
            className,
            name,
            [JObject.Parse(properties)],
            root is null ? [] : [JObject.Parse(root)],
            attached);
    }

    private static WorldFile Map(WorldSource source)
    {
        return WorldMapper.Map(source, 1, "test", DateTimeOffset.UnixEpoch);
    }

    [Fact]
    public void APropertyMissingOnTheObjectComesFromItsTemplate()
    {
        var node = new ActorSource(
            "BP_ResourceNode_C",
            "N",
            [JObject.Parse("{}"), JObject.Parse("""{"mResourceClass":{"ObjectName":"BlueprintGeneratedClass'Desc_Coal_C'"}}""")],
            [JObject.Parse("""{"RelativeLocation":{"X":1,"Y":2,"Z":3}}""")],
            false);
        var world = Map(Empty with { Actors = [node] });
        Assert.Equal("Desc_Coal_C", Assert.Single(world.Nodes).Resource);
    }

    [Fact]
    public void AnUnknownPurityIsReported()
    {
        var world = Map(Empty with { Actors = [Actor("BP_ResourceNode_C", "N", """{"mResourceClass":{"ObjectName":"X'Desc_Coal_C'"},"mPurity":"RP_Glowing"}""")] });
        Assert.Equal("unknown", Assert.Single(world.Nodes).Purity);
        Assert.Contains("unknown purity RP_Glowing", Assert.Single(world.Problems));
    }

    [Fact]
    public void AnAttachedRootHasNoPosition()
    {
        var world = Map(Empty with { Actors = [Actor("BP_WAT1_C", "S", "{}", attached: true)] });
        Assert.Null(Assert.Single(world.Collectibles).Position);
        Assert.Contains("attached", Assert.Single(world.Problems));
    }

    [Fact]
    public void AMissingLocationIsReported()
    {
        var world = Map(Empty with { Actors = [Actor("BP_WAT2_C", "M", "{}", root: null)] });
        Assert.Null(Assert.Single(world.Collectibles).Position);
        Assert.Contains("no location", Assert.Single(world.Problems));
    }

    [Fact]
    public void ANameSeenTwiceIsReportedAndCountedOnce()
    {
        var world = Map(Empty with { Actors = [Actor("BP_WAT1_C", "S", "{}"), Actor("BP_WAT1_C", "S", "{}")] });
        Assert.Single(world.Collectibles);
        Assert.Contains("more than once", Assert.Single(world.Problems));
    }

    [Fact]
    public void AnOmittedWeightIsOneAndAnOmittedAmountIsZero()
    {
        var pool = JObject.Parse("""{"Entries":[{"DismantleRefunds":[{"ItemClass":{"ObjectName":"X'Desc_Wire_C'"}}]},{"DismantleRefunds":[],"Weight":3}]}""");
        var source = Empty with
        {
            Actors = [Actor("BP_DropPod_C", "P", "{}")],
            PoolByClass = new Dictionary<string, string> { ["BP_DropPod_C"] = "DPLT_DropPod" },
            Pools = new Dictionary<string, JObject> { ["DPLT_DropPod"] = pool },
        };
        var bundles = Assert.Single(Assert.Single(Map(source).CrashSites).Loot).Bundles!;
        Assert.Equal(1, bundles[0].Weight);
        Assert.Equal(new ItemCount("Desc_Wire_C", 0), Assert.Single(bundles[0].Items));
        Assert.Equal(3, bundles[1].Weight);
    }

    [Fact]
    public void APoolThatCouldNotBeReadIsKeptAsUnknown()
    {
        var source = Empty with
        {
            Actors = [Actor("BP_DropPod_C", "P", "{}")],
            PoolByClass = new Dictionary<string, string> { ["BP_DropPod_C"] = "DPLT_DropPod" },
        };
        var world = Map(source);
        var loot = Assert.Single(Assert.Single(world.CrashSites).Loot);
        Assert.Equal(("DPLT_DropPod", null), (loot.Pool, loot.Bundles));
        Assert.Contains("could not be read", Assert.Single(world.Problems));
    }

    [Fact]
    public void AnUnknownCostTypeIsReported()
    {
        var world = Map(Empty with { Actors = [Actor("BP_DropPod_C", "P", """{"mUnlockCost":{"CostType":"EFGDropPodUnlockCostType::Favour"}}""")] });
        Assert.Equal("unknown", Assert.Single(world.CrashSites).OpenRequirement.Kind);
        Assert.Contains("unknown cost type", Assert.Single(world.Problems));
    }

    [Fact]
    public void APodWhoseRewardIsNotAHardDriveSaysSo()
    {
        var world = Map(Empty with { Actors = [Actor("BP_DropPod_C", "P", """{"mUnlockRewardClass":{"ObjectName":"X'Desc_Leaves_C'"}}""")] });
        Assert.False(Assert.Single(world.CrashSites).HardDrive);
    }

    [Fact]
    public void ReferencesAreReadFromTheirQuotedNames()
    {
        Assert.Equal("Desc_LiquidOil_C", WorldMapper.ClassName(JObject.Parse("""{"ObjectName":"BlueprintGeneratedClass'Desc_LiquidOil_C'"}""")));
        Assert.Equal("Persistent_Level:PersistentLevel.BP_FrackingCore2", WorldMapper.ObjectId(JObject.Parse("""{"ObjectName":"BP_FrackingCore_C'Persistent_Level:PersistentLevel.BP_FrackingCore2'"}""")));
        Assert.Equal("Persistent_Level:PersistentLevel.BP_CrashSiteDebris_61", WorldMapper.SoftObjectId(JObject.Parse("""{"AssetPathName":"/Game/x.Persistent_Level","SubPathString":"PersistentLevel.BP_CrashSiteDebris_61"}""")));
        Assert.Null(WorldMapper.SoftObjectId(JObject.Parse("""{"AssetPathName":"None","SubPathString":""}""")));
    }
}

internal static class Fixture
{
    public static WorldSource Source()
    {
        var text = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixtures", "source.json"));
        return JsonConvert.DeserializeObject<WorldSource>(text)
            ?? throw new InvalidDataException("fixtures/source.json is empty.");
    }
}
