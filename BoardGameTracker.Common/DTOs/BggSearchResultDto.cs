namespace BoardGameTracker.Common.DTOs;

public class BggSearchResultDto
{
    public int BggId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? MatchedTitle { get; set; }
    public int? YearPublished { get; set; }
    public string? Image { get; set; }
    public bool IsExpansion { get; set; }
}
