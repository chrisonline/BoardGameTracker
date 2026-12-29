using Ardalis.GuardClauses;
using BoardGameTracker.Common.Entities;
using BoardGameTracker.Common.Enums;

namespace BoardGameTracker.Common.Extensions;

public static class PersonExtensions
{
    public static void ReplaceOfType(this ICollection<Person> people, PersonType type, IReadOnlyCollection<Person> wanted)
    {
        Guard.Against.Null(wanted);
        foreach (var person in people.Where(p => p.Type == type && wanted.All(x => x.Name != p.Name)).ToList())
        {
            people.Remove(person);
        }

        foreach (var person in wanted.Where(x => x.Type == type && people.All(p => p.Name != x.Name || p.Type != type)).ToList())
        {
            people.Add(person);
        }
    }

    public static List<string> NamesOf(this IEnumerable<Person> people, PersonType type)
    {
        return people.Where(p => p.Type == type).Select(p => p.Name).ToList();
    }
}
