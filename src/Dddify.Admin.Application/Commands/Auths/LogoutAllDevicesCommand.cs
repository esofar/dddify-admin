using Dddify.Admin.Domain.Aggregates.Sessions;

namespace Dddify.Admin.Application.Commands.Auths;

public record LogoutAllDevicesCommand(Guid UserId) : ICommand;

public class LogoutAllDevicesCommandValidator : AbstractValidator<LogoutAllDevicesCommand>
{
    public LogoutAllDevicesCommandValidator()
    {
        RuleFor(v => v.UserId)
            .NotEmpty();
    }
}

public class LogoutAllDevicesCommandHandler(ISessionRepository sessionRepository, IClock clock)
    : ICommandHandler<LogoutAllDevicesCommand>
{
    public Task Handle(LogoutAllDevicesCommand command, CancellationToken cancellationToken)
    {
        return sessionRepository.RevokeActiveSessionsAsync(
            command.UserId, RevocationReason.LogoutAll, clock.UtcNow, cancellationToken);
    }
}
