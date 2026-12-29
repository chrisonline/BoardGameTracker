using System.Runtime.InteropServices;
using SkiaSharp;

namespace BoardGameTracker.Core.Images;

public static class CoverBackgroundRemover
{
    private const int MinWhite = 238;
    private const int MaxTint = 12;
    private const double MinWhiteBorder = 0.05;
    private const double MaxClearedInsideOutline = 0.35;
    private const double MinContent = 0.05;
    private const double MinRemoved = 0.01;
    private const double MinPartSize = 0.01;
    private const byte Opaque = 250;
    private const int MinBiteDepth = 3;
    private const int EdgeRadius = 2;
    private const int MinEdgeContrast = 60;

    public static SKBitmap? Remove(SKBitmap source)
    {
        if (source.ColorType != SKColorType.Rgba8888)
        {
            return null;
        }

        var photo = OpaquePhoto(source);
        if (photo == null)
        {
            return null;
        }

        var (pixels, width, height) = photo.Value;
        var background = FindBackground(pixels, width, height);
        if (background == null)
        {
            return null;
        }

        ClearSpecks(background, width, height);
        RestoreBitesInsideOutline(background, width, height);
        var removed = background.Count(cleared => cleared);
        if (removed < background.Length * MinRemoved || background.Length - removed < background.Length * MinContent)
        {
            return null;
        }

        var bounds = ContentBounds(background, width, height);
        return Cut(ClearBackground(pixels, background, width, height), width, bounds);
    }

    private static (byte[] Pixels, int Width, int Height)? OpaquePhoto(SKBitmap source)
    {
        var pixels = source.Bytes;
        var transparent = new bool[source.Width * source.Height];
        for (var index = 0; index < transparent.Length; index++)
        {
            transparent[index] = pixels[index * 4 + 3] < Opaque;
        }

        var bounds = ContentBounds(transparent, source.Width, source.Height);
        if (bounds.Width < 3 || bounds.Height < 3)
        {
            return null;
        }

        var photo = new byte[bounds.Width * bounds.Height * 4];
        for (var y = 0; y < bounds.Height; y++)
        {
            var start = (bounds.Top + y) * source.Width + bounds.Left;
            if (transparent.AsSpan(start, bounds.Width).Contains(true))
            {
                return null;
            }

            pixels.AsSpan(start * 4, bounds.Width * 4).CopyTo(photo.AsSpan(y * bounds.Width * 4));
        }

        return (photo, bounds.Width, bounds.Height);
    }

    private static void ClearSpecks(bool[] background, int width, int height)
    {
        var seen = (bool[])background.Clone();
        var parts = new List<List<int>>();
        for (var start = 0; start < seen.Length; start++)
        {
            if (seen[start])
            {
                continue;
            }

            var part = new List<int> { start };
            seen[start] = true;
            for (var position = 0; position < part.Count; position++)
            {
                var index = part[position];
                var x = index % width;
                Visit(index - 1, x > 0, part);
                Visit(index + 1, x < width - 1, part);
                Visit(index - width, index >= width, part);
                Visit(index + width, index < width * (height - 1), part);
            }

            parts.Add(part);
        }

        var smallest = parts.Count == 0 ? 0 : parts.Max(part => part.Count) * MinPartSize;
        foreach (var index in parts.Where(part => part.Count < smallest).SelectMany(part => part))
        {
            background[index] = true;
        }

        void Visit(int next, bool inside, List<int> part)
        {
            if (inside && !seen[next])
            {
                seen[next] = true;
                part.Add(next);
            }
        }
    }

    private static bool[]? FindBackground(byte[] pixels, int width, int height)
    {
        var background = new bool[width * height];
        var queue = new Queue<int>();
        var border = 0;
        var white = 0;
        for (var index = 0; index < background.Length; index++)
        {
            var x = index % width;
            var y = index / width;
            if (x != 0 && y != 0 && x != width - 1 && y != height - 1)
            {
                continue;
            }

            border++;
            if (IsWhite(pixels, index))
            {
                white++;
                background[index] = true;
                queue.Enqueue(index);
            }
        }

        if (white < border * MinWhiteBorder)
        {
            return null;
        }

        while (queue.TryDequeue(out var index))
        {
            var x = index % width;
            Visit(index - 1, x > 0);
            Visit(index + 1, x < width - 1);
            Visit(index - width, index >= width);
            Visit(index + width, index < background.Length - width);
        }

        return background;

        void Visit(int next, bool inside)
        {
            if (inside && !background[next] && IsWhite(pixels, next))
            {
                background[next] = true;
                queue.Enqueue(next);
            }
        }
    }

    private static bool IsWhite(byte[] pixels, int index)
    {
        var red = pixels[index * 4];
        var green = pixels[index * 4 + 1];
        var blue = pixels[index * 4 + 2];
        var min = Math.Min(red, Math.Min(green, blue));
        return min >= MinWhite && Math.Max(red, Math.Max(green, blue)) - min <= MaxTint;
    }

    private static void RestoreBitesInsideOutline(bool[] background, int width, int height)
    {
        var rows = OutlineRows(background, width, height);
        var inside = 0;
        var clearedInside = 0;
        for (var y = 0; y < height; y++)
        {
            for (var x = rows[y].Left; x <= rows[y].Right; x++)
            {
                inside++;
                clearedInside += background[y * width + x] ? 1 : 0;
            }
        }

        if (clearedInside > inside * MaxClearedInsideOutline)
        {
            return;
        }

        var cleared = (bool[])background.Clone();
        for (var y = 0; y < height; y++)
        {
            for (var x = rows[y].Left; x <= rows[y].Right; x++)
            {
                if (cleared[y * width + x] && IsDeep(rows, x, y))
                {
                    RestoreAround(background, rows, x, y, width);
                }
            }
        }
    }

    private static bool IsDeep((int Left, int Right)[] rows, int x, int y)
    {
        return Contains(rows, x - MinBiteDepth, y)
            && Contains(rows, x + MinBiteDepth, y)
            && Contains(rows, x, y - MinBiteDepth)
            && Contains(rows, x, y + MinBiteDepth);
    }

    private static bool Contains((int Left, int Right)[] rows, int x, int y)
    {
        return y >= 0 && y < rows.Length && x >= rows[y].Left && x <= rows[y].Right;
    }

    private static void RestoreAround(bool[] background, (int Left, int Right)[] rows, int x, int y, int width)
    {
        for (var nearY = y - MinBiteDepth; nearY <= y + MinBiteDepth; nearY++)
        {
            for (var nearX = x - MinBiteDepth; nearX <= x + MinBiteDepth; nearX++)
            {
                if (Contains(rows, nearX, nearY))
                {
                    background[nearY * width + nearX] = false;
                }
            }
        }
    }

    private static (int Left, int Right)[] OutlineRows(bool[] background, int width, int height)
    {
        var points = new List<(int X, int Y)>();
        for (var y = 0; y < height; y++)
        {
            var row = background.AsSpan(y * width, width);
            var left = row.IndexOf(false);
            if (left >= 0)
            {
                points.Add((left, y));
                points.Add((row.LastIndexOf(false), y));
            }
        }

        var rows = Enumerable.Repeat((Left: 0, Right: -1), height).ToArray();
        if (points.Count == 0)
        {
            return rows;
        }

        var leftSide = Side(points.Where((_, index) => index % 2 == 0), 1);
        var rightSide = Side(points.Where((_, index) => index % 2 == 1), -1);
        for (var y = points[0].Y; y <= points[^1].Y; y++)
        {
            rows[y] = ((int)Math.Ceiling(XAt(leftSide, y)), (int)Math.Floor(XAt(rightSide, y)));
        }

        return rows;
    }

    private static List<(int X, int Y)> Side(IEnumerable<(int X, int Y)> points, int direction)
    {
        var side = new List<(int X, int Y)>();
        foreach (var point in points)
        {
            while (side.Count >= 2 && direction * Turn(side[^2], side[^1], point) >= 0)
            {
                side.RemoveAt(side.Count - 1);
            }

            side.Add(point);
        }

        return side;
    }

    private static long Turn((int X, int Y) first, (int X, int Y) second, (int X, int Y) third)
    {
        return (long)(second.X - first.X) * (third.Y - first.Y) - (long)(second.Y - first.Y) * (third.X - first.X);
    }

    private static double XAt(List<(int X, int Y)> side, int y)
    {
        var end = side.FindIndex(point => point.Y >= y);
        if (side[end].Y == y)
        {
            return side[end].X;
        }

        var (startX, startY) = side[end - 1];
        return startX + (double)(side[end].X - startX) * (y - startY) / (side[end].Y - startY);
    }

    private static SKRectI ContentBounds(bool[] background, int width, int height)
    {
        var bounds = new SKRectI(width, height, 0, 0);
        for (var index = 0; index < background.Length; index++)
        {
            if (!background[index])
            {
                var x = index % width;
                var y = index / width;
                bounds = new SKRectI(Math.Min(bounds.Left, x), Math.Min(bounds.Top, y), Math.Max(bounds.Right, x + 1), Math.Max(bounds.Bottom, y + 1));
            }
        }

        return bounds;
    }

    private static byte[] ClearBackground(byte[] pixels, bool[] background, int width, int height)
    {
        var result = (byte[])pixels.Clone();
        for (var index = 0; index < background.Length; index++)
        {
            if (background[index])
            {
                result.AsSpan(index * 4, 4).Clear();
            }
            else
            {
                SoftenEdge(pixels, result, background, index, width, height);
            }
        }

        return result;
    }

    private static void SoftenEdge(byte[] pixels, byte[] result, bool[] background, int index, int width, int height)
    {
        var x = index % width;
        var y = index / width;
        var atEdge = false;
        var contrast = 0;
        for (var nearY = Math.Max(0, y - EdgeRadius); nearY <= Math.Min(height - 1, y + EdgeRadius); nearY++)
        {
            for (var nearX = Math.Max(0, x - EdgeRadius); nearX <= Math.Min(width - 1, x + EdgeRadius); nearX++)
            {
                var near = nearY * width + nearX;
                atEdge |= background[near];
                contrast = background[near] ? contrast : Math.Max(contrast, Contrast(pixels, near));
            }
        }

        if (!atEdge || contrast < MinEdgeContrast)
        {
            return;
        }

        var opacity = Math.Clamp((double)Contrast(pixels, index) / contrast, 0, 1);
        for (var channel = 0; channel < 3; channel++)
        {
            var color = opacity > 0 ? 255 - (255 - pixels[index * 4 + channel]) / opacity : 255;
            result[index * 4 + channel] = (byte)Math.Clamp(Math.Round(color), 0, 255);
        }

        result[index * 4 + 3] = (byte)Math.Round(opacity * 255);
    }

    private static int Contrast(byte[] pixels, int index)
    {
        return 255 - Math.Min(pixels[index * 4], Math.Min(pixels[index * 4 + 1], pixels[index * 4 + 2]));
    }

    private static SKBitmap Cut(byte[] pixels, int width, SKRectI bounds)
    {
        var cut = new SKBitmap(new SKImageInfo(bounds.Width, bounds.Height, SKColorType.Rgba8888, SKAlphaType.Unpremul));
        for (var y = 0; y < bounds.Height; y++)
        {
            Marshal.Copy(pixels, ((bounds.Top + y) * width + bounds.Left) * 4, cut.GetPixels() + y * cut.RowBytes, bounds.Width * 4);
        }

        return cut;
    }
}
