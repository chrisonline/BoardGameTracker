using System.ComponentModel.DataAnnotations;
using BoardGameTracker.Common;
using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace BoardGameTracker.Api.Controllers;

[ApiController]
[Route("api/game/bgg")]
[Authorize(Roles = Constants.AuthRoles.UserOrAdmin)]
public class BggLookupController : ControllerBase
{
    private readonly IBggLookupService _bggLookupService;

    public BggLookupController(IBggLookupService bggLookupService)
    {
        _bggLookupService = bggLookupService;
    }

    [HttpGet("search")]
    [ProducesResponseType<List<BggSearchResultDto>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Search([FromQuery, Required, StringLength(300)] string name, CancellationToken cancellationToken)
    {
        return Ok(await _bggLookupService.SearchAsync(name.Trim(), cancellationToken));
    }

    [HttpGet("{bggId:int}")]
    [ProducesResponseType<GameLookupDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetDetails(int bggId, [FromQuery] string? language, CancellationToken cancellationToken)
    {
        var details = await _bggLookupService.GetDetailsAsync(bggId, language, cancellationToken);
        return details == null ? NotFound() : Ok(details);
    }
}
