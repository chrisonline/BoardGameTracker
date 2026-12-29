using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.DTOs.Commands;

namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface IExpansionLookupService
{
    Task<IReadOnlyList<ExpansionLookupDto>> FindAsync(LookupExpansionsCommand command, CancellationToken cancellationToken);
}
