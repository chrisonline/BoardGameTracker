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

        var result = await new GameLookupController(serviceMock.Object, Mock.Of<IExpansionLookupService>()).Lookup(command, TestContext.Current.CancellationToken);

        result.Should().BeOfType<OkObjectResult>().Which.Value.Should().BeSameAs(details);
        serviceMock.Verify(x => x.LookupAsync(command, It.IsAny<CancellationToken>()), Times.Once);
        serviceMock.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task FindExpansions_ShouldReturnTheList()
    {
        var serviceMock = new Mock<IExpansionLookupService>();
        var command = new LookupExpansionsCommand { Game = "Everdell" };
        IReadOnlyList<ExpansionLookupDto> expansions = [new ExpansionLookupDto { Title = "Pearlbrook" }];
        serviceMock.Setup(x => x.FindAsync(command, It.IsAny<CancellationToken>())).ReturnsAsync(expansions);

        var result = await new GameLookupController(Mock.Of<IGameLookupService>(), serviceMock.Object).FindExpansions(command, TestContext.Current.CancellationToken);

        result.Should().BeOfType<OkObjectResult>().Which.Value.Should().BeSameAs(expansions);
    }

    [Fact]
    public async Task BggLookup_ShouldForwardTheSearchAndTheDetails()
    {
        var serviceMock = new Mock<IBggLookupService>();
        IReadOnlyList<BggSearchResultDto> results = [new BggSearchResultDto { BggId = 13, Title = "CATAN" }];
        var details = new GameLookupDto { Title = "CATAN" };
        serviceMock.Setup(x => x.SearchAsync("Catan", It.IsAny<CancellationToken>())).ReturnsAsync(results);
        serviceMock.Setup(x => x.GetDetailsAsync(13, "de-de", It.IsAny<CancellationToken>())).ReturnsAsync(details);
        var controller = new BggLookupController(serviceMock.Object);

        (await controller.Search(" Catan ", TestContext.Current.CancellationToken)).Should().BeOfType<OkObjectResult>().Which.Value.Should().BeSameAs(results);
        (await controller.GetDetails(13, "de-de", TestContext.Current.CancellationToken)).Should().BeOfType<OkObjectResult>().Which.Value.Should().BeSameAs(details);
        (await controller.GetDetails(14, null, TestContext.Current.CancellationToken)).Should().BeOfType<NotFoundResult>();
    }
}
