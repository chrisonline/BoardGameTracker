namespace BoardGameTracker.Common.DTOs;

public class BggExpansionDto
{
    public int BggId { get; set; }
    public string? LocalTitle { get; set; }
    public List<string> Names { get; set; } = [];
    public int? YearPublished { get; set; }
    public string? Image { get; set; }
}
