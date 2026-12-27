using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class TaxDeclaration : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public int FiscalYear { get; set; } = 2026;
    public string TaxRegime { get; set; } = "Old Regime (Exemptions)";
    public decimal Section80CAmount { get; set; }
    public decimal HraRentAnnual { get; set; }
    public decimal MedicalInsuranceAmount { get; set; }
    public decimal NpsAndOtherAmount { get; set; }
    public decimal TotalDeclaredExemption { get; set; }
    public string ProofReference { get; set; } = string.Empty;
    public string Status { get; set; } = "Submitted";
    public string ReviewerNotes { get; set; } = string.Empty;
    public DateTime? ReviewedAtUtc { get; set; }
}

public class SalaryLoan : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string LoanType { get; set; } = "Salary Advance";
    public decimal PrincipalAmount { get; set; }
    public int TenureMonths { get; set; } = 6;
    public decimal MonthlyEmi { get; set; }
    public decimal RemainingBalance { get; set; }
    public int PaidInstallments { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public DateOnly? DisbursedDate { get; set; }
    public string ReviewerNotes { get; set; } = string.Empty;
}

public class FinalSettlement : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public DateOnly LastWorkingDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public decimal ProRatedSalary { get; set; }
    public int EncashedLeaveDays { get; set; }
    public decimal LeaveEncashmentAmount { get; set; }
    public decimal BonusOrGratuity { get; set; }
    public decimal PendingLoanRecovery { get; set; }
    public decimal NoticePeriodRecovery { get; set; }
    public decimal NetSettlementAmount { get; set; }
    public string Status { get; set; } = "Calculated";
    public string Notes { get; set; } = string.Empty;
    public DateTime? SettledAtUtc { get; set; }
}
