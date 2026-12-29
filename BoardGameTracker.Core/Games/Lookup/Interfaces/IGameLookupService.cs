using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.DTOs.Commands;

namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface IGameLookupService
{
    Task<GameLookupDto> LookupAsync(LookupGameCommand command, CancellationToken cancellationToken);
}
