using Dddify.Admin.Domain.Aggregates.Permissions;

namespace Dddify.Admin.Domain.Repositories;

public interface IPermissionRepository : IRepository<Permission, Guid>
{
    Task<Permission?> GetByCodeAsync(string code, CancellationToken cancellationToken = default);
    Task<bool> IsCodeUniqueAsync(string code, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<bool> IsNameUniqueAsync(string name, Guid? parentId, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<bool> IsDescendantOfAsync(Guid ancestorId, Guid descendantId, CancellationToken cancellationToken = default);
}
