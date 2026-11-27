using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace Dddify.Admin.Infrastructure.Authentication;

[ScopedDependency(RegistrationMode.AsMatchingInterface)]
public class AccessTokenService(IClock clock, IOptions<JwtOptions> jwtOptions) : IAccessTokenService
{
    private readonly JwtOptions jwt = jwtOptions.Value;

    public GeneratedAccessToken Generate(Guid userId)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
        };

        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Secret));
        var signingCredentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);
        var now = clock.UtcNow;
        var accessTokenMinutes = jwt.AccessTokenMinutes;

        // JWT 的过期时间以 Unix 秒表示。
        var expiresAt = DateTimeOffset.FromUnixTimeSeconds(now.ToUnixTimeSeconds()).AddMinutes(accessTokenMinutes);

        var jwtSecurityToken = new JwtSecurityToken(
            issuer: jwt.Issuer,
            audience: jwt.Audience,
            claims: claims,
            notBefore: now.UtcDateTime,
            expires: expiresAt.UtcDateTime,
            signingCredentials: signingCredentials);

        var token = new JwtSecurityTokenHandler().WriteToken(jwtSecurityToken);
        return new GeneratedAccessToken(token, expiresAt, accessTokenMinutes);
    }

}
