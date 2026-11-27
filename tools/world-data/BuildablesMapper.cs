using Newtonsoft.Json.Linq;

namespace WorldData;

/// <summary>
/// Turns buildable classes as the game files hold them into the parts their save objects carry and
/// the space they take. A component's place is its own relative transform composed with each
/// component it is attached to, up to the building's root, as the game composes them.
/// </summary>
public static class BuildablesMapper
{
    private const double Rounding = 100;

    /// <param name="maxFeetLength">The game's factory settings' leg reach (cm), for legs that do not set their own.</param>
    public static IReadOnlyList<Buildable> Map(IEnumerable<BuildableSource> sources, List<string> problems, double maxFeetLength)
    {
        return sources
            .OrderBy(s => s.ClassName, StringComparer.Ordinal)
            .Select(s => MapOne(s, problems, maxFeetLength))
            .ToList();
    }

    private static Buildable MapOne(BuildableSource source, List<string> problems, double maxFeetLength)
    {
        var byName = source.Components
            .GroupBy(c => c.Name, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.Last(), StringComparer.Ordinal);
        var parts = new List<BuildablePart>();
        foreach (var component in source.Components.OrderBy(c => c.Name, StringComparer.Ordinal))
        {
            var kind = KindOf(component.ComponentClass);
            if (kind is null)
            {
                continue;
            }

            Vec? position = null;
            double? yaw = null;
            var placed = kind is not ("inventory" or "power info")
                && !(component.Native && WorldMapper.Find(component.Properties, "RelativeLocation") is null);
            if (placed)
            {
                if (PoseOf(component, byName, []) is { } pose)
                {
                    position = Round(pose.Location);
                    yaw = Math.Round(YawOf(pose.Rotation), 2);
                }
                else
                {
                    problems.Add($"{source.ClassName}: {component.Name} is attached to {component.Parent}, which the class does not have.");
                }
            }

            var part = new BuildablePart(
                component.Name,
                kind,
                component.ComponentClass,
                component.Native,
                position,
                yaw,
                kind == "port" ? DirectionOf(component) : null,
                kind == "power" ? WorldMapper.Find(component.Properties, "mMaxNumConnectionLinks")?.Value<int>() : null);
            if (kind == "legs")
            {
                var reach = WorldMapper.Find(component.Properties, "mMaxLegLengthOverride")?.Value<double>() ?? 0;
                part = part with
                {
                    Feet = FeetOf(source.ClassName, component, problems),
                    MaxLegLength = reach > 0 ? reach : maxFeetLength,
                };
            }

            parts.Add(part);
        }

        return new Buildable(source.ClassName, source.ClassPath, parts, Clearance(source, problems));
    }

    /// <summary>
    /// Foot numbers from the legs' socket names (<c>Foot_04</c> → 4); empty for legs that name no
    /// sockets (the game draws none), null with a problem when a socket's name has no number.
    /// </summary>
    private static List<int>? FeetOf(string className, ComponentSource legs, List<string> problems)
    {
        var sockets = WorldMapper.Find(legs.Properties, "mLegSocketNames")?.Values<string>().ToList() ?? [];
        var feet = new List<int>();
        foreach (var socket in sockets)
        {
            var digits = new string((socket ?? "").Reverse().TakeWhile(char.IsAsciiDigit).Reverse().ToArray());
            if (digits.Length == 0)
            {
                problems.Add($"{className}: leg socket \"{socket}\" has no foot number.");
                return null;
            }

            feet.Add(int.Parse(digits, System.Globalization.CultureInfo.InvariantCulture));
        }

        return feet;
    }

    /// <summary>The kind of part a component class is, or null for components the save does not carry.</summary>
    public static string? KindOf(string componentClass)
    {
        return componentClass switch
        {
            "FGFactoryConnectionComponent" => "port",
            "FGPowerInfoComponent" => "power info",
            "FGFactoryLegsComponent" => "legs",
            _ when componentClass.Contains("PipeConnection", StringComparison.Ordinal) => "pipe",
            _ when componentClass.Contains("PowerConnection", StringComparison.Ordinal)
                || componentClass.Contains("CircuitConnection", StringComparison.Ordinal) => "power",
            _ when componentClass.StartsWith("FGInventoryComponent", StringComparison.Ordinal) => "inventory",
            _ when componentClass.Contains("Connection", StringComparison.Ordinal) => "connection",
            _ => null,
        };
    }

    /// <summary>
    /// A port's direction. A construction-script port without one takes the component's default,
    /// input; native code sets the direction of native ports, so theirs is unknown here.
    /// </summary>
    private static string? DirectionOf(ComponentSource component)
    {
        var direction = WorldMapper.Find(component.Properties, "mDirection")?.ToString();
        return direction switch
        {
            null => component.Native ? null : "in",
            _ when direction.EndsWith("FCD_INPUT", StringComparison.Ordinal) => "in",
            _ when direction.EndsWith("FCD_OUTPUT", StringComparison.Ordinal) => "out",
            _ when direction.EndsWith("FCD_ANY", StringComparison.Ordinal) => "any",
            _ when direction.EndsWith("FCD_SNAP_ONLY", StringComparison.Ordinal) => "snap",
            _ => direction,
        };
    }

    private static List<ClearanceBox> Clearance(BuildableSource source, List<string> problems)
    {
        var boxes = new List<ClearanceBox>();
        foreach (var entry in WorldMapper.Find(source.Defaults, "mClearanceData")?.Children() ?? [])
        {
            var box = entry["ClearanceBox"];
            if (box?["IsValid"]?.Value<int>() == 0 || box?["Min"] is null || box["Max"] is null)
            {
                continue;
            }

            var min = VectorOf(box["Min"]);
            var max = VectorOf(box["Max"]);
            if (min.X > max.X || min.Y > max.Y || min.Z > max.Z)
            {
                problems.Add($"{source.ClassName}: a clearance box has its minimum above its maximum.");
                continue;
            }

            var transform = entry["RelativeTransform"];
            var pose = new Pose(
                VectorOf(transform?["Translation"]),
                transform?["Rotation"] is { } q ? new Quat(D(q["X"]), D(q["Y"]), D(q["Z"]), D(q["W"], 1)) : Quat.Identity,
                transform?["Scale3D"] is { } s ? new Vector(D(s["X"], 1), D(s["Y"], 1), D(s["Z"], 1)) : Vector.One);
            var corners = Corners(min, max).Select(c => pose.Apply(c)).ToList();
            var kind = entry["Type"]?.ToString() switch
            {
                { } t when t.EndsWith("CT_Soft", StringComparison.Ordinal) => "soft",
                _ => "solid",
            };
            boxes.Add(new ClearanceBox(
                Round(new Vector(corners.Min(c => c.X), corners.Min(c => c.Y), corners.Min(c => c.Z))),
                Round(new Vector(corners.Max(c => c.X), corners.Max(c => c.Y), corners.Max(c => c.Z))),
                kind));
        }

        return boxes;
    }

    private static IEnumerable<Vector> Corners(Vector min, Vector max)
    {
        foreach (var x in new[] { min.X, max.X })
        {
            foreach (var y in new[] { min.Y, max.Y })
            {
                foreach (var z in new[] { min.Z, max.Z })
                {
                    yield return new Vector(x, y, z);
                }
            }
        }
    }

    /// <summary>A component's transform relative to the building, or null when its attachment chain is broken.</summary>
    private static Pose? PoseOf(ComponentSource component, IReadOnlyDictionary<string, ComponentSource> byName, HashSet<string> visiting)
    {
        var own = RelativePose(component.Properties);
        if (component.Parent is null)
        {
            return own;
        }

        if (!byName.TryGetValue(component.Parent, out var parent) || !visiting.Add(component.Name))
        {
            return null;
        }

        return PoseOf(parent, byName, visiting) is { } parentPose ? parentPose.Compose(own) : null;
    }

    private static Pose RelativePose(IReadOnlyList<JObject> chain)
    {
        var location = VectorOf(WorldMapper.Find(chain, "RelativeLocation"));
        var rotator = WorldMapper.Find(chain, "RelativeRotation");
        var scale = WorldMapper.Find(chain, "RelativeScale3D");
        return new Pose(
            location,
            Quat.FromRotator(D(rotator?["Pitch"]), D(rotator?["Yaw"]), D(rotator?["Roll"])),
            scale is null ? Vector.One : new Vector(D(scale["X"], 1), D(scale["Y"], 1), D(scale["Z"], 1)));
    }

    /// <summary>The yaw of a rotation in degrees, as the game's rotator reads it.</summary>
    private static double YawOf(Quat q)
    {
        var yaw = Math.Atan2(2 * ((q.W * q.Z) + (q.X * q.Y)), 1 - (2 * ((q.Y * q.Y) + (q.Z * q.Z)))) * 180 / Math.PI;
        return yaw <= -180 + 1e-6 ? yaw + 360 : yaw;
    }

    private static Vector VectorOf(JToken? token)
    {
        return token is null ? Vector.Zero : new Vector(D(token["X"]), D(token["Y"]), D(token["Z"]));
    }

    private static double D(JToken? token, double absentMeans = 0)
    {
        return token?.Value<double>() ?? absentMeans;
    }

    private static Vec Round(Vector v)
    {
        // Rounded to a tenth of a millimetre: the game files carry float noise far below that.
        static double R(double x) => Math.Round(x * Rounding) / Rounding + 0.0;
        return new Vec(R(v.X), R(v.Y), R(v.Z));
    }

    private readonly record struct Vector(double X, double Y, double Z)
    {
        public static readonly Vector Zero = new(0, 0, 0);
        public static readonly Vector One = new(1, 1, 1);

        public static Vector operator +(Vector a, Vector b) => new(a.X + b.X, a.Y + b.Y, a.Z + b.Z);

        public static Vector operator *(Vector a, Vector b) => new(a.X * b.X, a.Y * b.Y, a.Z * b.Z);

        public static Vector operator *(double s, Vector a) => new(s * a.X, s * a.Y, s * a.Z);

        public static Vector Cross(Vector a, Vector b) => new((a.Y * b.Z) - (a.Z * b.Y), (a.Z * b.X) - (a.X * b.Z), (a.X * b.Y) - (a.Y * b.X));
    }

    /// <summary>A rotation as the game stores it, with the game's own conventions for building and applying one.</summary>
    private readonly record struct Quat(double X, double Y, double Z, double W)
    {
        public static readonly Quat Identity = new(0, 0, 0, 1);

        /// <summary>Pitch, yaw and roll in degrees to a rotation, as the game's rotator converts them.</summary>
        public static Quat FromRotator(double pitch, double yaw, double roll)
        {
            const double half = Math.PI / 360;
            var (sp, cp) = (Math.Sin(pitch * half), Math.Cos(pitch * half));
            var (sy, cy) = (Math.Sin(yaw * half), Math.Cos(yaw * half));
            var (sr, cr) = (Math.Sin(roll * half), Math.Cos(roll * half));
            return new Quat(
                (cr * sp * sy) - (sr * cp * cy),
                (-cr * sp * cy) - (sr * cp * sy),
                (cr * cp * sy) - (sr * sp * cy),
                (cr * cp * cy) + (sr * sp * sy));
        }

        /// <summary>This rotation applied after <paramref name="b"/>.</summary>
        public static Quat operator *(Quat a, Quat b) => new(
            (a.W * b.X) + (a.X * b.W) + (a.Y * b.Z) - (a.Z * b.Y),
            (a.W * b.Y) - (a.X * b.Z) + (a.Y * b.W) + (a.Z * b.X),
            (a.W * b.Z) + (a.X * b.Y) - (a.Y * b.X) + (a.Z * b.W),
            (a.W * b.W) - (a.X * b.X) - (a.Y * b.Y) - (a.Z * b.Z));

        public Vector Rotate(Vector v)
        {
            var q = new Vector(X, Y, Z);
            var t = 2 * Vector.Cross(q, v);
            return v + (W * t) + Vector.Cross(q, t);
        }
    }

    /// <summary>A location, rotation and scale; composing places a child in its parent's frame.</summary>
    private readonly record struct Pose(Vector Location, Quat Rotation, Vector Scale)
    {
        public Vector Apply(Vector point) => Location + Rotation.Rotate(Scale * point);

        public Pose Compose(Pose child) => new(Apply(child.Location), Rotation * child.Rotation, Scale * child.Scale);
    }
}
