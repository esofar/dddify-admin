using Dddify.Admin.Application.Exceptions.Permissions;
using Dddify.Admin.Domain.Aggregates.Permissions;

namespace Dddify.Admin.Application.Commands.Permissions;

public record CreatePermissionCommand(
    Guid? ParentId,
    string Code,
    string Name,
    string Type,
    int Order) : ICommand;

public class CreatePermissionCommandValidator : AbstractValidator<CreatePermissionCommand>
{
    public CreatePermissionCommandValidator()
    {
        RuleFor(x => x.Code)
            .NotEmpty()
            .MaximumLength(Permission.MaxCodeLength)
            .Matches(Permission.CodePattern);

        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(Permission.MaxNameLength);

        RuleFor(x => x.Type)
            .NotEmpty()
            .MaximumLength(20)
            .IsEnumName(typeof(PermissionType), caseSensitive: false);

        RuleFor(x => x.Order)
            .InclusiveBetween(0, Permission.MaxOrder);
    }
}

public class CreatePermissionCommandHandler(IPermissionRepository permissionRepository, IGuidGenerator guidGenerator) : ICommandHandler<CreatePermissionCommand>
{
    public async Task Handle(CreatePermissionCommand command, CancellationToken cancellationToken)
    {
        if (!await permissionRepository.IsCodeUniqueAsync(command.Code, cancellationToken: cancellationToken))
        {
            throw new PermissionCodeAlreadyExistsException(command.Code);
        }

        if (command.ParentId is Guid parentId &&
            !await permissionRepository.AnyAsync(p => p.Id == parentId, cancellationToken))
        {
            throw new ParentPermissionNotFoundException(parentId);
        }

        if (!await permissionRepository.IsNameUniqueAsync(command.Name, command.ParentId, cancellationToken: cancellationToken))
        {
            throw new PermissionNameAlreadyExistsException(command.Name);
        }

        var type = Enum.Parse<PermissionType>(command.Type.Trim(), ignoreCase: true);

        var permission = new Permission(
            guidGenerator.Create(),
            command.ParentId,
            command.Code,
            command.Name,
            type,
            command.Order
        );

        await permissionRepository.AddAsync(permission, cancellationToken);
    }
}
