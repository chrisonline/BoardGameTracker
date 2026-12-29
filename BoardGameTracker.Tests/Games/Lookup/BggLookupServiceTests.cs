using System.Net;
using System.Text;
using BoardGamer.BoardGameGeek.BoardGameGeekXmlApi2;
using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.Exceptions;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Settings.Interfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public class BggLookupServiceTests
{
    private const string Hits =
        """
        <items total="5" termsofuse="https://boardgamegeek.com/xmlapi/termsofuse">
          <item type="boardgame" id="900"><name type="primary" value="Meine Siedler von Catan"/></item>
          <item type="boardgame" id="27710"><name type="primary" value="Siedler von Catan: Das Würfelspiel"/><yearpublished value="2007"/></item>
          <item type="boardgame" id="325"><name type="alternate" value="Siedler von Catan: Seefahrer"/><yearpublished value="1997"/></item>
          <item type="boardgameexpansion" id="325"><name type="alternate" value="Siedler von Catan: Seefahrer"/><yearpublished value="1997"/></item>
          <item type="boardgame" id="13"><name type="alternate" value="Siedler von Catan"/><yearpublished value="1995"/></item>
        </items>
        """;

    private const string Things =
        """
        <items termsofuse="https://boardgamegeek.com/xmlapi/termsofuse">
          <item type="boardgame" id="13"><thumbnail>https://cf.geekdo-images.com/catan.jpg</thumbnail><name type="primary" sortindex="1" value="CATAN"/><yearpublished value="1995"/><minplayers value="3"/><maxplayers value="4"/><statistics page="1"><ratings><usersrated value="130000"/></ratings></statistics></item>
          <item type="boardgameexpansion" id="325"><thumbnail>https://cf.geekdo-images.com/sea.jpg</thumbnail><name type="primary" sortindex="1" value="CATAN: Seafarers"/><yearpublished value="1997"/><minplayers value="3"/><maxplayers value="4"/><statistics page="1"><ratings><usersrated value="18000"/></ratings></statistics></item>
          <item type="boardgame" id="27710"><name type="primary" sortindex="1" value="Catan Dice Game"/><yearpublished value="2007"/><minplayers value="1"/><maxplayers value="4"/><statistics page="1"><ratings><usersrated value="9000"/></ratings></statistics></item>
        </items>
        """;

    private const string Catan =
        """
        <items termsofuse="https://boardgamegeek.com/xmlapi/termsofuse">
          <item type="boardgame" id="13">
            <thumbnail>https://cf.geekdo-images.com/catan-small.jpg</thumbnail><image>https://cf.geekdo-images.com/catan.jpg</image>
            <name type="primary" sortindex="1" value="CATAN"/><description>Trade &amp;amp; build.</description>
            <yearpublished value="1995"/><minplayers value="3"/><maxplayers value="4"/><playingtime value="120"/><minplaytime value="60"/><maxplaytime value="120"/><minage value="10"/>
            <link type="boardgamedesigner" id="11" value="Klaus Teuber"/><link type="boardgamepublisher" id="29" value="999 Games"/><link type="boardgamepublisher" id="37" value="KOSMOS"/>
            <versions>
              <item type="boardgameversion" id="1"><image>https://cf.geekdo-images.com/english.jpg</image><link type="language" id="2184" value="English"/><name type="primary" sortindex="1" value="English edition"/><yearpublished value="2015"/><productcode value=""/><width value="0"/><length value="0"/><depth value="0"/><weight value="0"/></item>
              <item type="boardgameversion" id="2"><image>https://cf.geekdo-images.com/german-old.jpg</image><link type="language" id="2188" value="German"/><name type="primary" sortindex="1" value="German first edition"/><yearpublished value="1995"/><productcode value=""/><width value="0"/><length value="0"/><depth value="0"/><weight value="0"/></item>
              <item type="boardgameversion" id="3"><image>https://cf.geekdo-images.com/german-new.jpg</image><link type="boardgamepublisher" id="37" value="KOSMOS"/><link type="language" id="2188" value="German"/><name type="primary" sortindex="1" value="German edition"/><yearpublished value="2015"/><productcode value=""/><width value="0"/><length value="0"/><depth value="0"/><weight value="0"/></item>
            </versions>
            <statistics page="1"><ratings><usersrated value="130000"/><average value="7.1"/><averageweight value="2.28"/></ratings></statistics>
          </item>
        </items>
        """;

    private readonly List<string> _requests = [];
    private readonly Mock<ISettingsService> _settingsServiceMock = new();
    private readonly Mock<IProductImageFinder> _imageFinderMock = new();
    private readonly Mock<ILocalTitleService> _localTitleServiceMock = new();

    public BggLookupServiceTests()
    {
        _settingsServiceMock.Setup(x => x.IsBggEnabled()).ReturnsAsync(true);
    }

    [Fact]
    public async Task SearchAsync_ShouldListTheExactMatchFirst_ThenThePopularGames()
    {
        var results = await Service(HttpStatusCode.OK).SearchAsync("siedler von catan", TestContext.Current.CancellationToken);

        results.Should().BeEquivalentTo(
            new[]
            {
                new BggSearchResultDto { BggId = 13, Title = "CATAN", MatchedTitle = "Siedler von Catan", YearPublished = 1995, Image = "https://cf.geekdo-images.com/catan.jpg" },
                new BggSearchResultDto { BggId = 325, Title = "CATAN: Seafarers", MatchedTitle = "Siedler von Catan: Seefahrer", YearPublished = 1997, Image = "https://cf.geekdo-images.com/sea.jpg", IsExpansion = true },
                new BggSearchResultDto { BggId = 27710, Title = "Catan Dice Game", MatchedTitle = "Siedler von Catan: Das Würfelspiel", YearPublished = 2007 },
                new BggSearchResultDto { BggId = 900, Title = "Meine Siedler von Catan" }
            },
            options => options.WithStrictOrdering());
        _requests.Should().HaveCount(2);
        Uri.UnescapeDataString(_requests[0]).Should().Contain("type=boardgame,boardgameexpansion").And.Contain("siedler");
    }

    [Theory]
    [InlineData("13")]
    [InlineData("https://boardgamegeek.com/boardgame/13/catan")]
    public async Task SearchAsync_ShouldAcceptAnIdOrALink(string search)
    {
        var results = await Service(HttpStatusCode.OK).SearchAsync(search, TestContext.Current.CancellationToken);

        results[0].BggId.Should().Be(13);
    }

    [Theory]
    [InlineData("de-DE", "german-new", "german-old", "catan")]
    [InlineData("en-US", "catan")]
    [InlineData(null, "catan")]
    public async Task GetDetailsAsync_ShouldPreferTheCoversInTheLanguage(string? language, params string[] expected)
    {
        IReadOnlyCollection<string> urls = [];
        _imageFinderMock.Setup(x => x.LoadAsync(It.IsAny<IReadOnlyCollection<string>>(), It.IsAny<CancellationToken>()))
            .Callback((IReadOnlyCollection<string> sent, CancellationToken _) => urls = sent)
            .ReturnsAsync([[1, 2, 3]]);

        var details = await Service(HttpStatusCode.OK).GetDetailsAsync(13, language, TestContext.Current.CancellationToken);

        details.Should().BeEquivalentTo(new GameLookupDto
        {
            BggId = 13,
            Title = "CATAN",
            Description = "Trade & build.",
            YearPublished = 1995,
            MinPlayers = 3,
            MaxPlayers = 4,
            MinPlayTime = 60,
            MaxPlayTime = 120,
            MinAge = 10,
            Rating = 7.1,
            Weight = 2.28,
            Designers = ["Klaus Teuber"],
            Publishers = [language == "de-DE" ? "KOSMOS" : "999 Games"],
            Images = ["AQID"]
        });
        urls.Should().Equal(expected.Select(name => $"https://cf.geekdo-images.com/{name}.jpg"));
    }

    [Fact]
    public async Task DescribeExpansionsAsync_ShouldAddTheTitleInTheLanguage()
    {
        _localTitleServiceMock
            .Setup(x => x.FindAsync(It.IsAny<IReadOnlyCollection<TitleNames>>(), "de-de", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<int, string> { [13] = "Die Siedler von Catan" });

        var result = await Service(HttpStatusCode.OK).DescribeExpansionsAsync([13, 13, 0], "de-de", TestContext.Current.CancellationToken);

        var expansion = result.Single(x => x.BggId == 13);
        expansion.LocalTitle.Should().Be("Die Siedler von Catan");
        expansion.Names.Should().NotBeEmpty();
        result.Where(x => x.BggId != 13).Should().OnlyContain(x => x.LocalTitle == null);
    }

    [Fact]
    public async Task SearchAsync_ShouldReportARejectedKey()
    {
        var act = () => Service(HttpStatusCode.Unauthorized).SearchAsync("Catan", TestContext.Current.CancellationToken);

        await act.Should().ThrowAsync<ValidationException>();
    }

    [Fact]
    public async Task SearchAsync_ShouldNotCallBgg_WithoutAKey()
    {
        _settingsServiceMock.Setup(x => x.IsBggEnabled()).ReturnsAsync(false);

        var act = () => Service(HttpStatusCode.OK).SearchAsync("Catan", TestContext.Current.CancellationToken);

        await act.Should().ThrowAsync<BggFeatureDisabledException>();
        _requests.Should().BeEmpty();
    }

    private BggLookupService Service(HttpStatusCode status) => new(
        new BoardGameGeekXmlApi2Client(
            new HttpClient(new StubHandler(_requests, status)),
            new BoardGameGeekXmlApi2ClientOptions { AuthorizationToken = "key", MaxRetries = 1, Delay = TimeSpan.FromMilliseconds(1) }),
        _settingsServiceMock.Object,
        _imageFinderMock.Object,
        _localTitleServiceMock.Object,
        NullLogger<BggLookupService>.Instance);

    private sealed class StubHandler(List<string> requests, HttpStatusCode status) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var url = request.RequestUri!.AbsoluteUri;
            requests.Add(url);
            var things = url.Contains("versions=1", StringComparison.Ordinal) ? Catan : Things;
            var content = url.Contains("/search", StringComparison.Ordinal) ? Hits : things;
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(content, Encoding.UTF8, "text/xml") });
        }
    }
}
