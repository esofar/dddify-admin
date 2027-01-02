namespace Dddify.Admin.Domain.Exceptions.Permissions;

public class PermissionAssignedToRoleException : DomainException
{
    public PermissionAssignedToRoleException(Guid permissionId)
    {
        WithErrorCode("permission_assigned_to_role");
        WithMetadata("PermissionId", permissionId);
    }
}
