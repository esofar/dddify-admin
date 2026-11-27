using Dddify.Admin.Application.Dtos.Auths;
using Dddify.Admin.Application.Exceptions.Users;
using Dddify.Admin.Domain.Aggregates.Users;

namespace Dddify.Admin.Application.Commands.Auths;

public record LoginWithPasswordCommand(
    string Email,
    string Password,
    string DeviceId,
    string DeviceName,
    string? IpAddress,
    string? UserAgent,
    bool IsPersistent) : ICommand<TokenPairDto>;

public class LoginWithPasswordCommandValidator : AbstractValidator<LoginWithPasswordCommand>
{
    public LoginWithPasswordCommandValidator()
    {
        RuleFor(v => v.Email)
            .NotEmpty()
            .MaximumLength(User.MaxEmailLength)
            .EmailAddress();

        RuleFor(x => x.Password)
            .NotEmpty()
            .MaximumLength(User.MaxPasswordLength);

        RuleFor(v => v.DeviceId)
            .NotEmpty();

        RuleFor(v => v.DeviceName)
            .NotEmpty();
    }
}

public class LoginWithPasswordCommandHandler(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IAccessTokenService accessTokenService,
    IRefreshTokenService refreshTokenService,
    IClock clock) : ICommandHandler<LoginWithPasswordCommand, TokenPairDto>
{
    public async Task<TokenPairDto> Handle(LoginWithPasswordCommand command, CancellationToken cancellationToken)
    {
        var email = command.Email.Trim().ToLowerInvariant();

        var user = await userRepository.GetByEmailAsync(email, cancellationToken);

        if (user is null || !passwordHasher.Verify(command.Password, user.PasswordHash))
        {
            throw new UserInvalidCredentialsException(command.Email);
        }

        var tokenPair = user.SignIn(() =>
        {
            var accessToken = accessTokenService.Generate(user.Id);
            var refreshToken = refreshTokenService.Generate(clock.UtcNow);

            var session = new SignInSessionDetails(
                command.DeviceId,
                command.DeviceName,
                command.IpAddress,
                command.UserAgent,
                refreshToken.Hash,
                refreshToken.ExpiresAt,
                command.IsPersistent);

            var tokens = new TokenPairDto(
                accessToken.Value,
                refreshToken.Value,
                command.IsPersistent,
                refreshToken.RefreshTokenDays);

            return (clock.UtcNow, session, tokens);
        });

        return tokenPair;
    }
}
