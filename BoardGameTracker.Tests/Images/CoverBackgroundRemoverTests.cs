using BoardGameTracker.Core.Images;
using FluentAssertions;
using SkiaSharp;
using Xunit;

namespace BoardGameTracker.Tests.Images;

public class CoverBackgroundRemoverTests
{
    private static readonly SKColor Red = new(200, 30, 30);

    [Fact]
    public void Remove_ShouldCropToTheBox()
    {
        using var source = Draw(400, 300, SKColors.White, (canvas, paint) => canvas.DrawRect(50, 60, 200, 150, paint));

        using var result = CoverBackgroundRemover.Remove(source);

        (result!.Width, result.Height).Should().Be((200, 150));
        result.GetPixel(100, 75).Should().Be(Red);
    }

    [Fact]
    public void Remove_ShouldKeepWhiteThatIsEnclosedByTheBox()
    {
        using var source = Draw(400, 300, SKColors.White, (canvas, paint) =>
        {
            canvas.DrawRect(50, 50, 300, 200, paint);
            paint.Color = SKColors.White;
            canvas.DrawRect(150, 100, 60, 60, paint);
        });

        using var result = CoverBackgroundRemover.Remove(source);

        result!.GetPixel(130, 80).Should().Be(SKColors.White);
    }

    [Fact]
    public void Remove_ShouldNotEatIntoAWhiteBox_WhoseEdgeIsOpen()
    {
        using var source = Draw(400, 400, SKColors.White, (canvas, paint) =>
        {
            canvas.DrawRect(50, 50, 300, 300, paint);
            paint.Color = SKColors.White;
            canvas.DrawRect(200, 180, 150, 40, paint);
        });

        using var result = CoverBackgroundRemover.Remove(source);

        result!.GetPixel(200, 150).Should().Be(SKColors.White);
    }

    [Fact]
    public void Remove_ShouldLeaveNoWhiteFringeAlongSlantedEdges()
    {
        using var source = Draw(400, 400, SKColors.White, (canvas, paint) =>
        {
            using var builder = new SKPathBuilder();
            builder.AddPoly([new SKPoint(60, 40), new SKPoint(340, 60), new SKPoint(325, 330), new SKPoint(80, 360)]);
            using var box = builder.Detach();
            paint.IsAntialias = true;
            canvas.DrawPath(box, paint);
        });

        using var result = CoverBackgroundRemover.Remove(source);

        result!.Pixels.Where(pixel => pixel.Alpha > 128).Should().OnlyContain(pixel => pixel.Green < 100);
    }

    [Fact]
    public void Remove_ShouldIgnoreSpecksInTheBackground()
    {
        using var source = Draw(400, 400, SKColors.White, (canvas, paint) =>
        {
            canvas.DrawRect(100, 100, 200, 200, paint);
            canvas.DrawRect(10, 10, 3, 3, paint);
        });

        using var result = CoverBackgroundRemover.Remove(source);

        (result!.Width, result.Height).Should().Be((200, 200));
    }

    [Fact]
    public void Remove_ShouldCutOutAWhitePhotoOnATransparentCanvas()
    {
        using var source = Draw(400, 300, SKColors.Transparent, (canvas, paint) =>
        {
            paint.Color = SKColors.White;
            canvas.DrawRect(50, 0, 300, 300, paint);
            paint.Color = Red;
            canvas.DrawRect(100, 50, 200, 200, paint);
        });

        using var result = CoverBackgroundRemover.Remove(source);

        (result!.Width, result.Height).Should().Be((200, 200));
    }

    [Fact]
    public void Remove_ShouldLeaveOtherPicturesAlone()
    {
        using var full = Draw(300, 300, Red, (_, _) => { });
        using var blank = Draw(300, 300, SKColors.White, (_, _) => { });
        using var cutOut = Draw(300, 300, SKColors.Transparent, (canvas, paint) => canvas.DrawCircle(150, 150, 100, paint));

        CoverBackgroundRemover.Remove(full).Should().BeNull();
        CoverBackgroundRemover.Remove(blank).Should().BeNull();
        CoverBackgroundRemover.Remove(cutOut).Should().BeNull();
    }

    private static SKBitmap Draw(int width, int height, SKColor background, Action<SKCanvas, SKPaint> draw)
    {
        var bitmap = new SKBitmap(new SKImageInfo(width, height, SKColorType.Rgba8888, SKAlphaType.Premul));
        using var canvas = new SKCanvas(bitmap);
        using var paint = new SKPaint { Color = Red };
        canvas.Clear(background);
        draw(canvas, paint);
        return bitmap;
    }
}
