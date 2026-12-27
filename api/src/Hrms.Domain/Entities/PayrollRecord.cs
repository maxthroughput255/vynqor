using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class PayrollRecord : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }

    public int Year { get; set; }
    public int Month { get; set; }
    public decimal GrossPay { get; set; }
    public decimal OvertimePay { get; set; }
    public decimal ReimbursementPay { get; set; }
    public decimal AllowancesPay { get; set; }
    public decimal TaxDeduction { get; set; }
    public decimal BenefitDeduction { get; set; }
    public decimal LoanDeduction { get; set; }
    public decimal NetPay { get; set; }
    public bool IsDisbursed { get; set; }
    public DateOnly PayDate { get; set; }
}
