using Dddify.Admin.Application.Commands.Departments;
using Dddify.Admin.Application.Commands.Permissions;
using Dddify.Admin.Application.Commands.Roles;
using Dddify.Admin.Application.Commands.Users;
using Dddify.Admin.Domain.Aggregates.Permissions;
using Dddify.Admin.Infrastructure.Identifiers;
using Dddify.Admin.Infrastructure.Persistence;
using Dddify.Admin.Infrastructure.Persistence.Repositories;
using Dddify.Admin.Infrastructure.Security;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using System.Data.Common;

namespace Dddify.Admin.IntegrationTests;

public class RepositoryCancellationTests
{
    [Fact]
    public Task User_Lookup_And_Uniqueness_Queries_Use_The_Cancellation_Token() =>
        AssertQueriesUseCancellationTokenAsync(3, async (db, cancellationToken) =>
        {
            const string email = "cancellation@example.com";
            var repository = new UserRepository(db);
            await repository.GetByEmailAsync(email, cancellationToken);
            var handler = new CreateUserCommandHandler(repository, new GuidGenerator(), new PasswordHasher());
            await handler.Handle(new CreateUserCommand(
                "Password123", "Member", null, "Male", null, email, "13800138000",
                Guid.NewGuid(), "Department", [new RoleEntry(Guid.NewGuid(), "Member")]), cancellationToken);
        });

    [Fact]
    public Task Department_Name_Query_Uses_The_Handler_Cancellation_Token() =>
        AssertQueriesUseCancellationTokenAsync(1, async (db, cancellationToken) =>
        {
            var handler = new CreateDepartmentCommandHandler(
                new DepartmentRepository(db), new GuidGenerator(), new ShortCodeGenerator());
            await handler.Handle(new CreateDepartmentCommand(null, "New department", "Group",
                Guid.NewGuid(), "Leader", true, 0), cancellationToken);
        });

    [Fact]
    public Task Role_Name_Query_Uses_The_Handler_Cancellation_Token() =>
        AssertQueriesUseCancellationTokenAsync(1, async (db, cancellationToken) =>
        {
            var handler = new CreateRoleCommandHandler(new RoleRepository(db), new GuidGenerator());
            await handler.Handle(new CreateRoleCommand("New role", false, 0, null), cancellationToken);
        });

    [Fact]
    public Task Permission_Uniqueness_And_Hierarchy_Queries_Use_The_Handler_Cancellation_Token() =>
        AssertQueriesUseCancellationTokenAsync(5, async (db, cancellationToken) =>
        {
            var parent = new Permission(Guid.NewGuid(), null, "test:parent", "Parent", PermissionType.Catalog, 0);
            var permission = new Permission(Guid.NewGuid(), parent.Id, "test:menu", "Menu", PermissionType.Menu, 0);
            db.Permissions.AddRange(parent, permission);
            await db.SaveChangesAsync();
            db.ChangeTracker.Clear();

            var repository = new PermissionRepository(db);
            var handler = new UpdatePermissionCommandHandler(repository);
            await handler.Handle(new UpdatePermissionCommand(
                permission.Id, parent.Id, permission.Code, "Updated menu", "Menu", 0), cancellationToken);
            await repository.GetByCodeAsync(permission.Code, cancellationToken);
        });

    private static async Task AssertQueriesUseCancellationTokenAsync(
        int expectedQueryCount, Func<ApplicationDbContext, CancellationToken, Task> execute)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(connection);
        await using (var setup = new ApplicationDbContext(options.Options))
        {
            await setup.Database.EnsureCreatedAsync();
        }

        using var cancellation = new CancellationTokenSource();
        var interceptor = new QueryCancellationInterceptor();
        await using var db = new ApplicationDbContext(options.AddInterceptors(interceptor).Options);
        await execute(db, cancellation.Token);

        Assert.Equal(expectedQueryCount, interceptor.Tokens.Count);
        Assert.All(interceptor.Tokens, token => Assert.Equal(cancellation.Token, token));
    }

    private sealed class QueryCancellationInterceptor : DbCommandInterceptor
    {
        public List<CancellationToken> Tokens { get; } = [];

        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command,
            CommandEventData eventData,
            InterceptionResult<DbDataReader> result,
            CancellationToken cancellationToken = default)
        {
            if (eventData.CommandSource == CommandSource.LinqQuery)
            {
                Tokens.Add(cancellationToken);
            }

            return base.ReaderExecutingAsync(command, eventData, result, cancellationToken);
        }
    }
}
