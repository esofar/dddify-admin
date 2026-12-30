using Dddify.Admin.Application.Dtos.Users;
using Dddify.Admin.Application.Queries.Users;

namespace Dddify.Admin.Web.Controllers;

/// <summary>为通用业务组件提供基础数据。</summary>
[Route("api/v1/components")]
public class ComponentsController(ISender sender) : BaseController
{
    /// <summary>分页查询可供表单选择的启用用户。</summary>
    [HttpGet("users", Name = "ListUserOptions")]
    [ProducesResponseType<ApiResult<PagedResult<UserOptionDto>>>(StatusCodes.Status200OK)]
    public Task<IPagedResult<UserOptionDto>> ListUserOptionsAsync(
        [FromQuery] int current = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? keyword = null,
        CancellationToken cancellationToken = default)
    {
        return sender.Send(new ListUserOptionsQuery(current, pageSize, keyword), cancellationToken);
    }
}
