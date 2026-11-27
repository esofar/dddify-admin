using Dddify.Admin.Application.Commands.Auths;
using Dddify.Admin.Domain.Aggregates.Sessions;

namespace Dddify.Admin.Application.Tests;

public class LogoutCommandTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Current_Device_Logout_Rejects_Blank_Device_Ids(string? deviceId)
    {
        var result = new LogoutCurrentDeviceCommandValidator().Validate(
            new LogoutCurrentDeviceCommand(Guid.NewGuid(), deviceId!));

        var error = Assert.Single(result.Errors);
        Assert.Equal(nameof(LogoutCurrentDeviceCommand.DeviceId), error.PropertyName);
    }

    [Theory]
    [InlineData(Session.MaxDeviceIdLength, true)]
    [InlineData(Session.MaxDeviceIdLength + 1, false)]
    public void Current_Device_Logout_Enforces_The_Device_Id_Length_Limit(int length, bool isValid)
    {
        var result = new LogoutCurrentDeviceCommandValidator().Validate(
            new LogoutCurrentDeviceCommand(Guid.NewGuid(), new string('d', length)));

        Assert.Equal(isValid, result.IsValid);
    }
}
