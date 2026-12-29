using System.ComponentModel.DataAnnotations;
using BoardGameTracker.Common.Models;

namespace BoardGameTracker.Common.DTOs.Commands;

public abstract class GameDetailsCommand : IValidatableObject
{
    private const int MaxPeople = 300;
    private const int MaxPersonNameLength = 200;

    [Range(-5000, 9999)]
    public int? YearPublished { get; set; }

    public string? Description { get; set; }

    [Range(1, int.MaxValue)]
    public int? MinPlayers { get; set; }

    [Range(1, int.MaxValue)]
    public int? MaxPlayers { get; set; }

    [Range(1, int.MaxValue)]
    public int? MinPlayTime { get; set; }

    [Range(1, int.MaxValue)]
    public int? MaxPlayTime { get; set; }

    [Range(1, 120)]
    public int? MinAge { get; set; }

    [Range(0, 10)]
    public double? Rating { get; set; }

    [Range(0, 5)]
    public double? Weight { get; set; }

    [MaxLength(MaxPeople)]
    public string[]? Designers { get; set; }

    [MaxLength(MaxPeople)]
    public string[]? Publishers { get; set; }

    public bool NamesPeople()
    {
        return Designers != null || Publishers != null;
    }

    public GameDetails ToDetails()
    {
        return new GameDetails
        {
            Description = Description,
            YearPublished = YearPublished,
            MinPlayers = MinPlayers,
            MaxPlayers = MaxPlayers,
            MinPlayTime = MinPlayTime,
            MaxPlayTime = MaxPlayTime,
            MinAge = MinAge,
            Rating = Rating,
            Weight = Weight
        };
    }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        foreach (var result in ValidateRange(MinPlayers, MaxPlayers, nameof(MinPlayers), nameof(MaxPlayers), Constants.Errors.PlayerRangeIncomplete))
        {
            yield return result;
        }

        foreach (var result in ValidateRange(MinPlayTime, MaxPlayTime, nameof(MinPlayTime), nameof(MaxPlayTime), Constants.Errors.PlayTimeRangeIncomplete))
        {
            yield return result;
        }

        foreach (var (names, member) in new[] { (Designers, nameof(Designers)), (Publishers, nameof(Publishers)) })
        {
            if ((names ?? []).Any(name => name is null || name.Length > MaxPersonNameLength))
            {
                yield return new ValidationResult($"Every name in {member} needs at most {MaxPersonNameLength} characters.", [member]);
            }
        }

        if (YearPublished > DateTime.UtcNow.Year + 1)
        {
            yield return new ValidationResult(Constants.Errors.YearPublishedTooLate, [nameof(YearPublished)]);
        }
    }

    private static IEnumerable<ValidationResult> ValidateRange(int? min, int? max, string minName, string maxName, string incompleteError)
    {
        if (min.HasValue != max.HasValue)
        {
            yield return new ValidationResult(incompleteError, [minName, maxName]);
        }
        else if (min > max)
        {
            yield return new ValidationResult(Constants.Errors.RangeMinAboveMax, [minName, maxName]);
        }
    }
}
