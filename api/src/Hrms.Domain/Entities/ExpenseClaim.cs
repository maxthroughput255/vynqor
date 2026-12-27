using Hrms.Domain.Common;
using Hrms.Domain.Enums;

namespace Hrms.Domain.Entities;

public class ExpenseClaim : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "Travel";
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";
    public DateOnly ExpenseDate { get; set; }
    public string? Merchant { get; set; }
    public string? Notes { get; set; }

    public string? ReceiptBlobName { get; set; }
    public string? ReceiptFileName { get; set; }
    public string? ReceiptContentType { get; set; }

    public ExpenseStatus Status { get; set; } = ExpenseStatus.Pending;
    public string? ReviewedBy { get; set; }
    public DateTime? ReviewedAtUtc { get; set; }
    public string? DecisionNote { get; set; }
    public Guid? ReimbursedPayrollRecordId { get; set; }
}
