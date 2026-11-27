namespace Dddify.Admin.Application.Abstractions.Authentication;

/// <summary>
/// 访问令牌服务。
/// </summary>
public interface IAccessTokenService
{
    /// <summary>
    /// 为指定用户签发访问令牌并返回有效期信息。
    /// </summary>
    /// <param name="userId">用户 ID。</param>
    /// <returns>访问令牌生成结果。</returns>
    GeneratedAccessToken Generate(Guid userId);
}

/// <summary>
/// 访问令牌生成结果。
/// </summary>
/// <param name="Value">返回客户端的已签名 JWT 访问令牌。</param>
/// <param name="ExpiresAt">令牌过期时间。</param>
/// <param name="AccessTokenMinutes">配置的有效分钟数。</param>
public sealed record GeneratedAccessToken(
    string Value,
    DateTimeOffset ExpiresAt,
    int AccessTokenMinutes);
