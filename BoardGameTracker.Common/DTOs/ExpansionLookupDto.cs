namespace BoardGameTracker.Common.DTOs;

public class ExpansionLookupDto
{
    public required string Title { get; set; }
    public int? YearPublished { get; set; }
    public string? Image { get; set; }
}
