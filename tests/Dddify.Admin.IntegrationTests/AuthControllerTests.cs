using Dddify.Admin.Application.Commands.Auths;
using Dddify.Admin.Application.Dtos.Auths;
using Dddify.Admin.Web.Controllers;
using Dddify.Admin.Web.Requests.Auths;
using Dddify.Timing;
using Dddify.Users;
using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Reflection;

namespace Dddify.Admin.IntegrationTests;

public class AuthControllerTests
{
    [Theory]
    [InlineData("ExchangeRefreshToken", "api/v1/auth/token/exchange")]
    [InlineData("Logout", "api/v1/auth/logout")]
    [InlineData("LogoutAll", "api/v1/auth/logout/all")]
    public async Task Auth_Action_Maps_To_The_Named_Post_Route(string endpointName, string path)
    {
        var builder = WebApplication.CreateBuilder();
        builder.Services.AddControllers().AddApplicationPart(typeof(AuthController).Assembly);
        await using var app = builder.Build();
        app.MapControllers();

        var endpoints = ((IEndpointRouteBuilder)app).DataSources
            .SelectMany(source => source.Endpoints)
            .OfType<RouteEndpoint>();
        var endpoint = Assert.Single(endpoints, route =>
            route.Metadata.GetMetadata<IEndpointNameMetadata>()?.EndpointName == endpointName);

        Assert.Equal(path, endpoint.RoutePattern.RawText);
        Assert.Equal("POST", Assert.Single(endpoint.Metadata.GetMetadata<IHttpMethodMetadata>()!.HttpMethods));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Logout_Sends_The_Scoped_Command_Before_Clearing_The_Cookie(bool allDevices)
    {
        var userId = Guid.NewGuid();
        var context = new DefaultHttpContext();
        context.Request.Headers["X-Device-Id"] = "current-device";
        object expectedCommand = allDevices
            ? new LogoutAllDevicesCommand(userId)
            : new LogoutCurrentDeviceCommand(userId, "current-device");
        var sender = Stub<ISender>((method, args) =>
        {
            Assert.Equal("Send", method.Name);
            Assert.Equal(expectedCommand, args![0]);
            Assert.False(context.Response.Headers.ContainsKey("Set-Cookie"));
            return Task.CompletedTask;
        });
        var currentUser = Stub<ICurrentUser>((method, _) => method.Name == "get_Id"
            ? userId.ToString()
            : throw new InvalidOperationException(method.Name));
        var clock = Stub<IClock>((method, _) => throw new InvalidOperationException(method.Name));
        var controller = new AuthController(sender, clock, currentUser)
        {
            ControllerContext = new ControllerContext { HttpContext = context }
        };

        await (allDevices ? controller.LogoutAllAsync(default) : controller.LogoutAsync(default));

        var cookie = Assert.Single(context.Response.GetTypedHeaders().SetCookie!);
        Assert.Equal("__Host-refresh_token", cookie.Name.Value);
        Assert.Equal(string.Empty, cookie.Value.Value);
    }

    [Theory]
    [InlineData("password", true)]
    [InlineData("password", false)]
    [InlineData("verification-code", true)]
    [InlineData("verification-code", false)]
    [InlineData("exchange", true)]
    [InlineData("exchange", false)]
    public async Task Authentication_Uses_Lifetime_From_Command_Result_For_Cookies(string flow, bool persistent)
    {
        var now = new DateTimeOffset(2026, 10, 31, 0, 0, 0, TimeSpan.Zero);
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("::ffff:203.0.113.10");
        context.Request.Headers.UserAgent = "Browser/1.0";
        context.Request.Headers.Cookie = "__Host-refresh_token=old-refresh-token";
        context.Request.Headers["X-Device-Id"] = "device";
        var commandType = flow switch
        {
            "password" => typeof(LoginWithPasswordCommand),
            "verification-code" => typeof(LoginWithVerificationCodeCommand),
            _ => typeof(ExchangeRefreshTokenCommand)
        };
        var sender = Stub<ISender>((method, args) =>
        {
            Assert.Equal("Send", method.Name);
            Assert.Equal(commandType, args![0]!.GetType());
            if (args[0] is LoginWithPasswordCommand passwordLogin)
            {
                Assert.Equal(persistent, passwordLogin.IsPersistent);
                Assert.Equal("203.0.113.10", passwordLogin.IpAddress);
                Assert.Equal("Browser/1.0", passwordLogin.UserAgent);
            }
            if (args[0] is LoginWithVerificationCodeCommand verificationCodeLogin)
            {
                Assert.Equal(persistent, verificationCodeLogin.IsPersistent);
                Assert.Equal("203.0.113.10", verificationCodeLogin.IpAddress);
                Assert.Equal("Browser/1.0", verificationCodeLogin.UserAgent);
            }
            return Task.FromResult(new TokenPairDto("access-token", "refresh-token", persistent, 14));
        });
        var clock = Stub<IClock>((method, _) => method.Name == "get_UtcNow" ? now : throw new InvalidOperationException());
        var currentUser = Stub<ICurrentUser>((_, _) => throw new InvalidOperationException());
        var controller = new AuthController(sender, clock, currentUser)
        {
            ControllerContext = new ControllerContext { HttpContext = context }
        };

        var token = flow switch
        {
            "password" => await controller.LoginWithPasswordAsync(
                new PasswordLoginRequest("member@example.com", "password", "device", "browser", persistent), default),
            "verification-code" => await controller.LoginWithVerificationCodeAsync(
                new VerificationCodeLoginRequest("member@example.com", "012345", "device", "browser", persistent), default),
            _ => (await controller.ExchangeRefreshTokenAsync(default)).Value
        };

        Assert.Equal("access-token", token);
        var cookie = Assert.Single(context.Response.GetTypedHeaders().SetCookie!);
        Assert.Equal("__Host-refresh_token", cookie.Name.Value);
        Assert.Equal("refresh-token", cookie.Value.Value);
        Assert.True(cookie.HttpOnly);
        Assert.True(cookie.Secure);
        Assert.Equal("/", cookie.Path.Value);
        if (persistent)
        {
            Assert.Equal(TimeSpan.FromDays(14), cookie.MaxAge);
            Assert.Equal(now.AddDays(14), cookie.Expires);
        }
        else
        {
            Assert.Null(cookie.MaxAge);
            Assert.Null(cookie.Expires);
        }
    }

    [Theory]
    [InlineData(null)]
    [InlineData("__Host-refresh_token=")]
    public async Task Exchange_Without_Refresh_Cookie_Returns_Unauthorized(string? cookieHeader)
    {
        var context = new DefaultHttpContext();
        if (cookieHeader is not null)
        {
            context.Request.Headers.Cookie = cookieHeader;
        }

        var controller = new AuthController(
            Stub<ISender>((_, _) => throw new InvalidOperationException("The exchange command must not run.")),
            Stub<IClock>((_, _) => throw new InvalidOperationException()),
            Stub<ICurrentUser>((_, _) => throw new InvalidOperationException()))
        {
            ControllerContext = new ControllerContext { HttpContext = context }
        };

        var result = await controller.ExchangeRefreshTokenAsync(default);

        Assert.IsType<UnauthorizedResult>(result.Result);
        Assert.False(context.Response.Headers.ContainsKey("Set-Cookie"));
    }

    private static T Stub<T>(Func<MethodInfo, object?[]?, object?> callback) where T : class
    {
        var proxy = DispatchProxy.Create<T, TestProxy>();
        ((TestProxy)(object)proxy).Callback = callback;
        return proxy;
    }

    public class TestProxy : DispatchProxy
    {
        public Func<MethodInfo, object?[]?, object?> Callback { get; set; } = default!;
        protected override object? Invoke(MethodInfo? method, object?[]? args) => Callback(method!, args);
    }
}
