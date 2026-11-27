using Dddify;
using Dddify.Admin.Application.Abstractions.Authentication;
using Dddify.Admin.Application.Abstractions.Email;
using Dddify.Admin.Application.Abstractions.Identifiers;
using Dddify.Admin.Application.Abstractions.Security;
using Dddify.Admin.Application.Commands.Auths;
using Dddify.Admin.Application.Dtos.Auths;
using Dddify.Admin.Domain.Aggregates.Sessions;
using Dddify.Admin.Domain.Aggregates.Users;
using Dddify.Admin.Domain.Repositories;
using Dddify.Admin.Infrastructure.Authentication;
using Dddify.Admin.Infrastructure.Identifiers;
using Dddify.Admin.Infrastructure.Persistence;
using Dddify.Admin.Infrastructure.Persistence.Repositories;
using Dddify.Admin.Infrastructure.Security;
using MediatR;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.Extensions.DependencyInjection;

namespace Dddify.Admin.IntegrationTests;

public class LoginTransactionTests
{
    private const string Email = "member@example.com";
    private const string Password = "Password123";
    private const string VerificationCode = "012345";
    private const string DeviceId = "device";

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(true, true)]
    public async Task Login_Time_And_Session_Changes_Commit_Or_Roll_Back_Together(
        bool useVerificationCode, bool rejectSessionInsert)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var services = CreateServices(connection);

        var previousLogin = DateTimeOffset.FromUnixTimeSeconds(DateTimeOffset.UtcNow.ToUnixTimeSeconds()).AddDays(-1);
        var userId = Guid.NewGuid();
        var oldSessionId = Guid.NewGuid();
        await using (var scope = services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            await db.Database.EnsureCreatedAsync();

            var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
            var user = new User(userId, passwordHasher.Hash(Password), "Member", null, UserGender.Male,
                null, Email, "13800138000", Guid.NewGuid(), "Department");
            db.Users.Add(user);
            db.Entry(user).Property(u => u.LastLoginAt).CurrentValue = previousLogin;
            db.Sessions.Add(new Session(oldSessionId, userId, DeviceId, "browser", null, null,
                "old-refresh-hash", previousLogin.AddDays(7), previousLogin, true));
            await db.SaveChangesAsync();

            if (rejectSessionInsert)
            {
                await db.Database.ExecuteSqlRawAsync("""
                    CREATE TRIGGER reject_session_insert BEFORE INSERT ON sys_session
                    BEGIN
                        SELECT RAISE(ABORT, 'session insert rejected');
                    END;
                    """);
            }
        }

        string? refreshTokenHash = null;
        await using (var scope = services.CreateAsyncScope())
        {
            var sender = scope.ServiceProvider.GetRequiredService<ISender>();
            IRequest<TokenPairDto> command = useVerificationCode
                ? new LoginWithVerificationCodeCommand(Email, VerificationCode, DeviceId, "browser", null, null, true)
                : new LoginWithPasswordCommand(Email, Password, DeviceId, "browser", null, null, true);

            if (rejectSessionInsert)
            {
                var error = await Assert.ThrowsAsync<DbUpdateException>(() => sender.Send(command));
                Assert.Contains("session insert rejected", Assert.IsType<SqliteException>(error.InnerException).Message);
            }
            else
            {
                var tokens = await sender.Send(command);
                var refreshTokens = scope.ServiceProvider.GetRequiredService<IRefreshTokenService>();
                refreshTokenHash = refreshTokens.Hash(tokens.RefreshToken);
            }
        }

        await using var resultScope = services.CreateAsyncScope();
        var resultDb = resultScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var lastLogin = await resultDb.Users.Where(u => u.Id == userId).Select(u => u.LastLoginAt).SingleAsync();
        var sessions = await resultDb.Sessions.Where(s => s.UserId == userId).ToListAsync();
        var oldSession = Assert.Single(sessions, s => s.Id == oldSessionId);

        if (rejectSessionInsert)
        {
            Assert.Equal(previousLogin, lastLogin);
            Assert.Null(oldSession.RevokedAt);
            Assert.Single(sessions);
        }
        else
        {
            var newSession = Assert.Single(sessions, s => s.Id != oldSessionId);
            Assert.True(lastLogin > previousLogin);
            Assert.Equal(lastLogin, oldSession.RevokedAt);
            Assert.Equal(lastLogin, newSession.LastSeenAt);
            Assert.Equal(refreshTokenHash, newSession.RefreshTokenHash);
            Assert.Null(newSession.RevokedAt);
        }
    }

    private static ServiceProvider CreateServices(SqliteConnection connection)
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDddify(options =>
        {
            options.ScanAssemblies(typeof(LoginWithPasswordCommand).Assembly);
            options.AddTiming();
            options.AddDbContextWithUnitOfWork<ApplicationDbContext, SqliteApplicationDbContext>(
                db => db.UseSqlite(connection));
        });
        services.Configure<JwtOptions>(options =>
        {
            options.Issuer = "login-tests";
            options.Audience = "login-tests";
            options.Secret = new string('x', 32);
        });
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<ISessionRepository, SessionRepository>();
        services.AddScoped<IAccessTokenService, AccessTokenService>();
        services.AddScoped<IRefreshTokenService, RefreshTokenService>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IGuidGenerator, GuidGenerator>();
        services.AddSingleton<IEmailVerificationCodeService, TestVerificationCodes>();
        return services.BuildServiceProvider();
    }

    private sealed class SqliteApplicationDbContext(DbContextOptions<SqliteApplicationDbContext> options)
        : ApplicationDbContext(options)
    {
        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
        {
            base.ConfigureConventions(configurationBuilder);
            // SQLite compares the numeric representation in the active-session query.
            configurationBuilder.Properties<DateTimeOffset>().HaveConversion<DateTimeOffsetToBinaryConverter>();
        }
    }

    private sealed class TestVerificationCodes : IEmailVerificationCodeService
    {
        public Task<bool> VerifyAsync(string email, string code, CancellationToken cancellationToken) =>
            Task.FromResult(email == Email && code == VerificationCode);

        public Task<GeneratedEmailVerificationCode> CreateAsync(
            string email, string? ipAddress, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task RemoveAsync(string email, string code, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
    }
}
