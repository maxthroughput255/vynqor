using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Abstractions.Storage;
using Hrms.Application.Common;
using Hrms.Application.Features.Platform;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Employees;

public sealed record UploadEmployeeAvatarCommand(
    Guid EmployeeId,
    string FileName,
    string ContentType,
    long ContentLength,
    Stream Content) : ICommand<string>;

public sealed class UploadEmployeeAvatarCommandHandler(
    IHrmsWriteDbContext db,
    IEmployeeAvatarStorage storage,
    ITenantContext? tenantContext = null)
    : ICommandHandler<UploadEmployeeAvatarCommand, string>
{
    private const long MaxBytes = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = ".jpg",
        ["image/jpg"] = ".jpg",
        ["image/png"] = ".png",
        ["image/webp"] = ".webp",
        ["image/gif"] = ".gif",
    };

    public async Task<string> HandleAsync(UploadEmployeeAvatarCommand command, CancellationToken cancellationToken = default)
    {
        if (command.ContentLength <= 0 || command.ContentLength > MaxBytes)
        {
            throw new BusinessRuleException("Profile photo must be between 1 byte and 5 MB.");
        }

        if (!AllowedContentTypes.TryGetValue(command.ContentType, out var ext))
        {
            throw new BusinessRuleException("Only JPEG, PNG, WebP, or GIF profile photos are supported.");
        }

        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");

        var previousBlob = employee.AvatarBlobName;
        var prefix = TenantEntitlementHelper.BuildBlobPrefix(tenantContext, "avatars");
        var blobName = $"{prefix}/{employee.Id:N}/{Guid.NewGuid():N}{ext}";

        await storage.UploadAsync(blobName, command.Content, command.ContentType, cancellationToken);

        var updatedAt = DateTime.UtcNow;
        employee.AvatarBlobName = blobName;
        employee.AvatarContentType = command.ContentType;
        employee.AvatarUpdatedAtUtc = updatedAt;
        employee.UpdatedAtUtc = updatedAt;

        await db.SaveChangesAsync(cancellationToken);

        if (!string.IsNullOrWhiteSpace(previousBlob))
        {
            await storage.DeleteIfExistsAsync(previousBlob, cancellationToken);
        }

        return $"/api/employees/{employee.Id}/avatar?v={updatedAt.Ticks}";
    }
}

public sealed record DeleteEmployeeAvatarCommand(Guid EmployeeId) : ICommand<bool>;

public sealed class DeleteEmployeeAvatarCommandHandler(
    IHrmsWriteDbContext db,
    IEmployeeAvatarStorage storage)
    : ICommandHandler<DeleteEmployeeAvatarCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteEmployeeAvatarCommand command, CancellationToken cancellationToken = default)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");

        if (!string.IsNullOrWhiteSpace(employee.AvatarBlobName))
        {
            await storage.DeleteIfExistsAsync(employee.AvatarBlobName, cancellationToken);
        }

        employee.AvatarBlobName = null;
        employee.AvatarContentType = null;
        employee.AvatarUpdatedAtUtc = null;
        employee.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record GetEmployeeAvatarQuery(Guid EmployeeId) : IQuery<AvatarBlobDownload?>;

public sealed class GetEmployeeAvatarQueryHandler(
    IDbConnectionFactory connectionFactory,
    IEmployeeAvatarStorage storage,
    ITenantContext? tenantContext = null)
    : IQueryHandler<GetEmployeeAvatarQuery, AvatarBlobDownload?>
{
    private sealed class AvatarMetaRow
    {
        public string? AvatarBlobName { get; init; }
        public string? AvatarContentType { get; init; }
    }

    public async Task<AvatarBlobDownload?> HandleAsync(GetEmployeeAvatarQuery query, CancellationToken cancellationToken = default)
    {
        // Browser <img> requests carry no bearer token; resolve employee avatar across tenants by primary key.
        tenantContext?.SetSystemBypass();

        const string sql = """
            SELECT AvatarBlobName, AvatarContentType
            FROM Employees
            WHERE Id = @EmployeeId;
            """;

        using var conn = connectionFactory.CreateConnection();
        var meta = await conn.QuerySingleOrDefaultAsync<AvatarMetaRow>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));

        if (meta is null || string.IsNullOrWhiteSpace(meta.AvatarBlobName))
        {
            return null;
        }

        var blob = await storage.OpenReadAsync(meta.AvatarBlobName, cancellationToken);
        if (blob is null)
        {
            return null;
        }

        var contentType = !string.IsNullOrWhiteSpace(meta.AvatarContentType)
            ? meta.AvatarContentType
            : blob.ContentType;
        return new AvatarBlobDownload(blob.Content, contentType);
    }
}
