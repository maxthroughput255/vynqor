using System.Text;
using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Attendance;
using Hrms.Application.Features.Employees;
using Hrms.Application.Features.Employees.Queries;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class ReportsController(ISender sender) : ControllerBase
{
    private static string Csv(string? val) => $"\"{(val ?? string.Empty).Replace("\"", "\"\"")}\"";

    [HttpGet("employees.csv")]
    [RequirePermission("employees.view", "employees.manage")]
    public async Task<IActionResult> ExportEmployees(CancellationToken ct)
    {
        var page = await sender.QueryAsync(new GetEmployeesQuery(OnlyActive: false, Page: 1, PageSize: 100), ct);
        var sb = new StringBuilder();
        sb.AppendLine("EmployeeCode,FirstName,MiddleName,LastName,FullName,Email,Role,Department,Location,BaseSalary,HireDate,Status,IsActive,AnnualLeaveBalance,SickLeaveBalance");

        foreach (var e in page.Items)
        {
            sb.AppendLine(string.Join(",",
                Csv(e.EmployeeCode),
                Csv(e.FirstName),
                Csv(e.MiddleName),
                Csv(e.LastName),
                Csv(e.FullName),
                Csv(e.Email),
                Csv(e.Role),
                Csv(e.DepartmentName),
                Csv(e.Location),
                e.BaseSalary.ToString("F2"),
                Csv(e.HireDate.ToString("yyyy-MM-dd")),
                Csv(e.AttendanceStatus),
                e.IsActive ? "Active" : "Inactive",
                e.AnnualLeaveBalance,
                e.SickLeaveBalance));
        }

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv; charset=utf-8", $"employee-roster-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("attendance.csv")]
    [RequirePermission("employees.manage", "payroll.view", "team.manage")]
    public async Task<IActionResult> ExportAttendance(CancellationToken ct)
    {
        var logs = await sender.QueryAsync(new GetAttendanceLogsQuery(), ct);
        var sb = new StringBuilder();
        sb.AppendLine("EmployeeCode,EmployeeName,Department,WorkDate,WorkMode,TotalHours,OvertimeHours,CheckInUtc,CheckOutUtc,Notes");

        foreach (var a in logs)
        {
            sb.AppendLine(string.Join(",",
                Csv(a.EmployeeCode),
                Csv(a.EmployeeName),
                Csv(a.DepartmentName),
                Csv(a.WorkDate.ToString("yyyy-MM-dd")),
                Csv(a.WorkMode),
                a.TotalHours.ToString("F2"),
                a.OvertimeHours.ToString("F2"),
                Csv(a.CheckInUtc.ToString("O")),
                Csv(a.CheckOutUtc?.ToString("O")),
                Csv(a.Notes)));
        }

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv; charset=utf-8", $"attendance-register-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("compliance-matrix.csv")]
    [RequirePermission("employees.manage", "audit.view")]
    public async Task<IActionResult> ExportComplianceMatrix(CancellationToken ct)
    {
        var docs = await sender.QueryAsync(new GetDocumentVaultQuery(), ct);
        var sb = new StringBuilder();
        sb.AppendLine("EmployeeCode,EmployeeName,Department,DocumentTitle,Category,FileName,VerificationStatus,ExpiresOn,UploadedBy,ReviewedBy,CreatedAtUtc");

        foreach (var d in docs)
        {
            sb.AppendLine(string.Join(",",
                Csv(d.EmployeeCode),
                Csv(d.EmployeeFullName),
                Csv(d.DepartmentName),
                Csv(d.Title),
                Csv(d.Category),
                Csv(d.FileName),
                Csv(d.Status),
                Csv(d.ExpiresOn?.ToString("yyyy-MM-dd") ?? "No Expiry"),
                Csv(d.UploadedBy),
                Csv(d.ReviewedBy),
                Csv(d.CreatedAtUtc.ToString("O"))));
        }

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv; charset=utf-8", $"document-compliance-{DateTime.UtcNow:yyyyMMdd}.csv");
    }
}
