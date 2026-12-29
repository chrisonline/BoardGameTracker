using BoardGameTracker.Api.Controllers;
using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.DTOs.Commands;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public class GameLookupControllerTests
{
    [Fact]
    public async Task Lookup_ShouldReturnTheDetails()
    {
        var serviceMock = new Mock<IGameLookupService>();
        var command = new LookupGameCommand { Title = "Cascadia" };
        var details = new GameLookupDto { Title = "Cascadia" };
        serviceMock.Setup(x => x.LookupAsync(command, It.IsAny<CancellationToken>())).ReturnsAsync(details);

        var result = await new GameLookupController(serviceMock.Object).Lookup(command, TestContext.Current.CancellationToken);

        result.Should().BeOfType<OkObjectResult>().Which.Value.Should().BeSameAs(details);
        serviceMock.Verify(x => x.LookupAsync(command, It.IsAny<CancellationToken>()), Times.Once);
        serviceMock.VerifyNoOtherCalls();
    }
}
