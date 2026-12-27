using Hrms.Domain.Common;
using Hrms.Domain.Enums;

namespace Hrms.Domain.Entities;

public class Employee : TenantScopedEntity
{
    public string EmployeeCode { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string? MiddleName { get; set; }
    public string LastName { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;

    public static string BuildFullName(string firstName, string? middleName, string lastName)
    {
        return string.Join(
            " ",
            new[] { firstName?.Trim(), middleName?.Trim(), lastName?.Trim() }
                .Where(part => !string.IsNullOrWhiteSpace(part)));
    }
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public decimal BaseSalary { get; set; }
    public DateOnly HireDate { get; set; }
    public AttendanceStatus AttendanceStatus { get; set; } = AttendanceStatus.Present;
    public bool IsActive { get; set; } = true;

    public int AnnualLeaveBalance { get; set; } = 20;
    public int SickLeaveBalance { get; set; } = 10;

    public string? AvatarBlobName { get; set; }
    public string? AvatarContentType { get; set; }
    public DateTime? AvatarUpdatedAtUtc { get; set; }

    public Guid DepartmentId { get; set; }
    public Department? Department { get; set; }

    public Guid? ManagerId { get; set; }
    public Employee? Manager { get; set; }
    public ICollection<Employee> DirectReports { get; set; } = new List<Employee>();

    public ICollection<LeaveRequest> LeaveRequests { get; set; } = new List<LeaveRequest>();
    public ICollection<PayrollRecord> PayrollRecords { get; set; } = new List<PayrollRecord>();
    public ICollection<OnboardingTask> OnboardingTasks { get; set; } = new List<OnboardingTask>();
}
