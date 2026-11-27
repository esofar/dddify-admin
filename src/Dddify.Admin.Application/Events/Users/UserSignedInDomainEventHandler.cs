using Dddify.Admin.Application.Commands.Sessions;
using Dddify.Admin.Domain.Events.Users;

namespace Dddify.Admin.Application.Events.Users;

public class UserSignedInDomainEventHandler(ISender sender) : IDomainEventHandler<UserSignedInDomainEvent>
{
    public Task Handle(UserSignedInDomainEvent @event, CancellationToken cancellationToken)
    {
        var session = @event.Session;
        return sender.Send(
            new CreateSessionCommand(
                @event.UserId,
                session.DeviceId,
                session.DeviceName,
                session.IpAddress,
                session.UserAgent,
                session.RefreshTokenHash,
                session.RefreshTokenExpiresAt,
                @event.SignedInAt,
                session.IsPersistent),
            cancellationToken);
    }
}
