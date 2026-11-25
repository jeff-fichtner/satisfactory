using System.Buffers.Binary;
using System.Text;
using CUE4Parse.MappingsProvider.Usmap;

namespace WorldData;

/// <summary>Where a walk of a usmap stopped, and why.</summary>
public sealed record UsmapFailure(int Offset, string Context, string Reason);

/// <summary>The result of walking a usmap's body under one reading of optional properties.</summary>
public sealed record UsmapWalk(
    int NameCount,
    int EnumCount,
    int StructCount,
    int StructsRead,
    UsmapFailure? Failure,
    IReadOnlyList<string> OptionalUses);

/// <summary>
/// Reads the type map (usmap) the game ships in CommunityResources. The shipped file writes an
/// optional property's type as a single byte with no inner type after it, while CUE4Parse's reader
/// expects the inner type to follow. This reader walks the file under either reading, and writes a
/// copy in which each optional property carries CUE4Parse's "unknown" inner type, which CUE4Parse
/// then reads unchanged. A value of an optional property stays unreadable either way; the game's
/// own classes have none (only engine and editor classes do).
/// </summary>
public static class Usmap
{
    private const ushort Magic = 0x30C4;
    private const byte OptionalType = (byte)EPropertyType.OptionalProperty;
    private const byte UnknownType = 0xFF;

    /// <summary>Walks the body twice: as CUE4Parse reads it, and with optional properties carrying no inner type.</summary>
    public static (UsmapWalk AsCue4Parse, UsmapWalk AsShipped) Diagnose(byte[] usmap)
    {
        var layout = ReadHeader(usmap);
        var asCue4Parse = new BodyWalker(usmap, layout, optionalHasInner: true, output: null).Walk();
        var asShipped = new BodyWalker(usmap, layout, optionalHasInner: false, output: null).Walk();
        return (asCue4Parse, asShipped);
    }

    /// <summary>A copy of the shipped usmap that CUE4Parse reads. Throws when the shipped file cannot be walked.</summary>
    public static byte[] ToCue4Parse(byte[] usmap)
    {
        var layout = ReadHeader(usmap);
        using var body = new MemoryStream();
        var walk = new BodyWalker(usmap, layout, optionalHasInner: false, output: body).Walk();
        if (walk.Failure is { } failure)
        {
            throw new InvalidDataException(
                $"The usmap cannot be read at byte {failure.Offset} ({failure.Context}): {failure.Reason}.");
        }

        using var result = new MemoryStream();
        result.Write(usmap, 0, layout.CompressionOffset);
        var sizes = new byte[9];
        sizes[0] = 0; // no compression
        BinaryPrimitives.WriteUInt32LittleEndian(sizes.AsSpan(1), (uint)body.Length);
        BinaryPrimitives.WriteUInt32LittleEndian(sizes.AsSpan(5), (uint)body.Length);
        result.Write(sizes);
        body.Position = 0;
        body.CopyTo(result);
        return result.ToArray();
    }

    internal sealed record Layout(EUsmapVersion Version, int CompressionOffset, int BodyOffset, int BodyLength);

    private static Layout ReadHeader(byte[] usmap)
    {
        var at = 0;
        if (usmap.Length < 3 || BinaryPrimitives.ReadUInt16LittleEndian(usmap) != Magic)
        {
            throw new InvalidDataException("The file is not a usmap (wrong magic number).");
        }

        at += 2;
        var version = (EUsmapVersion)usmap[at++];
        if (version >= EUsmapVersion.EngineVersioning)
        {
            throw new InvalidDataException(
                $"The usmap is version {(byte)version}; this reader handles versions up to {(byte)EUsmapVersion.ExplicitEnumValues}.");
        }

        if (version >= EUsmapVersion.PackageVersioning)
        {
            var hasVersioning = BinaryPrimitives.ReadInt32LittleEndian(usmap.AsSpan(at)) != 0;
            at += 4;
            if (hasVersioning)
            {
                at += 8; // UE4 and UE5 package file versions
                var customVersions = BinaryPrimitives.ReadInt32LittleEndian(usmap.AsSpan(at));
                at += 4 + customVersions * 20; // each: a 16-byte GUID and a 4-byte version
                at += 4; // net changelist
            }
        }

        var compressionOffset = at;
        var compression = usmap[at++];
        var compressedSize = BinaryPrimitives.ReadUInt32LittleEndian(usmap.AsSpan(at));
        at += 4;
        var size = BinaryPrimitives.ReadUInt32LittleEndian(usmap.AsSpan(at));
        at += 4;
        if (compression != 0 || compressedSize != size)
        {
            throw new InvalidDataException(
                $"The usmap body is compressed (method {compression}); this reader handles uncompressed usmaps, which is what the game ships.");
        }

        if (at + size > usmap.Length)
        {
            throw new InvalidDataException("The usmap is shorter than its header says.");
        }

        return new Layout(version, compressionOffset, at, (int)size);
    }

    private sealed class FormatException(int offset, string context, string reason) : Exception(reason)
    {
        public int Offset { get; } = offset;
        public string Context { get; } = context;
    }

    /// <summary>Walks the body, optionally copying it to <c>output</c> with optional properties given an inner type.</summary>
    private sealed class BodyWalker(byte[] data, Layout layout, bool optionalHasInner, Stream? output)
    {
        private readonly List<string> names = [];
        private readonly List<string> optionalUses = [];
        private int pos = layout.BodyOffset;
        private readonly int end = layout.BodyOffset + layout.BodyLength;

        public UsmapWalk Walk()
        {
            int enumCount = 0, structCount = 0, structsRead = 0;
            try
            {
                var nameCount = (int)U32("name count");
                for (var i = 0; i < nameCount; i++)
                {
                    var length = layout.Version >= EUsmapVersion.LongFName ? U16("name length") : U8("name length");
                    names.Add(Encoding.UTF8.GetString(Bytes(length, "name")));
                }

                enumCount = (int)U32("enum count");
                for (var i = 0; i < enumCount; i++)
                {
                    var enumName = Name("enum name");
                    var valueCount = layout.Version >= EUsmapVersion.LargeEnums ? U16("enum size") : U8("enum size");
                    for (var j = 0; j < valueCount; j++)
                    {
                        if (layout.Version >= EUsmapVersion.ExplicitEnumValues)
                        {
                            Bytes(8, $"enum {enumName} value {j}");
                        }

                        Name($"enum {enumName} entry {j}");
                    }
                }

                structCount = (int)U32("struct count");
                for (var i = 0; i < structCount; i++)
                {
                    var structName = Name("struct name") ?? "?";
                    Name($"struct {structName} super");
                    U16($"struct {structName} property count");
                    var serializable = U16($"struct {structName} serializable property count");
                    for (var p = 0; p < serializable; p++)
                    {
                        var context = $"struct {structName} property {p}";
                        U16(context);
                        U8(context);
                        var propertyName = Name(context) ?? "?";
                        PropertyType($"{context} ({propertyName})");
                    }

                    structsRead++;
                }

                // What follows the structs (extensions) is copied unchanged; CUE4Parse does not read it.
                Bytes(end - pos, "extensions");
                return new UsmapWalk(names.Count, enumCount, structCount, structsRead, null, optionalUses);
            }
            catch (FormatException e)
            {
                return new UsmapWalk(
                    names.Count,
                    enumCount,
                    structCount,
                    structsRead,
                    new UsmapFailure(e.Offset, e.Context, e.Message),
                    optionalUses);
            }
        }

        private void PropertyType(string context)
        {
            var at = pos;
            var type = U8(context);
            if (type != UnknownType && !Enum.IsDefined((EPropertyType)type))
            {
                throw new FormatException(at, context, $"unknown property type {type}");
            }

            switch ((EPropertyType)type)
            {
                case EPropertyType.EnumProperty:
                    PropertyType(context);
                    Name(context);
                    break;
                case EPropertyType.StructProperty:
                    Name(context);
                    break;
                case EPropertyType.SetProperty:
                case EPropertyType.ArrayProperty:
                    PropertyType(context);
                    break;
                case EPropertyType.OptionalProperty:
                    optionalUses.Add(context);
                    if (optionalHasInner)
                    {
                        PropertyType(context);
                    }
                    else
                    {
                        output?.WriteByte(UnknownType);
                    }

                    break;
                case EPropertyType.MapProperty:
                    PropertyType(context);
                    PropertyType(context);
                    break;
            }
        }

        private string? Name(string context)
        {
            var at = pos;
            var index = BinaryPrimitives.ReadInt32LittleEndian(Bytes(4, context));
            if (index == -1)
            {
                return null;
            }

            if (index < 0 || index >= names.Count)
            {
                throw new FormatException(at, context, $"name index {index} is outside the {names.Count} names");
            }

            return names[index];
        }

        private byte U8(string context)
        {
            return Bytes(1, context)[0];
        }

        private ushort U16(string context)
        {
            return BinaryPrimitives.ReadUInt16LittleEndian(Bytes(2, context));
        }

        private uint U32(string context)
        {
            return BinaryPrimitives.ReadUInt32LittleEndian(Bytes(4, context));
        }

        private ReadOnlySpan<byte> Bytes(int count, string context)
        {
            if (count < 0 || pos + count > end)
            {
                throw new FormatException(pos, context, "the file ends before this part does");
            }

            var span = data.AsSpan(pos, count);
            output?.Write(span);
            pos += count;
            return span;
        }
    }
}
