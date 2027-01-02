namespace Dddify.Admin.Application.Exceptions.Permissions;

public class ParentPermissionNotFoundException : AppException
{
    public ParentPermissionNotFoundException(Guid permissionId)
    {
        WithErrorCode("parent_permission_not_found");
        WithMetadata("PermissionId", permissionId);
    }
}
