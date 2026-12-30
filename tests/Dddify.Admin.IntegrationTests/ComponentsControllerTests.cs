using Dddify.Admin.Web.Authorization;
using Dddify.Admin.Web.Controllers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace Dddify.Admin.IntegrationTests;

public class ComponentsControllerTests
{
    [Fact]
    public async Task User_Options_Require_Authentication_Without_A_Permission_Code()
    {
        var builder = WebApplication.CreateBuilder();
        builder.Services.AddControllers().AddApplicationPart(typeof(ComponentsController).Assembly);
        await using var app = builder.Build();
        app.MapControllers();

        var endpoints = ((IEndpointRouteBuilder)app).DataSources
            .SelectMany(source => source.Endpoints)
            .OfType<RouteEndpoint>();
        var endpoint = Assert.Single(endpoints, route =>
            route.Metadata.GetMetadata<IEndpointNameMetadata>()?.EndpointName == "ListUserOptions");

        Assert.Equal("api/v1/components/users", endpoint.RoutePattern.RawText);
        Assert.Equal("GET", Assert.Single(endpoint.Metadata.GetMetadata<IHttpMethodMetadata>()!.HttpMethods));
        Assert.Equal(typeof(ComponentsController), endpoint.Metadata.GetMetadata<ControllerActionDescriptor>()?.ControllerTypeInfo.AsType());
        Assert.NotEmpty(endpoint.Metadata.GetOrderedMetadata<IAuthorizeData>());
        Assert.Null(endpoint.Metadata.GetMetadata<IAllowAnonymous>());
        Assert.Empty(endpoint.Metadata.GetOrderedMetadata<PermissionAttribute>());

        var managementEndpoint = Assert.Single(endpoints, route =>
            route.Metadata.GetMetadata<IEndpointNameMetadata>()?.EndpointName == "SearchUsers");
        Assert.Equal("system:user:index",
            Assert.Single(managementEndpoint.Metadata.GetOrderedMetadata<PermissionAttribute>()).Code);
    }
}
