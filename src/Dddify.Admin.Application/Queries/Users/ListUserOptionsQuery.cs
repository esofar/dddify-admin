using Dddify.Admin.Application.Dtos.Users;
using Dddify.Admin.Domain.Aggregates.Users;

namespace Dddify.Admin.Application.Queries.Users;

public sealed record ListUserOptionsQuery(int Current, int PageSize, string? Keyword)
    : IQuery<IPagedResult<UserOptionDto>>;

public sealed class ListUserOptionsQueryHandler(IUserRepository userRepository)
    : IQueryHandler<ListUserOptionsQuery, IPagedResult<UserOptionDto>>
{
    public async Task<IPagedResult<UserOptionDto>> Handle(
        ListUserOptionsQuery query, CancellationToken cancellationToken)
    {
        var keyword = query.Keyword?.Trim();

        return await userRepository.AsQueryable()
            .AsNoTracking()
            .Where(user => user.Status == UserStatus.Enabled)
            .WhereIf(!string.IsNullOrEmpty(keyword),
                user => user.Name.Contains(keyword!) || user.Department.Name.Contains(keyword!))
            .OrderBy(user => user.Name)
            .ThenBy(user => user.Id)
            .Select(user => new UserOptionDto(user.Id, user.Name, user.Avatar, user.Department.Name))
            .ToPagedResultAsync(query.Current, query.PageSize, cancellationToken);
    }
}
