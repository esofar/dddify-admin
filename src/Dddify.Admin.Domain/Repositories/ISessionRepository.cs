using Dddify.Admin.Domain.Aggregates.Sessions;

namespace Dddify.Admin.Domain.Repositories;

public interface ISessionRepository : IRepository<Session, Guid>
{
    Task<Session?> GetByRefreshTokenHashAsync(string refreshTokenHash, string deviceId, CancellationToken cancellationToken = default);

    Task<IEnumerable<Session>> GetActiveSessionsAsync(Guid userId, DateTimeOffset now, CancellationToken cancellationToken = default);

    Task<Session?> GetActiveSessionAsync(Guid userId, string deviceId, DateTimeOffset now, CancellationToken cancellationToken = default);

    /// <summary>撤销指定用户的所有有效会话。</summary>
    Task RevokeActiveSessionsAsync(Guid userId, RevocationReason reason, DateTimeOffset now, CancellationToken cancellationToken = default);

    /// <summary>撤销指定用户在指定设备上的有效会话，最多撤销一条。</summary>
    Task RevokeActiveSessionsAsync(Guid userId, string deviceId, RevocationReason reason, DateTimeOffset now, CancellationToken cancellationToken = default);

    Task DeleteExpiredOrRevokedSessionsAsync(DateTimeOffset expiresBefore, DateTimeOffset revokedBefore, CancellationToken cancellationToken = default);
}
