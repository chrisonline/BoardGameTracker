using System.ComponentModel;
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using BoardGameTracker.Core.Configuration.Interfaces;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using Microsoft.Extensions.Logging;

namespace BoardGameTracker.Core.Games.Lookup;

public sealed class ClaudeCli : IClaudeCli, IDisposable
{
    public const string ExecutableName = "claude";
    public static readonly TimeSpan Timeout = TimeSpan.FromMinutes(2);
    private const int MaxLoggedCharacters = 300;

    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly IEnvironmentProvider _environmentProvider;
    private readonly ILogger<ClaudeCli> _logger;

    public ClaudeCli(IEnvironmentProvider environmentProvider, ILogger<ClaudeCli> logger)
    {
        _environmentProvider = environmentProvider;
        _logger = logger;
    }

    public async Task<ClaudeCliResult> RunAsync(ClaudeCliRequest request, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(Timeout);
            var workingDirectory = Path.Combine(Path.GetTempPath(), "bgt-claude");
            Directory.CreateDirectory(workingDirectory);
            var startInfo = CreateStartInfo(request, _environmentProvider.ClaudeCodeToken ?? string.Empty, _environmentProvider.GameLookupModel, workingDirectory);
            var output = await ExecuteAsync(startInfo, request.Input, timeout.Token);
            var result = ParseOutput(output);
            if (result.Status != ClaudeCliStatus.Ok)
            {
                _logger.LogWarning("Claude Code did not answer ({Status}): {Output}", result.Status, Shorten(output));
            }

            return result;
        }
        catch (OperationCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "Claude Code took longer than {Timeout} seconds", Timeout.TotalSeconds);
            return new ClaudeCliResult(ClaudeCliStatus.Failed);
        }
        catch (Exception ex) when (ex is Win32Exception or IOException or UnauthorizedAccessException)
        {
            _logger.LogError(ex, "Could not run Claude Code");
            return new ClaudeCliResult(ClaudeCliStatus.Failed);
        }
        finally
        {
            _gate.Release();
        }
    }

    public void Dispose()
    {
        _gate.Dispose();
    }

    public static ProcessStartInfo CreateStartInfo(ClaudeCliRequest request, string token, string model, string workingDirectory)
    {
        var startInfo = new ProcessStartInfo(ExecutableName)
        {
            WorkingDirectory = workingDirectory,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardInputEncoding = new UTF8Encoding(false),
            StandardOutputEncoding = Encoding.UTF8,
            UseShellExecute = false,
            CreateNoWindow = true
        };

        string[] arguments =
        [
            "-p",
            "--model", model,
            "--restricted",
            "--strict-mcp-config",
            "--disable-slash-commands",
            "--no-session-persistence",
            "--tools", "WebSearch",
            "--allowedTools", "WebSearch",
            "--permission-mode", "dontAsk",
            "--system-prompt", request.SystemPrompt,
            "--output-format", "json",
            "--json-schema", request.JsonSchema
        ];
        foreach (var argument in arguments)
        {
            startInfo.ArgumentList.Add(argument);
        }

        var path = Environment.GetEnvironmentVariable("PATH");
        startInfo.Environment.Clear();
        startInfo.Environment["PATH"] = path;
        startInfo.Environment["HOME"] = workingDirectory;
        startInfo.Environment["CLAUDE_CODE_OAUTH_TOKEN"] = token;
        startInfo.Environment["CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC"] = "1";
        startInfo.Environment["DISABLE_AUTOUPDATER"] = "1";
        return startInfo;
    }

    public static ClaudeCliResult ParseOutput(string output)
    {
        try
        {
            using var document = JsonDocument.Parse(output);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
            {
                return new ClaudeCliResult(ClaudeCliStatus.Failed);
            }

            if (root.TryGetProperty("is_error", out var isError) && isError.ValueKind == JsonValueKind.True)
            {
                return new ClaudeCliResult(ErrorStatus(root));
            }

            return root.TryGetProperty("structured_output", out var structured) && structured.ValueKind == JsonValueKind.Object
                ? new ClaudeCliResult(ClaudeCliStatus.Ok, structured.Clone())
                : new ClaudeCliResult(ClaudeCliStatus.Failed);
        }
        catch (JsonException)
        {
            return new ClaudeCliResult(ClaudeCliStatus.Failed);
        }
    }

    private static ClaudeCliStatus ErrorStatus(JsonElement root)
    {
        if (!root.TryGetProperty("api_error_status", out var status) || status.ValueKind != JsonValueKind.Number || !status.TryGetInt32(out var code))
        {
            return ClaudeCliStatus.Failed;
        }

        return code switch
        {
            401 or 403 => ClaudeCliStatus.Unauthorized,
            429 => ClaudeCliStatus.LimitReached,
            _ => ClaudeCliStatus.Failed
        };
    }

    private static async Task<string> ExecuteAsync(ProcessStartInfo startInfo, string input, CancellationToken cancellationToken)
    {
        using var process = new Process { StartInfo = startInfo };
        process.Start();
        try
        {
            var output = process.StandardOutput.ReadToEndAsync(cancellationToken);
            var error = process.StandardError.ReadToEndAsync(cancellationToken);
            await process.StandardInput.WriteAsync(input.AsMemory(), cancellationToken);
            process.StandardInput.Close();
            await process.WaitForExitAsync(cancellationToken);
            var text = await output;
            var errorText = await error;
            return string.IsNullOrWhiteSpace(text) ? errorText : text;
        }
        finally
        {
            if (!process.HasExited)
            {
                process.Kill(entireProcessTree: true);
            }
        }
    }

    private static string Shorten(string output)
    {
        var text = output;
        try
        {
            using var document = JsonDocument.Parse(output);
            if (document.RootElement.ValueKind == JsonValueKind.Object
                && document.RootElement.TryGetProperty("result", out var result)
                && result.ValueKind == JsonValueKind.String)
            {
                text = result.GetString() ?? string.Empty;
            }
        }
        catch (JsonException)
        {
            text = output;
        }

        return text.Length <= MaxLoggedCharacters ? text : text[..MaxLoggedCharacters];
    }
}
