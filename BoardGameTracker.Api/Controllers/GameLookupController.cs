using BoardGameTracker.Common;
using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.DTOs.Commands;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace BoardGameTracker.Api.Controllers;

[ApiController]
[Route("api/game/lookup")]
[Authorize(Roles = Constants.AuthRoles.UserOrAdmin)]
[EnableRateLimiting("game-lookup")]
public class GameLookupController : ControllerBase
{
    private readonly IGameLookupService _gameLookupService;
    private readonly IExpansionLookupService _expansionLookupService;

    public GameLookupController(IGameLookupService gameLookupService, IExpansionLookupService expansionLookupService)
    {
        _gameLookupService = gameLookupService;
        _expansionLookupService = expansionLookupService;
    }

    [HttpPost]
    [ProducesResponseType<GameLookupDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Lookup([FromBody] LookupGameCommand command, CancellationToken cancellationToken)
    {
        var game = await _gameLookupService.LookupAsync(command, cancellationToken);
        return Ok(game);
    }

    [HttpPost]
    [Route("expansions")]
    [ProducesResponseType<IReadOnlyList<ExpansionLookupDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> FindExpansions([FromBody] LookupExpansionsCommand command, CancellationToken cancellationToken)
    {
        var expansions = await _expansionLookupService.FindAsync(command, cancellationToken);
        return Ok(expansions);
    }
}
