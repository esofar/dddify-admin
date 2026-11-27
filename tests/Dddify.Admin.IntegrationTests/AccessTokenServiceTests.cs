using Dddify.Admin.Infrastructure.Authentication;
using Dddify.Timing;
using Microsoft.Extensions.Options;
using System.IdentityModel.Tokens.Jwt;

namespace Dddify.Admin.IntegrationTests;

public class AccessTokenServiceTests
{
    [Fact]
    public void Generate_Returns_The_Expiration_Encoded_In_The_Token()
    {
        var issuedAt = DateTimeOffset.FromUnixTimeSeconds(1_800_000_000);
        var clock = new FixedClock(issuedAt.AddMilliseconds(500));
        var options = new JwtOptions
        {
            Issuer = "test-issuer",
            Audience = "test-audience",
            Secret = new string('x', 32),
            AccessTokenMinutes = 13
        };
        var service = new AccessTokenService(clock, Options.Create(options));

        var result = service.Generate(Guid.NewGuid());
        var token = new JwtSecurityTokenHandler().ReadJwtToken(result.Value);

        Assert.Equal(options.AccessTokenMinutes, result.AccessTokenMinutes);
        Assert.Equal(issuedAt.AddMinutes(options.AccessTokenMinutes), result.ExpiresAt);
        Assert.Equal(result.ExpiresAt.UtcDateTime, token.ValidTo);
    }

    private sealed class FixedClock(DateTimeOffset utcNow) : IClock
    {
        public DateTimeOffset Now => utcNow;
        public DateTimeOffset UtcNow => utcNow;
    }
}
