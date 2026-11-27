using Dddify.Admin.Domain.Aggregates.Sessions;
using Dddify.Admin.Infrastructure.Persistence;
using Dddify.Admin.Infrastructure.Persistence.Migrations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Dddify.Admin.IntegrationTests;

public class RevocationReasonTests
{
    [Fact]
    public async Task Revocation_Reason_Round_Trips_As_An_Integer()
    {
        await using var db = CreateSqliteContext();
        await db.Database.OpenConnectionAsync();
        await db.Database.EnsureCreatedAsync();
        var now = DateTimeOffset.UtcNow;
        var session = CreateSession(now);
        session.Revoke(RevocationReason.UserDisabled, now);
        db.Sessions.Add(session);
        await db.SaveChangesAsync();

        Assert.Equal((int)RevocationReason.UserDisabled, await ReadStoredReasonAsync(db));
        db.ChangeTracker.Clear();
        Assert.Equal(RevocationReason.UserDisabled, (await db.Sessions.SingleAsync()).RevokedReason);
    }

    [Theory]
    [InlineData("logout", RevocationReason.Logout)]
    [InlineData("logout_all", RevocationReason.LogoutAll)]
    [InlineData("replaced_by_new_login", RevocationReason.Replaced)]
    [InlineData("refresh_token_reuse_detected", RevocationReason.RefreshTokenReuse)]
    [InlineData("user_disabled", RevocationReason.UserDisabled)]
    [InlineData("user_deleted", RevocationReason.UserDeleted)]
    [InlineData("password_reset", RevocationReason.PasswordReset)]
    [InlineData(null, null)]
    [InlineData("unrecognized_legacy_reason", RevocationReason.Unknown)]
    public async Task Migration_Converts_And_Restores_Legacy_Reasons(
        string? code, RevocationReason? expectedReason)
    {
        await using var db = CreateSqliteContext();
        await db.Database.OpenConnectionAsync();
        await db.Database.ExecuteSqlRawAsync("CREATE TABLE sys_session (revoked_reason varchar(100) NULL)");
        await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO sys_session (revoked_reason) VALUES ({code})");
        var migration = new StoreSessionRevocationReasonAsInteger();
        var sqlGenerator = db.GetService<IMigrationsSqlGenerator>();

        foreach (var command in sqlGenerator.Generate(migration.UpOperations))
        {
            await db.Database.ExecuteSqlRawAsync(command.CommandText);
        }

        Assert.Equal((int?)expectedReason, await ReadStoredReasonAsync(db));
        var archivedCode = await db.Database.SqlQueryRaw<string?>(
            """SELECT legacy_revoked_reason AS "Value" FROM sys_session""").SingleAsync();
        Assert.Equal(expectedReason == RevocationReason.Unknown ? code : null, archivedCode);

        foreach (var command in sqlGenerator.Generate(migration.DownOperations))
        {
            await db.Database.ExecuteSqlRawAsync(command.CommandText);
        }

        var restoredCode = await db.Database.SqlQueryRaw<string?>(
            """SELECT revoked_reason AS "Value" FROM sys_session""").SingleAsync();
        Assert.Equal(code, restoredCode);
    }

    [Fact]
    public void PostgreSql_Model_Matches_The_Integer_Reason_Migration()
    {
        using var db = new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseNpgsql("Host=localhost;Database=session_mapping_test")
            .UseSnakeCaseNamingConvention()
            .Options);

        var reasonColumn = db.Model.GetRelationalModel().FindTable("sys_session", null)?.FindColumn("revoked_reason");
        Assert.NotNull(reasonColumn);
        Assert.Equal("integer", reasonColumn.StoreType);
        Assert.True(reasonColumn.IsNullable);
        Assert.False(db.Database.HasPendingModelChanges());
    }

    private static ApplicationDbContext CreateSqliteContext() =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite("Data Source=:memory:")
            .UseSnakeCaseNamingConvention()
            .Options);

    private static Session CreateSession(DateTimeOffset now) =>
        new(Guid.NewGuid(), Guid.NewGuid(), "device", "browser", null, null, "test-refresh-hash",
            now.AddDays(7), now, true);

    private static Task<int?> ReadStoredReasonAsync(ApplicationDbContext db) =>
        db.Database.SqlQueryRaw<int?>("""SELECT revoked_reason AS "Value" FROM sys_session""").SingleAsync();
}
