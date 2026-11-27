namespace Dddify.Admin.Domain.Aggregates.Users;

public sealed record SignInSessionDetails(
    string DeviceId,
    string DeviceName,
    string? IpAddress,
    string? UserAgent,
    string RefreshTokenHash,
    DateTimeOffset RefreshTokenExpiresAt,
    bool IsPersistent);
