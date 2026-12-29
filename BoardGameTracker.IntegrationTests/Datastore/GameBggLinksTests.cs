using BoardGamer.BoardGameGeek.BoardGameGeekXmlApi2;
using BoardGameTracker.Common.Entities;
using BoardGameTracker.Common.Extensions;
using BoardGameTracker.Core.Datastore;
using BoardGameTracker.Core.Games.Factories;
using BoardGameTracker.Core.Games.Interfaces;
using BoardGameTracker.Core.Games.Specifications;
using BoardGameTracker.IntegrationTests.Infrastructure;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace BoardGameTracker.IntegrationTests.Datastore;

[Collection(IntegrationCollection.Name)]
public class GameBggLinksTests : IAsyncLifetime
{
    private readonly IntegrationFixture _fixture;

    public GameBggLinksTests(IntegrationFixture fixture)
    {
        _fixture = fixture;
    }

    public async ValueTask InitializeAsync()
    {
        await _fixture.ResetDataAsync();
    }

    public ValueTask DisposeAsync()
    {
        GC.SuppressFinalize(this);
        return ValueTask.CompletedTask;
    }

    [Fact]
    public async Task SetBggLinks_ShouldKeepAddAndRemoveLinks_WhenAGameIsRefreshed()
    {
        int id;
        await using (var scope = _fixture.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<MainDbContext>();
            var game = new Game("Catan");
            db.Add(game);
            await db.SaveChangesAsync();
            id = game.Id;
        }

        await RefreshAsync(id, "Economic", "Negotiation");
        await RefreshAsync(id, "Economic", "Negotiation");
        (await CategoriesAsync(id)).Should().BeEquivalentTo("Economic", "Negotiation");

        await RefreshAsync(id, "Negotiation", "Trading");
        (await CategoriesAsync(id)).Should().BeEquivalentTo("Negotiation", "Trading");
    }

    [Fact]
    public async Task ExpansionPeople_ShouldBeSharedWithTheGame_AndReplacedByType()
    {
        int gameId;
        await using (var scope = _fixture.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<MainDbContext>();
            var game = new Game("Catan");
            game.AddExpansion(new Expansion("Seefahrer", null, game));
            db.Add(game);
            await scope.ServiceProvider.GetRequiredService<IGameFactory>().SetPeopleAsync(game, ["Klaus Teuber"], ["KOSMOS"]);
            await db.SaveChangesAsync(TestContext.Current.CancellationToken);
            gameId = game.Id;
        }

        await SetExpansionPeopleAsync(gameId, ["Klaus Teuber"], ["KOSMOS", "Mayfair"]);
        await SetExpansionPeopleAsync(gameId, null, ["KOSMOS"]);

        await using var readScope = _fixture.CreateScope();
        var stored = await readScope.ServiceProvider.GetRequiredService<IGameRepository>()
            .SingleOrDefaultAsync(new GameByIdWithDetailsForReadSpec(gameId), TestContext.Current.CancellationToken);
        var expansion = stored!.ToDto().Expansions!.Single();
        expansion.Designers.Should().Equal("Klaus Teuber");
        expansion.Publishers.Should().Equal("KOSMOS");
        stored!.People.Select(x => x.Name).Should().BeEquivalentTo("Klaus Teuber", "KOSMOS");
        (await readScope.ServiceProvider.GetRequiredService<MainDbContext>().People.CountAsync(TestContext.Current.CancellationToken)).Should().Be(3);
    }

    private async Task SetExpansionPeopleAsync(int gameId, string[]? designers, string[]? publishers)
    {
        await using var scope = _fixture.CreateScope();
        var game = await scope.ServiceProvider.GetRequiredService<IGameRepository>()
            .SingleOrDefaultAsync(new GameWithExpansionsSpec(gameId), TestContext.Current.CancellationToken);
        await scope.ServiceProvider.GetRequiredService<IGameFactory>().SetPeopleAsync(game!.Expansions.Single(), designers, publishers);
        await scope.ServiceProvider.GetRequiredService<MainDbContext>().SaveChangesAsync(TestContext.Current.CancellationToken);
    }

    private async Task RefreshAsync(int id, params string[] categories)
    {
        await using var scope = _fixture.CreateScope();
        var repository = scope.ServiceProvider.GetRequiredService<IGameRepository>();
        var game = await repository.GetByIdAsync(id);
        await repository.SingleOrDefaultAsync(new GameByIdWithBggLinksSpec(id), TestContext.Current.CancellationToken);
        var links = categories.Select(name => new ThingResponse.Link { Type = "boardgamecategory", Value = name });
        await scope.ServiceProvider.GetRequiredService<IGameFactory>().SetBggLinksAsync(game!, links);
        await scope.ServiceProvider.GetRequiredService<MainDbContext>().SaveChangesAsync(TestContext.Current.CancellationToken);
    }

    private async Task<List<string>> CategoriesAsync(int id)
    {
        await using var scope = _fixture.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MainDbContext>();
        return await db.Games.Where(x => x.Id == id).SelectMany(x => x.Categories).Select(x => x.Name).ToListAsync(TestContext.Current.CancellationToken);
    }
}
