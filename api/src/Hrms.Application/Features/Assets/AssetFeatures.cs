using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Assets;

public sealed class CompanyAssetDto
{
    public Guid Id { get; init; }
    public string AssetTag { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string SerialNumber { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public Guid? AssignedToEmployeeId { get; init; }
    public string? AssignedToName { get; init; }
    public string? AssignedToCode { get; init; }
    public DateTime? AssignedAtUtc { get; init; }
    public DateTime PurchaseDate { get; init; }
    public DateTime? WarrantyExpiryDate { get; init; }
    public string? Notes { get; init; }
}

public sealed record GetAssetsQuery(Guid? AssignedToEmployeeId = null) : IQuery<IReadOnlyList<CompanyAssetDto>>;

public sealed class GetAssetsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetAssetsQuery, IReadOnlyList<CompanyAssetDto>>
{
    public async Task<IReadOnlyList<CompanyAssetDto>> HandleAsync(
        GetAssetsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                a.Id,
                a.AssetTag,
                a.Name,
                a.Category,
                a.SerialNumber,
                CASE a.Status
                    WHEN 0 THEN 'Available'
                    WHEN 1 THEN 'Assigned'
                    WHEN 2 THEN 'Maintenance'
                    ELSE 'Retired'
                END AS Status,
                a.AssignedToEmployeeId,
                e.FullName AS AssignedToName,
                e.EmployeeCode AS AssignedToCode,
                a.AssignedAtUtc,
                a.PurchaseDate,
                a.WarrantyExpiryDate,
                a.Notes
            FROM CompanyAssets a
            LEFT JOIN Employees e ON e.Id = a.AssignedToEmployeeId
            WHERE (@AssignedToEmployeeId IS NULL OR a.AssignedToEmployeeId = @AssignedToEmployeeId)
            ORDER BY a.AssetTag;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<CompanyAssetDto>(
            new CommandDefinition(sql, new { query.AssignedToEmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateAssetCommand(
    string AssetTag,
    string Name,
    string Category,
    string SerialNumber,
    DateOnly PurchaseDate,
    DateOnly? WarrantyExpiryDate,
    string? Notes) : ICommand<Guid>;

public sealed class CreateAssetCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateAssetCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateAssetCommand command, CancellationToken cancellationToken = default)
    {
        var tag = command.AssetTag.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(tag) || string.IsNullOrWhiteSpace(command.Name) || string.IsNullOrWhiteSpace(command.SerialNumber))
        {
            throw new BusinessRuleException("Asset tag, name, and serial number are required.");
        }

        var duplicate = await db.CompanyAssets.AnyAsync(a => a.AssetTag.ToUpper() == tag, cancellationToken);
        if (duplicate)
        {
            throw new BusinessRuleException($"An asset with tag '{tag}' already exists.");
        }

        var asset = new CompanyAsset
        {
            AssetTag = tag,
            Name = command.Name.Trim(),
            Category = string.IsNullOrWhiteSpace(command.Category) ? "Laptop" : command.Category.Trim(),
            SerialNumber = command.SerialNumber.Trim(),
            Status = AssetStatus.Available,
            PurchaseDate = command.PurchaseDate,
            WarrantyExpiryDate = command.WarrantyExpiryDate,
            Notes = string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim(),
        };

        db.CompanyAssets.Add(asset);
        await db.SaveChangesAsync(cancellationToken);
        return asset.Id;
    }
}

public sealed record AssignAssetCommand(Guid AssetId, Guid EmployeeId, string ActorName, string ActorRole) : ICommand<bool>;

public sealed class AssignAssetCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<AssignAssetCommand, bool>
{
    public async Task<bool> HandleAsync(AssignAssetCommand command, CancellationToken cancellationToken = default)
    {
        var asset = await db.CompanyAssets.FirstOrDefaultAsync(a => a.Id == command.AssetId, cancellationToken)
            ?? throw new NotFoundException($"Asset '{command.AssetId}' was not found.");

        if (asset.Status is AssetStatus.Maintenance or AssetStatus.Retired)
        {
            throw new BusinessRuleException($"Asset '{asset.AssetTag}' is currently marked {asset.Status} and cannot be assigned.");
        }

        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken)
            ?? throw new BusinessRuleException("Target employee must be active.");

        asset.AssignedToEmployeeId = emp.Id;
        asset.AssignedAtUtc = DateTime.UtcNow;
        asset.Status = AssetStatus.Assigned;
        asset.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            ActorName = command.ActorName,
            ActorRole = command.ActorRole,
            Category = "Assets",
            Action = "AssetAssigned",
            TargetType = "CompanyAsset",
            TargetId = asset.Id.ToString(),
            TargetLabel = asset.AssetTag,
            Summary = $"Assigned {asset.AssetTag} ({asset.Name}) to {emp.FullName} ({emp.EmployeeCode}).",
            Severity = "Info",
        });

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record ReturnAssetCommand(Guid AssetId, bool NeedsMaintenance, string ActorName, string ActorRole) : ICommand<bool>;

public sealed class ReturnAssetCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ReturnAssetCommand, bool>
{
    public async Task<bool> HandleAsync(ReturnAssetCommand command, CancellationToken cancellationToken = default)
    {
        var asset = await db.CompanyAssets.FirstOrDefaultAsync(a => a.Id == command.AssetId, cancellationToken)
            ?? throw new NotFoundException($"Asset '{command.AssetId}' was not found.");

        asset.AssignedToEmployeeId = null;
        asset.AssignedAtUtc = null;
        asset.Status = command.NeedsMaintenance ? AssetStatus.Maintenance : AssetStatus.Available;
        asset.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            ActorName = command.ActorName,
            ActorRole = command.ActorRole,
            Category = "Assets",
            Action = "AssetReturned",
            TargetType = "CompanyAsset",
            TargetId = asset.Id.ToString(),
            TargetLabel = asset.AssetTag,
            Summary = $"Checked in {asset.AssetTag} ({asset.Name}) with status {asset.Status}.",
            Severity = "Info",
        });

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record UpdateAssetStatusCommand(Guid AssetId, AssetStatus Status, string? Notes) : ICommand<bool>;

public sealed class UpdateAssetStatusCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateAssetStatusCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateAssetStatusCommand command, CancellationToken cancellationToken = default)
    {
        var asset = await db.CompanyAssets.FirstOrDefaultAsync(a => a.Id == command.AssetId, cancellationToken)
            ?? throw new NotFoundException($"Asset '{command.AssetId}' was not found.");

        if (command.Status == AssetStatus.Assigned && !asset.AssignedToEmployeeId.HasValue)
        {
            throw new BusinessRuleException("Select an employee custodian via the assign action.");
        }

        if (command.Status != AssetStatus.Assigned)
        {
            asset.AssignedToEmployeeId = null;
            asset.AssignedAtUtc = null;
        }

        asset.Status = command.Status;
        if (command.Notes is not null)
        {
            asset.Notes = string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim();
        }
        asset.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
