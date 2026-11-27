using Dddify.Admin.Domain.Aggregates.Users;

namespace Dddify.Admin.Domain.Events.Users;

public sealed record UserSignedInDomainEvent(
    Guid UserId,
    DateTimeOffset SignedInAt,
    SignInSessionDetails Session) : IDomainEvent;
