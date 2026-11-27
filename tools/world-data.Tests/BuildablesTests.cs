using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using WorldData;

namespace WorldData.Tests;

/// <summary>
/// The buildables mapper on classes taken from the game files (fixtures/buildables-source.json,
/// written by <c>world-data fixture-buildables</c>). Positions are checked against the user's own
/// saves: the wire and belt ends the game wrote meet these parts at these places.
/// </summary>
public sealed class BuildablesOnGameDataTests
{
    private static readonly List<string> Problems = [];
    private static readonly Dictionary<string, Buildable> ByClass =
        BuildablesMapper.Map(BuildablesFixture.Sources(), Problems, BuildablesFixture.LegReach).ToDictionary(b => b.ClassName);

    private static BuildablePart Part(string className, string name)
    {
        return ByClass[className].Components.Single(c => c.Name == name);
    }

    [Fact]
    public void TheGameDataGivesNoProblems()
    {
        Assert.Empty(Problems);
    }

    [Fact]
    public void ASmeltersPortsSitWhereBeltsMeetThem()
    {
        var input = Part("Build_SmelterMk1_C", "Input0");
        Assert.Equal((new Vec(0, -300, 100), -90.0, "in"), (input.Position, input.Yaw, input.Direction));
        var output = Part("Build_SmelterMk1_C", "Output2");
        Assert.Equal((new Vec(0, 200, 100), 90.0, "out"), (output.Position, output.Yaw, output.Direction));
    }

    [Fact]
    public void APartAttachedToAnotherTakesItsParentsPlaceAndTurn()
    {
        // The smelter's power connection hangs from its mesh, which is turned half round and set 30 cm back.
        Assert.Equal(new Vec(220, -310, 480), Part("Build_SmelterMk1_C", "PowerConnection").Position);
        Assert.Equal(new Vec(210, -470, 687.17), Part("Build_ConstructorMk1_C", "PowerInput").Position);
    }

    [Fact]
    public void AMinersOutputIsEightMetresAhead()
    {
        var output = Part("Build_MinerMk1_C", "Output0");
        Assert.Equal((new Vec(0, 800, 100), "out"), (output.Position, output.Direction));
    }

    [Fact]
    public void ASplittersPortsFaceTheirFourSides()
    {
        var ports = ByClass["Build_ConveyorAttachmentSplitter_C"].Components.Where(c => c.Kind == "port").ToDictionary(c => c.Name);
        Assert.Equal((new Vec(-100, 0, 0), "in"), (ports["Input1"].Position, ports["Input1"].Direction));
        Assert.Equal(["out", "out", "out"], new[] { "Output1", "Output2", "Output3" }.Select(n => ports[n].Direction));
    }

    [Fact]
    public void InventoriesAndPowerInfoAreCarriedWithoutAPlace()
    {
        var parts = ByClass["Build_SmelterMk1_C"].Components;
        var unplaced = parts.Where(c => c.Kind is "inventory" or "power info").ToList();
        Assert.Equal(["InputInventory", "InventoryPotential", "OutputInventory", "PowerInfo"], unplaced.Select(c => c.Name));
        Assert.All(unplaced, c => Assert.True(c.Native && c.Position is null && c.Yaw is null));
    }

    [Fact]
    public void LegsCarryTheirFootNumbersAsSavesRecordThemAndTheGamesReach()
    {
        var miner = Part("Build_MinerMk1_C", "FGFactoryLegs");
        Assert.Equal([1, 2, 4, 5], miner.Feet);
        Assert.Equal(BuildablesFixture.LegReach, miner.MaxLegLength);
        Assert.Equal([1, 2, 3, 4], Part("Build_SmelterMk1_C", "FGFactoryLegs").Feet);
        Assert.Null(Part("Build_SmelterMk1_C", "Input0").Feet);
    }

    [Fact]
    public void PartsTheSaveDoesNotCarryAreLeftOut()
    {
        var names = ByClass["Build_SmelterMk1_C"].Components.Select(c => c.Name).ToList();
        Assert.DoesNotContain("BP_LadderComponent", names);
        Assert.DoesNotContain("FGColoredInstanceMeshProxy", names);
        Assert.DoesNotContain("RootComponent", names);
        Assert.Contains("FGFactoryLegs", names);
    }

    [Fact]
    public void ABeltsEndsArePlacedByItsShapeAndDirectedByNativeCode()
    {
        var ends = ByClass["Build_ConveyorBeltMk1_C"].Components;
        Assert.Equal(["ConveyorAny0", "ConveyorAny1"], ends.Select(c => c.Name));
        Assert.All(ends, c => Assert.True(c.Native && c.Position is null && c.Direction is null));
        Assert.Empty(ByClass["Build_ConveyorBeltMk1_C"].Clearance);
    }

    [Fact]
    public void APolesConnectionTakesFourWires()
    {
        var connection = Part("Build_PowerPoleMk1_C", "PowerConnection");
        Assert.Equal((new Vec(0, 0, 700), 4), (connection.Position, connection.MaxLinks));
    }

    [Fact]
    public void ClearanceBoxesAreMovedByTheirTransformAndKeepTheirKind()
    {
        var boxes = ByClass["Build_SmelterMk1_C"].Clearance;
        Assert.Equal(new ClearanceBox(new Vec(-250, -500, 0), new Vec(250, 500, 450), "solid"), boxes[0]);
        Assert.Equal(new ClearanceBox(new Vec(-250, -210, 450), new Vec(250, 500, 850), "solid"), boxes[1]);
        Assert.Equal(["soft", "soft"], boxes.Skip(2).Select(b => b.Kind));
    }

    [Fact]
    public void AFoundationIsEightMetresSquareAndFourHighAboutItsCentre()
    {
        Assert.Equal(
            new ClearanceBox(new Vec(-400, -400, -200), new Vec(400, 400, 200), "soft"),
            Assert.Single(ByClass["Build_Foundation_8x4_01_C"].Clearance));
        Assert.Empty(ByClass["Build_Foundation_8x4_01_C"].Components);
    }

    [Fact]
    public void AWallStandsOnItsOrigin()
    {
        Assert.Equal(
            new ClearanceBox(new Vec(-25, -400, 0), new Vec(25, 400, 400), "soft"),
            Assert.Single(ByClass["Build_Wall_8x4_01_C"].Clearance));
    }

    [Fact]
    public void BuildablesAreListedByClassName()
    {
        var names = BuildablesMapper.Map(BuildablesFixture.Sources(), [], BuildablesFixture.LegReach).Select(b => b.ClassName).ToList();
        Assert.Equal(names.Order(StringComparer.Ordinal), names);
    }
}

/// <summary>The mapper on sources edited to show what it does with data the game does not hold today.</summary>
public sealed class BuildablesMapperTests
{
    private static BuildableSource Smelter()
    {
        return BuildablesFixture.Sources().Single(s => s.ClassName == "Build_SmelterMk1_C");
    }

    /// <summary>The smelter with its legs' properties changed.</summary>
    private static BuildableSource SmelterWithLegs(Action<JObject> change)
    {
        var source = Smelter();
        return source with
        {
            Components = source.Components
                .Select(c =>
                {
                    if (c.Name != "FGFactoryLegs")
                    {
                        return c;
                    }

                    var own = (JObject)c.Properties[0].DeepClone();
                    change(own);
                    return c with { Properties = [own, .. c.Properties.Skip(1)] };
                })
                .ToList(),
        };
    }

    [Fact]
    public void LegsThatSetTheirOwnReachKeepIt()
    {
        var smelter = Assert.Single(BuildablesMapper.Map([SmelterWithLegs(p => p["mMaxLegLengthOverride"] = 150.0)], [], BuildablesFixture.LegReach));
        Assert.Equal(150, smelter.Components.Single(c => c.Name == "FGFactoryLegs").MaxLegLength);
    }

    [Fact]
    public void LegsThatNameNoSocketsHaveNoFeet()
    {
        var problems = new List<string>();
        var smelter = Assert.Single(BuildablesMapper.Map([SmelterWithLegs(p => p["mLegSocketNames"] = new JArray())], problems, BuildablesFixture.LegReach));
        Assert.Empty(problems);
        Assert.Equal([], smelter.Components.Single(c => c.Name == "FGFactoryLegs").Feet);
    }

    [Fact]
    public void ALegSocketWithoutAFootNumberIsAProblemAndTheLegsHaveNoFeet()
    {
        var problems = new List<string>();
        var smelter = Assert.Single(BuildablesMapper.Map(
            [SmelterWithLegs(p => p["mLegSocketNames"] = new JArray("foot_01", "foot"))], problems, BuildablesFixture.LegReach));
        Assert.Equal(["Build_SmelterMk1_C: leg socket \"foot\" has no foot number."], problems);
        Assert.Null(smelter.Components.Single(c => c.Name == "FGFactoryLegs").Feet);
    }

    [Fact]
    public void APartAttachedToAMissingComponentIsAProblemNamingTheClass()
    {
        var source = Smelter();
        var orphaned = source with
        {
            Components = source.Components.Where(c => c.Name != "FGColoredInstanceMeshProxy").ToList(),
        };
        var problems = new List<string>();
        var smelter = Assert.Single(BuildablesMapper.Map([orphaned], problems, BuildablesFixture.LegReach));
        Assert.Contains("Build_SmelterMk1_C: PowerConnection is attached to FGColoredInstanceMeshProxy, which the class does not have.", problems);
        Assert.Null(smelter.Components.Single(c => c.Name == "PowerConnection").Position);
    }

    [Fact]
    public void AClearanceBoxWithItsMinimumAboveItsMaximumIsAProblemAndLeftOut()
    {
        var source = Smelter();
        var defaults = (JObject)source.Defaults[0].DeepClone();
        var box = defaults["mClearanceData"]![0]!["ClearanceBox"]!;
        (box["Min"], box["Max"]) = (box["Max"]!.DeepClone(), box["Min"]!.DeepClone());
        var problems = new List<string>();
        var smelter = Assert.Single(BuildablesMapper.Map([source with { Defaults = [defaults] }], problems, BuildablesFixture.LegReach));
        Assert.Equal(["Build_SmelterMk1_C: a clearance box has its minimum above its maximum."], problems);
        Assert.Equal(3, smelter.Clearance.Count);
    }

    [Theory]
    [InlineData("FGFactoryConnectionComponent", "port")]
    [InlineData("FGPipeConnectionFactory", "pipe")]
    [InlineData("FGPowerConnectionComponent", "power")]
    [InlineData("FGInventoryComponentEquipment", "inventory")]
    [InlineData("FGPowerInfoComponent", "power info")]
    [InlineData("FGFactoryLegsComponent", "legs")]
    [InlineData("FGTrainPlatformConnection", "connection")]
    [InlineData("FGColoredInstanceMeshProxy", null)]
    public void ComponentClassesMapToTheKindOfPartTheyAre(string componentClass, string? kind)
    {
        Assert.Equal(kind, BuildablesMapper.KindOf(componentClass));
    }
}

internal static class BuildablesFixture
{
    /// <summary>The game's factory settings' leg reach (cm) at build 520140.</summary>
    public const double LegReach = 300;

    public static List<BuildableSource> Sources()
    {
        var text = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixtures", "buildables-source.json"));
        return JsonConvert.DeserializeObject<List<BuildableSource>>(text)
            ?? throw new InvalidDataException("fixtures/buildables-source.json is empty.");
    }
}
