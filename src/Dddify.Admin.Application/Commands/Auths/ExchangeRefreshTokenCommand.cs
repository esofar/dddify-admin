using Dddify.Admin.Application.Dtos.Auths;
using Dddify.Admin.Application.Exceptions.Sessions;
using Dddify.Admin.Domain.Aggregates.Sessions;

namespace Dddify.Admin.Application.Commands.Auths;

public record ExchangeRefreshTokenCommand(
    string RefreshToken,
    string DeviceId) : ICommand<TokenPairDto>;

public class ExchangeRefreshTokenCommandValidator : AbstractValidator<ExchangeRefreshTokenCommand>
{
    public ExchangeRefreshTokenCommandValidator()
    {
        RuleFor(v => v.RefreshToken)
            .NotEmpty();

        RuleFor(v => v.DeviceId)
            .NotEmpty()
            .MaximumLength(Session.MaxDeviceIdLength);
    }
}

public class ExchangeRefreshTokenCommandHandler(
    ISessionRepository sessionRepository,
    IAccessTokenService accessTokenService,
    IRefreshTokenService refreshTokenService,
    IClock clock) : ICommandHandler<ExchangeRefreshTokenCommand, TokenPairDto>
{
    public async Task<TokenPairDto> Handle(ExchangeRefreshTokenCommand command, CancellationToken cancellationToken)
    {
        var refreshTokenHash = refreshTokenService.Hash(command.RefreshToken);

        var session = await sessionRepository.GetByRefreshTokenHashAsync(refreshTokenHash, command.DeviceId, cancellationToken)
            ?? throw new SessionInvalidRefreshTokenException();

        var now = clock.UtcNow;

        if (session.MatchesPreviousToken(refreshTokenHash))
        {
            await sessionRepository.RevokeActiveSessionsAsync(session.UserId, RevocationReason.RefreshTokenReuse, now, cancellationToken);
            throw new SessionRefreshTokenReusedException(session.UserId);
        }

        if (!session.MatchesCurrentToken(refreshTokenHash) || !session.IsActive(now))
        {
            throw new SessionInvalidRefreshTokenException();
        }

        var accessToken = accessTokenService.Generate(session.UserId);
        var refreshToken = refreshTokenService.Generate(now);

        session.RotateRefreshToken(refreshToken.Hash, refreshToken.ExpiresAt, now);

        return new TokenPairDto(accessToken.Value, refreshToken.Value, session.IsPersistent, refreshToken.RefreshTokenDays);
    }
}
