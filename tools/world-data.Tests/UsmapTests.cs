using System.Text;
using CUE4Parse.MappingsProvider.Usmap;
using WorldData;

namespace WorldData.Tests;

/// <summary>The usmap reader on a small usmap built here: one struct with an optional property, then an int.</summary>
public sealed class UsmapTests
{
    private const byte OptionalType = 28;
    private const byte IntType = 2;

    /// <summary>A version-1 usmap without versioning info, written the way the game writes optional properties.</summary>
    private static byte[] Build(byte version = 1, byte compression = 0, ushort magic = 0x30C4)
    {
        var body = new MemoryStream();
        var w = new BinaryWriter(body);
        string[] names = ["S", "A", "B"];
        w.Write((uint)names.Length);
        foreach (var name in names)
        {
            w.Write((byte)name.Length);
            w.Write(Encoding.UTF8.GetBytes(name));
        }

        w.Write(0u); // enums
        w.Write(1u); // structs
        w.Write(0); // name S
        w.Write(-1); // no super
        w.Write((ushort)2);
        w.Write((ushort)2);
        w.Write((ushort)0);
        w.Write((byte)1);
        w.Write(1); // name A
        w.Write(OptionalType); // no inner type follows, as in the game's usmap
        w.Write((ushort)1);
        w.Write((byte)1);
        w.Write(2); // name B
        w.Write(IntType);
        w.Write(Encoding.ASCII.GetBytes("CEXT"));
        w.Flush();

        var file = new MemoryStream();
        var f = new BinaryWriter(file);
        f.Write(magic);
        f.Write(version);
        f.Write(0); // no versioning info
        f.Write(compression);
        f.Write((uint)body.Length);
        f.Write((uint)body.Length);
        f.Write(body.ToArray());
        f.Flush();
        return file.ToArray();
    }

    [Fact]
    public void ReadAsCue4ParseDoesTheWalkStopsAndReadAsShippedItCompletes()
    {
        var (asCue4Parse, asShipped) = Usmap.Diagnose(Build());
        Assert.NotNull(asCue4Parse.Failure);
        Assert.Null(asShipped.Failure);
        Assert.Equal((1, 1), (asShipped.StructsRead, asShipped.StructCount));
        Assert.Equal("struct S property 0 (A)", Assert.Single(asShipped.OptionalUses));
    }

    [Fact]
    public void TheCopyLoadsInCue4ParseWithEveryProperty()
    {
        var parser = new UsmapParser(Usmap.ToCue4Parse(Build()));
        var s = parser.Mappings!.Types["S"];
        Assert.Equal("OptionalProperty", s.Properties[0].MappingType.Type);
        Assert.Equal("IntProperty", s.Properties[1].MappingType.Type);
        Assert.Equal("B", s.Properties[1].Name);
    }

    [Fact]
    public void ACompressedUsmapIsRefused()
    {
        var error = Assert.Throws<InvalidDataException>(() => Usmap.ToCue4Parse(Build(compression: 3)));
        Assert.Contains("compressed", error.Message);
    }

    [Fact]
    public void ANewerVersionIsRefused()
    {
        var error = Assert.Throws<InvalidDataException>(() => Usmap.ToCue4Parse(Build(version: 5)));
        Assert.Contains("version 5", error.Message);
    }

    [Fact]
    public void AFileThatIsNotAUsmapIsRefused()
    {
        var error = Assert.Throws<InvalidDataException>(() => Usmap.Diagnose(Build(magic: 0x1234)));
        Assert.Contains("not a usmap", error.Message);
    }
}
