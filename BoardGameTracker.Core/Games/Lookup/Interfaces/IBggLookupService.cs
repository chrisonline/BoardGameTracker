using BoardGameTracker.Common.DTOs;

namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface IBggLookupService
{
    Task<IReadOnlyList<BggSearchResultDto>> SearchAsync(string search, CancellationToken cancellationToken);
    Task<GameLookupDto?> GetDetailsAsync(int bggId, string? language, CancellationToken cancellationToken);
    Task<IReadOnlyList<BggExpansionDto>> DescribeExpansionsAsync(IReadOnlyCollection<int> bggIds, string? language, CancellationToken cancellationToken);
}
