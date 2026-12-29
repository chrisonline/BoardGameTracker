using BoardGameTracker.Common.DTOs;

namespace BoardGameTracker.Core.Settings.Interfaces;

public interface ISettingsService
{
    Task<UIResourceDto> GetSettingsAsync();
    Task<UIResourceDto> UpdateSettingsAsync(UIResourceDto model);
    Task<string?> GetBggApiKeyAsync();
    Task<bool> IsBggEnabled();
    Task<(string? Token, string Model)> GetClaudeSettingsAsync();
    Task<(string? BaseUrl, string? ApiKey)> GetChangeDetectionSettingsAsync();
}
