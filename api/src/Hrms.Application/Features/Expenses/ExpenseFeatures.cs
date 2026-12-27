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

namespace Hrms.Application.Features.Expenses;

public sealed class ExpenseClaimDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeFullName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public string Currency { get; init; } = "USD";
    public DateTime ExpenseDate { get; init; }
    public string? Merchant { get; init; }
    public string? Notes { get; init; }
    public bool HasReceipt { get; init; }
    public string? ReceiptFileName { get; init; }
    public string? ReceiptContentType { get; init; }
    public string Status { get; init; } = "Pending";
    public string? ReviewedBy { get; init; }
    public DateTime? ReviewedAtUtc { get; init; }
    public string? DecisionNote { get; init; }
    public Guid? ReimbursedPayrollRecordId { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class ExpenseClaimMetaDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string Title { get; init; } = string.Empty;
    public string? ReceiptBlobName { get; init; }
    public string? ReceiptFileName { get; init; }
    public string? ReceiptContentType { get; init; }
    public int Status { get; init; }
}

public sealed record GetExpenseClaimsQuery(
    Guid? EmployeeId = null,
    string? Status = null,
    string? Category = null,
    string? Search = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null) : IQuery<IReadOnlyList<ExpenseClaimDto>>;

public sealed class GetExpenseClaimsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetExpenseClaimsQuery, IReadOnlyList<ExpenseClaimDto>>
{
    public async Task<IReadOnlyList<ExpenseClaimDto>> HandleAsync(
        GetExpenseClaimsQuery query,
        CancellationToken cancellationToken = default)
    {
        int? statusFilter = query.Status?.Trim().ToLowerInvariant() switch
        {
            "pending" => (int)ExpenseStatus.Pending,
            "approved" => (int)ExpenseStatus.Approved,
            "rejected" => (int)ExpenseStatus.Rejected,
            "reimbursed" => (int)ExpenseStatus.Reimbursed,
            _ => null,
        };

        var categoryFilter = string.IsNullOrWhiteSpace(query.Category) || query.Category.Equals("All", StringComparison.OrdinalIgnoreCase)
            ? null
            : query.Category.Trim();

        var searchPattern = string.IsNullOrWhiteSpace(query.Search)
            ? null
            : $"%{query.Search.Trim().ToLowerInvariant()}%";

        var useScope = query.ScopedEmployeeIds is not null ? 1 : 0;
        var scopedIds = (query.ScopedEmployeeIds is { Count: > 0 } ? query.ScopedEmployeeIds : [Guid.Empty]).ToArray();

        const string sql = """
            SELECT
                x.Id,
                x.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeFullName,
                d.Name AS DepartmentName,
                x.Title,
                x.Category,
                x.Amount,
                x.Currency,
                x.ExpenseDate,
                x.Merchant,
                x.Notes,
                CASE WHEN x.ReceiptBlobName IS NOT NULL THEN 1 ELSE 0 END AS HasReceipt,
                x.ReceiptFileName,
                x.ReceiptContentType,
                CASE x.Status
                    WHEN 1 THEN 'Approved'
                    WHEN 2 THEN 'Rejected'
                    WHEN 3 THEN 'Reimbursed'
                    ELSE 'Pending'
                END AS Status,
                x.ReviewedBy,
                x.ReviewedAtUtc,
                x.DecisionNote,
                x.ReimbursedPayrollRecordId,
                x.CreatedAtUtc
            FROM ExpenseClaims x
            INNER JOIN Employees e ON e.Id = x.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR x.EmployeeId = @EmployeeId)
              AND (@UseScope = 0 OR x.EmployeeId IN @ScopedIds)
              AND (@StatusFilter IS NULL OR x.Status = @StatusFilter)
              AND (@Category IS NULL OR x.Category = @Category)
              AND (@SearchPattern IS NULL OR (
                    LOWER(x.Title) LIKE @SearchPattern
                    OR LOWER(COALESCE(x.Merchant, '')) LIKE @SearchPattern
                    OR LOWER(e.FullName) LIKE @SearchPattern
                    OR LOWER(e.EmployeeCode) LIKE @SearchPattern
              ))
            ORDER BY x.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<ExpenseClaimDto>(
            new CommandDefinition(
                sql,
                new
                {
                    query.EmployeeId,
                    UseScope = useScope,
                    ScopedIds = scopedIds,
                    StatusFilter = statusFilter,
                    Category = categoryFilter,
                    SearchPattern = searchPattern,
                },
                cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record GetExpenseClaimMetaQuery(Guid ClaimId) : IQuery<ExpenseClaimMetaDto?>;

public sealed class GetExpenseClaimMetaQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetExpenseClaimMetaQuery, ExpenseClaimMetaDto?>
{
    public async Task<ExpenseClaimMetaDto?> HandleAsync(
        GetExpenseClaimMetaQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, EmployeeId, Title, ReceiptBlobName, ReceiptFileName, ReceiptContentType, Status
            FROM ExpenseClaims
            WHERE Id = @ClaimId;
            """;

        using var conn = connectionFactory.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<ExpenseClaimMetaDto>(
            new CommandDefinition(sql, new { query.ClaimId }, cancellationToken: cancellationToken));
    }
}

public sealed record SubmitExpenseClaimCommand(
    Guid EmployeeId,
    string Title,
    string Category,
    decimal Amount,
    string Currency,
    DateOnly ExpenseDate,
    string? Merchant,
    string? Notes,
    string? ReceiptFileName = null,
    string? ReceiptContentType = null,
    long ReceiptSizeBytes = 0,
    Stream? ReceiptContent = null) : ICommand<Guid>;

public sealed class SubmitExpenseClaimCommandHandler(
    IHrmsWriteDbContext db,
    IEmployeeDocumentStorage storage,
    ITenantContext? tenantContext = null)
    : ICommandHandler<SubmitExpenseClaimCommand, Guid>
{
    private const long MaxReceiptBytes = 10 * 1024 * 1024;
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf", ".png", ".jpg", ".jpeg", ".webp", ".txt", ".csv",
    };

    public async Task<Guid> HandleAsync(
        SubmitExpenseClaimCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken))
        {
            throw new NotFoundException($"Active employee '{command.EmployeeId}' was not found.");
        }

        if (string.IsNullOrWhiteSpace(command.Title))
        {
            throw new BusinessRuleException("Expense title is required.");
        }

        if (command.Amount <= 0 || command.Amount > 25_000m)
        {
            throw new BusinessRuleException("Expense amount must be between $0.01 and $25,000.00.");
        }

        string? blobName = null;
        string? safeFileName = null;
        string? contentType = null;

        if (command.ReceiptContent is not null && !string.IsNullOrWhiteSpace(command.ReceiptFileName))
        {
            if (command.ReceiptSizeBytes <= 0 || command.ReceiptSizeBytes > MaxReceiptBytes)
            {
                throw new BusinessRuleException("Receipt file must be between 1 byte and 10 MB.");
            }

            safeFileName = Path.GetFileName(command.ReceiptFileName);
            var ext = Path.GetExtension(safeFileName);
            if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
            {
                throw new BusinessRuleException("Supported receipt formats: PDF, PNG, JPG, WebP, TXT, and CSV.");
            }

            contentType = string.IsNullOrWhiteSpace(command.ReceiptContentType)
                ? "application/octet-stream"
                : command.ReceiptContentType;
            var expPrefix = TenantEntitlementHelper.BuildBlobPrefix(tenantContext, "expenses");
            blobName = $"{expPrefix}/{command.EmployeeId:N}/{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
            await storage.UploadAsync(blobName, command.ReceiptContent, contentType, cancellationToken);
        }

        var claim = new ExpenseClaim
        {
            EmployeeId = command.EmployeeId,
            Title = command.Title.Trim(),
            Category = string.IsNullOrWhiteSpace(command.Category) ? "Travel" : command.Category.Trim(),
            Amount = decimal.Round(command.Amount, 2),
            Currency = string.IsNullOrWhiteSpace(command.Currency) ? "USD" : command.Currency.Trim().ToUpperInvariant(),
            ExpenseDate = command.ExpenseDate,
            Merchant = string.IsNullOrWhiteSpace(command.Merchant) ? null : command.Merchant.Trim(),
            Notes = string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim(),
            ReceiptBlobName = blobName,
            ReceiptFileName = safeFileName,
            ReceiptContentType = contentType,
            Status = ExpenseStatus.Pending,
        };

        db.ExpenseClaims.Add(claim);
        await db.SaveChangesAsync(cancellationToken);
        return claim.Id;
    }
}

public sealed record DecideExpenseClaimCommand(
    Guid ClaimId,
    bool Approve,
    string ReviewerName,
    string? DecisionNote) : ICommand<bool>;

public sealed class DecideExpenseClaimCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideExpenseClaimCommand, bool>
{
    public async Task<bool> HandleAsync(
        DecideExpenseClaimCommand command,
        CancellationToken cancellationToken = default)
    {
        var claim = await db.ExpenseClaims.FirstOrDefaultAsync(x => x.Id == command.ClaimId, cancellationToken)
            ?? throw new NotFoundException($"Expense claim '{command.ClaimId}' was not found.");

        if (claim.Status != ExpenseStatus.Pending)
        {
            throw new BusinessRuleException($"Expense claim has already been processed ({claim.Status}).");
        }

        if (!command.Approve && string.IsNullOrWhiteSpace(command.DecisionNote))
        {
            throw new BusinessRuleException("Please provide a reason when declining an expense claim.");
        }

        claim.Status = command.Approve ? ExpenseStatus.Approved : ExpenseStatus.Rejected;
        claim.ReviewedBy = string.IsNullOrWhiteSpace(command.ReviewerName) ? "HR Reviewer" : command.ReviewerName.Trim();
        claim.ReviewedAtUtc = DateTime.UtcNow;
        claim.DecisionNote = string.IsNullOrWhiteSpace(command.DecisionNote) ? null : command.DecisionNote.Trim();
        claim.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record DownloadExpenseReceiptQuery(Guid ClaimId)
    : IQuery<(Stream Content, string ContentType, string FileName)?>;

public sealed class DownloadExpenseReceiptQueryHandler(
    IHrmsWriteDbContext db,
    IEmployeeDocumentStorage storage)
    : IQueryHandler<DownloadExpenseReceiptQuery, (Stream Content, string ContentType, string FileName)?>
{
    public async Task<(Stream Content, string ContentType, string FileName)?> HandleAsync(
        DownloadExpenseReceiptQuery query,
        CancellationToken cancellationToken = default)
    {
        var claim = await db.ExpenseClaims.FirstOrDefaultAsync(x => x.Id == query.ClaimId, cancellationToken);
        if (claim is null || string.IsNullOrWhiteSpace(claim.ReceiptBlobName))
        {
            return null;
        }

        var blob = await storage.OpenReadAsync(claim.ReceiptBlobName, cancellationToken);
        if (blob is null) return null;

        return (blob.Content, claim.ReceiptContentType ?? blob.ContentType, claim.ReceiptFileName ?? "receipt");
    }
}
