using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Abstractions.Storage;
using Hrms.Application.Common;
using Hrms.Application.Features.Platform;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Employees;

public sealed class EmployeeDocumentDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string FileName { get; init; } = string.Empty;
    public string ContentType { get; init; } = string.Empty;
    public long SizeBytes { get; init; }
    public string Status { get; init; } = "Pending";
    public DateTime? ExpiresOn { get; init; }
    public string? Notes { get; init; }
    public string UploadedBy { get; init; } = string.Empty;
    public string? ReviewedBy { get; init; }
    public DateTime? ReviewedAtUtc { get; init; }
    public string? RejectionReason { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class EmployeeDocumentVaultItemDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeFullName { get; init; } = string.Empty;
    public string EmployeeRole { get; init; } = string.Empty;
    public Guid DepartmentId { get; init; }
    public string DepartmentName { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string FileName { get; init; } = string.Empty;
    public string ContentType { get; init; } = string.Empty;
    public long SizeBytes { get; init; }
    public string Status { get; init; } = "Pending";
    public DateTime? ExpiresOn { get; init; }
    public string? Notes { get; init; }
    public string UploadedBy { get; init; } = string.Empty;
    public string? ReviewedBy { get; init; }
    public DateTime? ReviewedAtUtc { get; init; }
    public string? RejectionReason { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class EmployeeDocumentMetaDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string FileName { get; init; } = string.Empty;
    public string ContentType { get; init; } = string.Empty;
    public string BlobName { get; init; } = string.Empty;
}

public sealed record EmployeeDocumentDownloadResult(
    Stream Content,
    string ContentType,
    string FileName);

public sealed record GetEmployeeDocumentsQuery(Guid EmployeeId) : IQuery<IReadOnlyList<EmployeeDocumentDto>>;

public sealed class GetEmployeeDocumentsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmployeeDocumentsQuery, IReadOnlyList<EmployeeDocumentDto>>
{
    public async Task<IReadOnlyList<EmployeeDocumentDto>> HandleAsync(
        GetEmployeeDocumentsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                Id,
                EmployeeId,
                Title,
                Category,
                FileName,
                ContentType,
                SizeBytes,
                CASE Status
                    WHEN 1 THEN 'Verified'
                    WHEN 2 THEN 'Rejected'
                    ELSE 'Pending'
                END AS Status,
                ExpiresOn,
                Notes,
                UploadedBy,
                ReviewedBy,
                ReviewedAtUtc,
                RejectionReason,
                CreatedAtUtc
            FROM EmployeeDocuments
            WHERE EmployeeId = @EmployeeId
            ORDER BY CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<EmployeeDocumentDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record GetDocumentVaultQuery(
    Guid? EmployeeId = null,
    string? Category = null,
    string? Status = null,
    string? Search = null,
    string? ExpiryFilter = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null) : IQuery<IReadOnlyList<EmployeeDocumentVaultItemDto>>;

public sealed class GetDocumentVaultQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetDocumentVaultQuery, IReadOnlyList<EmployeeDocumentVaultItemDto>>
{
    public async Task<IReadOnlyList<EmployeeDocumentVaultItemDto>> HandleAsync(
        GetDocumentVaultQuery query,
        CancellationToken cancellationToken = default)
    {
        int? statusFilter = query.Status?.Trim().ToLowerInvariant() switch
        {
            "pending" => (int)DocumentVerificationStatus.Pending,
            "verified" => (int)DocumentVerificationStatus.Verified,
            "rejected" => (int)DocumentVerificationStatus.Rejected,
            _ => null,
        };

        var categoryFilter = string.IsNullOrWhiteSpace(query.Category) || query.Category.Equals("All", StringComparison.OrdinalIgnoreCase)
            ? null
            : query.Category.Trim();

        var searchPattern = string.IsNullOrWhiteSpace(query.Search)
            ? null
            : $"%{query.Search.Trim().ToLowerInvariant()}%";

        var expiryMode = query.ExpiryFilter?.Trim().ToLowerInvariant();
        if (expiryMode is not ("expiring" or "expired"))
        {
            expiryMode = null;
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var todayIso = today.ToString("yyyy-MM-dd");
        var soonIso = today.AddDays(30).ToString("yyyy-MM-dd");
        var useScope = query.ScopedEmployeeIds is not null ? 1 : 0;
        var scopedIds = (query.ScopedEmployeeIds is { Count: > 0 } ? query.ScopedEmployeeIds : [Guid.Empty]).ToArray();

        const string sql = """
            SELECT
                doc.Id,
                doc.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeFullName,
                e.Role AS EmployeeRole,
                e.DepartmentId,
                dep.Name AS DepartmentName,
                doc.Title,
                doc.Category,
                doc.FileName,
                doc.ContentType,
                doc.SizeBytes,
                CASE doc.Status
                    WHEN 1 THEN 'Verified'
                    WHEN 2 THEN 'Rejected'
                    ELSE 'Pending'
                END AS Status,
                doc.ExpiresOn,
                doc.Notes,
                doc.UploadedBy,
                doc.ReviewedBy,
                doc.ReviewedAtUtc,
                doc.RejectionReason,
                doc.CreatedAtUtc
            FROM EmployeeDocuments doc
            INNER JOIN Employees e ON e.Id = doc.EmployeeId
            INNER JOIN Departments dep ON dep.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR doc.EmployeeId = @EmployeeId)
              AND (@UseScope = 0 OR doc.EmployeeId IN @ScopedIds)
              AND (@Category IS NULL OR doc.Category = @Category)
              AND (@StatusFilter IS NULL OR doc.Status = @StatusFilter)
              AND (@SearchPattern IS NULL OR (
                    LOWER(doc.Title) LIKE @SearchPattern
                    OR LOWER(doc.FileName) LIKE @SearchPattern
                    OR LOWER(e.FullName) LIKE @SearchPattern
                    OR LOWER(e.EmployeeCode) LIKE @SearchPattern
              ))
              AND (
                    @ExpiryMode IS NULL
                    OR (@ExpiryMode = 'expired' AND doc.ExpiresOn IS NOT NULL AND doc.ExpiresOn < @TodayIso)
                    OR (@ExpiryMode = 'expiring' AND doc.ExpiresOn IS NOT NULL AND doc.ExpiresOn >= @TodayIso AND doc.ExpiresOn <= @SoonIso)
              )
            ORDER BY doc.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<EmployeeDocumentVaultItemDto>(
            new CommandDefinition(
                sql,
                new
                {
                    query.EmployeeId,
                    UseScope = useScope,
                    ScopedIds = scopedIds,
                    Category = categoryFilter,
                    StatusFilter = statusFilter,
                    SearchPattern = searchPattern,
                    ExpiryMode = expiryMode,
                    TodayIso = todayIso,
                    SoonIso = soonIso,
                },
                cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record GetDocumentMetaQuery(Guid DocumentId) : IQuery<EmployeeDocumentMetaDto?>;

public sealed class GetDocumentMetaQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetDocumentMetaQuery, EmployeeDocumentMetaDto?>
{
    public async Task<EmployeeDocumentMetaDto?> HandleAsync(
        GetDocumentMetaQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, EmployeeId, FileName, ContentType, BlobName
            FROM EmployeeDocuments
            WHERE Id = @DocumentId;
            """;

        using var conn = connectionFactory.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<EmployeeDocumentMetaDto>(
            new CommandDefinition(sql, new { query.DocumentId }, cancellationToken: cancellationToken));
    }
}

public sealed record UploadEmployeeDocumentCommand(
    Guid EmployeeId,
    string Title,
    string Category,
    string FileName,
    string ContentType,
    long FileSize,
    Stream Content,
    string UploadedBy,
    DateOnly? ExpiresOn = null,
    string? Notes = null) : ICommand<Guid>;

public sealed class UploadEmployeeDocumentCommandHandler(
    IHrmsWriteDbContext db,
    IEmployeeDocumentStorage storage,
    ITenantContext? tenantContext = null)
    : ICommandHandler<UploadEmployeeDocumentCommand, Guid>
{
    private const long MaxFileSizeBytes = 10 * 1024 * 1024;

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".webp", ".txt", ".csv",
    };

    public async Task<Guid> HandleAsync(UploadEmployeeDocumentCommand command, CancellationToken cancellationToken = default)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == command.EmployeeId, cancellationToken))
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }

        if (command.FileSize <= 0 || command.FileSize > MaxFileSizeBytes)
        {
            throw new BusinessRuleException("Document file size must be between 1 byte and 10 MB.");
        }

        var safeFileName = Path.GetFileName(command.FileName);
        var ext = Path.GetExtension(safeFileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
        {
            throw new BusinessRuleException("Supported document formats: PDF, DOC, DOCX, PNG, JPG, WebP, TXT, and CSV.");
        }

        var title = string.IsNullOrWhiteSpace(command.Title)
            ? Path.GetFileNameWithoutExtension(safeFileName)
            : command.Title.Trim();
        var category = string.IsNullOrWhiteSpace(command.Category) ? "General" : command.Category.Trim();
        var contentType = string.IsNullOrWhiteSpace(command.ContentType) ? "application/octet-stream" : command.ContentType;
        var notes = string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim();
        if (notes is { Length: > 500 })
        {
            notes = notes[..500];
        }

        var docPrefix = TenantEntitlementHelper.BuildBlobPrefix(tenantContext, "employees");
        var blobName = $"{docPrefix}/{command.EmployeeId:N}/{Guid.NewGuid():N}{ext.ToLowerInvariant()}";

        await storage.UploadAsync(blobName, command.Content, contentType, cancellationToken);

        var doc = new EmployeeDocument
        {
            EmployeeId = command.EmployeeId,
            Title = title,
            Category = category,
            FileName = safeFileName,
            ContentType = contentType,
            SizeBytes = command.FileSize,
            BlobName = blobName,
            UploadedBy = string.IsNullOrWhiteSpace(command.UploadedBy) ? "Workspace User" : command.UploadedBy.Trim(),
            Status = DocumentVerificationStatus.Pending,
            ExpiresOn = command.ExpiresOn,
            Notes = notes,
        };

        db.EmployeeDocuments.Add(doc);
        await db.SaveChangesAsync(cancellationToken);
        return doc.Id;
    }
}

public sealed record ReviewEmployeeDocumentCommand(
    Guid DocumentId,
    DocumentVerificationStatus Status,
    string ReviewedBy,
    string? Notes = null,
    string? RejectionReason = null) : ICommand<bool>;

public sealed class ReviewEmployeeDocumentCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ReviewEmployeeDocumentCommand, bool>
{
    public async Task<bool> HandleAsync(
        ReviewEmployeeDocumentCommand command,
        CancellationToken cancellationToken = default)
    {
        if (command.Status is not (DocumentVerificationStatus.Verified or DocumentVerificationStatus.Rejected))
        {
            throw new BusinessRuleException("Document review status must be Verified or Rejected.");
        }

        if (command.Status == DocumentVerificationStatus.Rejected && string.IsNullOrWhiteSpace(command.RejectionReason))
        {
            throw new BusinessRuleException("Please provide a reason when rejecting a document.");
        }

        var doc = await db.EmployeeDocuments
            .FirstOrDefaultAsync(d => d.Id == command.DocumentId, cancellationToken)
            ?? throw new NotFoundException($"Document '{command.DocumentId}' was not found.");

        doc.Status = command.Status;
        doc.ReviewedBy = string.IsNullOrWhiteSpace(command.ReviewedBy) ? "HR Reviewer" : command.ReviewedBy.Trim();
        doc.ReviewedAtUtc = DateTime.UtcNow;
        doc.RejectionReason = command.Status == DocumentVerificationStatus.Rejected
            ? command.RejectionReason!.Trim()
            : null;
        if (!string.IsNullOrWhiteSpace(command.Notes))
        {
            doc.Notes = command.Notes.Trim();
        }
        doc.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record DownloadEmployeeDocumentQuery(Guid EmployeeId, Guid DocumentId)
    : IQuery<EmployeeDocumentDownloadResult?>;

public sealed class DownloadEmployeeDocumentQueryHandler(
    IHrmsWriteDbContext db,
    IEmployeeDocumentStorage storage)
    : IQueryHandler<DownloadEmployeeDocumentQuery, EmployeeDocumentDownloadResult?>
{
    public async Task<EmployeeDocumentDownloadResult?> HandleAsync(
        DownloadEmployeeDocumentQuery query,
        CancellationToken cancellationToken = default)
    {
        var doc = await db.EmployeeDocuments
            .FirstOrDefaultAsync(d => d.Id == query.DocumentId && d.EmployeeId == query.EmployeeId, cancellationToken);
        if (doc is null) return null;

        var blob = await storage.OpenReadAsync(doc.BlobName, cancellationToken);
        if (blob is null) return null;

        return new EmployeeDocumentDownloadResult(blob.Content, doc.ContentType, doc.FileName);
    }
}

public sealed record DeleteEmployeeDocumentCommand(Guid EmployeeId, Guid DocumentId) : ICommand<bool>;

public sealed class DeleteEmployeeDocumentCommandHandler(
    IHrmsWriteDbContext db,
    IEmployeeDocumentStorage storage)
    : ICommandHandler<DeleteEmployeeDocumentCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteEmployeeDocumentCommand command, CancellationToken cancellationToken = default)
    {
        var doc = await db.EmployeeDocuments
            .FirstOrDefaultAsync(d => d.Id == command.DocumentId && d.EmployeeId == command.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Document '{command.DocumentId}' was not found.");

        await storage.DeleteIfExistsAsync(doc.BlobName, cancellationToken);
        db.EmployeeDocuments.Remove(doc);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed class SalaryRevisionDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public decimal PreviousSalary { get; init; }
    public decimal NewSalary { get; init; }
    public DateTime EffectiveDate { get; init; }
    public string Reason { get; init; } = string.Empty;
    public string ChangedBy { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetCompensationHistoryQuery(Guid EmployeeId) : IQuery<IReadOnlyList<SalaryRevisionDto>>;

public sealed class GetCompensationHistoryQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCompensationHistoryQuery, IReadOnlyList<SalaryRevisionDto>>
{
    public async Task<IReadOnlyList<SalaryRevisionDto>> HandleAsync(
        GetCompensationHistoryQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                Id,
                EmployeeId,
                PreviousSalary,
                NewSalary,
                EffectiveDate,
                Reason,
                ChangedBy,
                CreatedAtUtc
            FROM SalaryRevisions
            WHERE EmployeeId = @EmployeeId
            ORDER BY EffectiveDate DESC, CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<SalaryRevisionDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}
