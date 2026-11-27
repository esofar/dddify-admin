using Dddify.Admin.Domain.Aggregates.Sessions;

namespace Dddify.Admin.Application.Commands.Auths;

public record LogoutCurrentDeviceCommand(
    Guid UserId,
    string DeviceId) : ICommand;

public class LogoutCurrentDeviceCommandValidator : AbstractValidator<LogoutCurrentDeviceCommand>
{
    public LogoutCurrentDeviceCommandValidator()
    {
        RuleFor(v => v.UserId)
            .NotEmpty();

        RuleFor(v => v.DeviceId)
            .NotEmpty()
            .MaximumLength(Session.MaxDeviceIdLength);
    }
}

public class LogoutCurrentDeviceCommandHandler(ISessionRepository sessionRepository, IClock clock)
    : ICommandHandler<LogoutCurrentDeviceCommand>
{
    public Task Handle(LogoutCurrentDeviceCommand command, CancellationToken cancellationToken)
    {
        return sessionRepository.RevokeActiveSessionsAsync(
            command.UserId, command.DeviceId, RevocationReason.Logout, clock.UtcNow, cancellationToken);
    }
}
