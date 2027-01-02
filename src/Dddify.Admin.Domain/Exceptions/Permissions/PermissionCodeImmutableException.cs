namespace Dddify.Admin.Domain.Exceptions.Permissions;

public class PermissionCodeImmutableException : DomainException
{
    public PermissionCodeImmutableException(Guid permissionId)
    {
        WithErrorCode("permission_code_immutable");
        WithMetadata("PermissionId", permissionId);
    }
}
