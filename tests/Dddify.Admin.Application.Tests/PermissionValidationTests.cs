using Dddify.Admin.Application.Commands.Permissions;

namespace Dddify.Admin.Application.Tests;

public class PermissionValidationTests
{
    [Theory]
    [InlineData("system", 0, true)]
    [InlineData("system:user2:reset-password", 999, true)]
    [InlineData("system::user", 0, false)]
    [InlineData("system:1user", 0, false)]
    [InlineData("system:user-", 0, false)]
    [InlineData("System", 0, false)]
    [InlineData("system", -1, false)]
    [InlineData("system", 1000, false)]
    public void CreateAndUpdateApplyTheSameRules(string code, int order, bool valid)
    {
        var create = new CreatePermissionCommand(null, code, "Users", "Menu", order);
        var update = new UpdatePermissionCommand(Guid.NewGuid(), null, code, "Users", "Menu", order);

        Assert.Equal(valid, new CreatePermissionCommandValidator().Validate(create).IsValid);
        Assert.Equal(valid, new UpdatePermissionCommandValidator().Validate(update).IsValid);
    }
}
