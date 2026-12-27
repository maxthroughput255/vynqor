using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class AttendanceLog : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }

    public DateOnly WorkDate { get; set; }
    public DateTime CheckInUtc { get; set; }
    public DateTime? CheckOutUtc { get; set; }
    public decimal TotalHours { get; set; }
    public decimal OvertimeHours { get; set; }
    public string WorkMode { get; set; } = "Office";
    public string? Notes { get; set; }
    public string LocationLabel { get; set; } = "HQ / Web";
    public string ClientIp { get; set; } = string.Empty;
    public bool GeoVerified { get; set; } = true;
}

public class AttendanceRegularization : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public DateOnly WorkDate { get; set; }
    public string RequestType { get; set; } = "MissedPunch";
    public string RequestedCheckIn { get; set; } = "09:00";
    public string RequestedCheckOut { get; set; } = "18:00";
    public decimal RequestedHours { get; set; } = 8m;
    public string LocationLabel { get; set; } = "HQ Office";
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public string ReviewerNotes { get; set; } = string.Empty;
    public DateTime? DecidedAtUtc { get; set; }
}

public class CompOffCredit : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public DateOnly WorkedDate { get; set; }
    public decimal HoursWorked { get; set; }
    public int DaysCredited { get; set; } = 1;
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public DateOnly ExpiresOn { get; set; }
    public string ReviewerNotes { get; set; } = string.Empty;
    public DateTime? DecidedAtUtc { get; set; }
}
