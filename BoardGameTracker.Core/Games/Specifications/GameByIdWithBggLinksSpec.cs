using Ardalis.Specification;
using BoardGameTracker.Common.Entities;

namespace BoardGameTracker.Core.Games.Specifications;

public sealed class GameByIdWithBggLinksSpec : SingleResultSpecification<Game>
{
    public GameByIdWithBggLinksSpec(int id)
    {
        Query
            .Where(x => x.Id == id)
            .Include(x => x.Categories)
            .Include(x => x.Mechanics)
            .Include(x => x.People);
    }
}
