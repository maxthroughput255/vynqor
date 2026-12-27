using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class TravelRequest : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string TripTitle { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public int TravelDays { get; set; }
    public string Currency { get; set; } = "USD";
    public decimal PerDiemDailyRate { get; set; }
    public decimal PerDiemTotalLocal { get; set; }
    public decimal AdvanceRequestedLocal { get; set; }
    public decimal ExchangeRateToUsd { get; set; } = 1m;
    public decimal ApprovedAdvanceUsd { get; set; }
    public decimal EstimatedTotalUsd { get; set; }
    public string ProjectCode { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public string Notes { get; set; } = string.Empty;
    public string ReviewerNotes { get; set; } = string.Empty;
    public DateTime? DecidedAtUtc { get; set; }
}
