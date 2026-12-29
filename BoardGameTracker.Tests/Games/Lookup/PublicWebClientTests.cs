using System.Net;
using System.Net.Http.Headers;
using System.Net.Sockets;
using BoardGameTracker.Core.Auth.Pictures;
using BoardGameTracker.Core.Games.Lookup;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public sealed class PublicWebClientTests : IDisposable
{
    private const string PageUrl = "https://shop.example.com/a";
    private static readonly IPAddress PublicAddress = IPAddress.Parse("93.184.216.34");

    private readonly StubHandler _handler = new();
    private readonly Mock<IHttpClientFactory> _httpClientFactoryMock = new();
    private readonly Mock<IHostAddressResolver> _resolverMock = new();
    private readonly PublicWebClient _client;

    public PublicWebClientTests()
    {
        _httpClientFactoryMock.Setup(x => x.CreateClient(PublicWebClient.HttpClientName)).Returns(() => new HttpClient(_handler, disposeHandler: false));
        _client = new PublicWebClient(_httpClientFactoryMock.Object, _resolverMock.Object, NullLogger<PublicWebClient>.Instance);
    }

    public void Dispose() => _handler.Dispose();

    [Fact]
    public async Task GetAsync_ShouldReturnTheContent_AndPinTheVettedAddresses()
    {
        Resolve("shop.example.com", PublicAddress);
        _handler.Respond = _ => Content("text/html", [1, 2]);

        var result = await Get();

        result!.Address.Should().Be(new Uri(PageUrl));
        result.Content.Should().Equal(1, 2);
        _handler.Pinned.Should().ContainSingle().Which.Should().Equal(PublicAddress);
    }

    [Theory]
    [InlineData("http://192.168.1.10/a")]
    [InlineData("http://localhost:5444/a")]
    [InlineData("http://nas.local/a")]
    [InlineData("file:///etc/passwd")]
    [InlineData("not a link")]
    public async Task GetAsync_ShouldNotSendARequest_ForAnAddressThatIsNotPublic(string url)
    {
        var result = await _client.GetAsync(url, "text/", 100, TestContext.Current.CancellationToken);

        result.Should().BeNull();
        _handler.Requests.Should().BeEmpty();
        _resolverMock.VerifyNoOtherCalls();
    }

    [Theory]
    [InlineData("192.168.1.10")]
    [InlineData("127.0.0.1")]
    [InlineData("169.254.169.254")]
    [InlineData("::1")]
    public async Task GetAsync_ShouldNotSendARequest_WhenAPublicNameResolvesToAnInternalAddress(string address)
    {
        Resolve("shop.example.com", PublicAddress, IPAddress.Parse(address));

        var result = await Get();

        result.Should().BeNull();
        _handler.Requests.Should().BeEmpty();
    }

    [Fact]
    public async Task GetAsync_ShouldFollowARedirect_AndCheckTheNewHost()
    {
        Resolve("shop.example.com", PublicAddress);
        Resolve("www.example.com", PublicAddress);
        _handler.Respond = request => request.RequestUri!.Host == "shop.example.com" ? Redirect("https://www.example.com/b") : Content("text/html", [3]);

        var result = await Get();

        result!.Address.Should().Be(new Uri("https://www.example.com/b"));
        _handler.Requests.Should().Equal(PageUrl, "https://www.example.com/b");
    }

    [Fact]
    public async Task GetAsync_ShouldRefuseARedirectToTheLocalNetwork()
    {
        Resolve("shop.example.com", PublicAddress);
        _handler.Respond = _ => Redirect("http://192.168.1.10/admin");

        var result = await Get();

        result.Should().BeNull();
        _handler.Requests.Should().Equal(PageUrl);
    }

    [Fact]
    public async Task GetAsync_ShouldStop_AfterTooManyRedirects()
    {
        Resolve("shop.example.com", PublicAddress);
        _handler.Respond = _ => Redirect(PageUrl);

        var result = await Get();

        result.Should().BeNull();
        _handler.Requests.Should().HaveCount(PublicWebClient.MaxRedirects + 1);
    }

    [Fact]
    public async Task GetAsync_ShouldReturnNull_ForAnotherMediaTypeATooLargeBodyOrAnError()
    {
        Resolve("shop.example.com", PublicAddress);

        _handler.Respond = _ => Content("application/pdf", [1]);
        (await Get()).Should().BeNull();
        _handler.Respond = _ => Content("text/html", new byte[101]);
        (await Get()).Should().BeNull();
        _handler.Respond = _ => new HttpResponseMessage(HttpStatusCode.Forbidden);
        (await Get()).Should().BeNull();
        _handler.Respond = _ => throw new HttpRequestException("down");
        (await Get()).Should().BeNull();
    }

    [Fact]
    public async Task GetAsync_ShouldReturnNull_WhenTheHostDoesNotResolve()
    {
        _resolverMock.Setup(x => x.ResolveAsync("shop.example.com", It.IsAny<CancellationToken>())).ThrowsAsync(new SocketException());

        (await Get()).Should().BeNull();
    }

    private Task<PublicWebResponse?> Get() => _client.GetAsync(PageUrl, "text/", 100, TestContext.Current.CancellationToken);

    private void Resolve(string host, params IPAddress[] addresses) =>
        _resolverMock.Setup(x => x.ResolveAsync(host, It.IsAny<CancellationToken>())).ReturnsAsync(addresses);

    private static HttpResponseMessage Content(string mediaType, byte[] body)
    {
        var content = new ByteArrayContent(body);
        content.Headers.ContentType = new MediaTypeHeaderValue(mediaType);
        return new HttpResponseMessage(HttpStatusCode.OK) { Content = content };
    }

    private static HttpResponseMessage Redirect(string location)
    {
        var response = new HttpResponseMessage(HttpStatusCode.Found);
        response.Headers.Location = new Uri(location);
        return response;
    }

    private sealed class StubHandler : HttpMessageHandler
    {
        public Func<HttpRequestMessage, HttpResponseMessage> Respond { get; set; } = _ => new HttpResponseMessage(HttpStatusCode.NotFound);
        public List<string> Requests { get; } = [];
        public List<IPAddress[]> Pinned { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request.RequestUri!.AbsoluteUri);
            Pinned.Add(request.Options.TryGetValue(PinnedAddressConnector.PinnedAddresses, out var addresses) ? addresses : []);
            return Task.FromResult(Respond(request));
        }
    }
}
