using Dddify.Admin.Application.Commands.Permissions;
using Dddify.Admin.Application.Exceptions.Permissions;
using Dddify.Admin.Domain.Aggregates.Permissions;
using Dddify.Admin.Domain.Aggregates.Roles;
using Dddify.Admin.Domain.Exceptions.Permissions;
using Dddify.Admin.Infrastructure.Identifiers;
using Dddify.Admin.Infrastructure.Persistence;
using Dddify.Admin.Infrastructure.Persistence.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Dddify.Admin.IntegrationTests;

public class PermissionCommandTests
{
    [Fact]
    public async Task RejectsChangedCodeMissingParentsAndCycles()
    {
        await using var db = await CreateDatabaseAsync();
        var repository = new PermissionRepository(db);
        var root = new Permission(Guid.NewGuid(), null, "test", "Root", PermissionType.Catalog, 0);
        var child = new Permission(Guid.NewGuid(), root.Id, "test:menu", "Child", PermissionType.Menu, 0);
        db.Permissions.AddRange(root, child);
        await db.SaveChangesAsync();

        var missing = Guid.NewGuid();
        var create = new CreatePermissionCommandHandler(repository, new GuidGenerator());
        await Assert.ThrowsAsync<ParentPermissionNotFoundException>(() =>
            create.Handle(new(missing, "test:new", "New", "Menu", 1), default));

        var update = new UpdatePermissionCommandHandler(repository);
        var command = new UpdatePermissionCommand(root.Id, null, root.Code, root.Name, "Catalog", 0);
        await Assert.ThrowsAsync<PermissionCodeImmutableException>(() =>
            update.Handle(command with { Code = "changed" }, default));
        await Assert.ThrowsAsync<ParentPermissionNotFoundException>(() =>
            update.Handle(command with { ParentId = missing }, default));
        foreach (var id in new[] { root.Id, child.Id })
        {
            await Assert.ThrowsAsync<PermissionParentCycleException>(() =>
                update.Handle(command with { ParentId = id }, default));
        }
    }

    [Fact]
    public async Task RejectsDeletionOfParentsAndAssignedPermissions()
    {
        await using var db = await CreateDatabaseAsync();
        var root = new Permission(Guid.NewGuid(), null, "test", "Root", PermissionType.Catalog, 0);
        var child = new Permission(Guid.NewGuid(), root.Id, "test:menu", "Child", PermissionType.Menu, 0);
        var role = new Role(Guid.NewGuid(), "Test role", false, 0, null);
        role.AssignPermissions([new RolePermission(role.Id, child.Id, child.Code)]);
        db.Permissions.AddRange(root, child);
        db.Roles.Add(role);
        await db.SaveChangesAsync();

        var delete = new DeletePermissionCommandHandler(new PermissionRepository(db), new RoleRepository(db));
        await Assert.ThrowsAsync<PermissionHasChildrenException>(() => delete.Handle(new(root.Id), default));
        await Assert.ThrowsAsync<PermissionAssignedToRoleException>(() => delete.Handle(new(child.Id), default));
    }

    private static async Task<ApplicationDbContext> CreateDatabaseAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite("Data Source=:memory:");
        var db = new ApplicationDbContext(options.Options);
        await db.Database.OpenConnectionAsync();
        await db.Database.EnsureCreatedAsync();
        return db;
    }
}
