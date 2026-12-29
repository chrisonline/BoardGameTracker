using Microsoft.AspNetCore.Http;

namespace BoardGameTracker.Common.DTOs.Commands;

public class CutOutImageCommand
{
    public IFormFile File { get; set; } = null!;
}
