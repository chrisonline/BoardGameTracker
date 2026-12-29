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

    public GameLookupController(IGameLookupService gameLookupService)
    {
        _gameLookupService = gameLookupService;
    }

    [HttpPost]
    [ProducesResponseType<GameLookupDto>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Lookup([FromBody] LookupGameCommand command, CancellationToken cancellationToken)
    {
        var game = await _gameLookupService.LookupAsync(command, cancellationToken);
        return Ok(game);
    }
}
