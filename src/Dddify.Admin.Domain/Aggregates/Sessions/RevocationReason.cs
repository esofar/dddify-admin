namespace Dddify.Admin.Domain.Aggregates.Sessions;

public enum RevocationReason
{
    Unknown = 0,
    Logout = 1,
    LogoutAll = 2,
    Replaced = 3,
    RefreshTokenReuse = 4,
    UserDisabled = 5,
    UserDeleted = 6,
    PasswordReset = 7
}
