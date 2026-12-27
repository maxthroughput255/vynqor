using System.Text;
using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Projects;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class ProjectsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ProjectSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetProjects(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetProjectsQuery(), ct);
        return Ok(rows);
    }

    [HttpGet("pool")]
    [ProducesResponseType(typeof(IReadOnlyList<ResourcePoolMemberDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetResourcePool(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetResourcePoolQuery(), ct);
        return Ok(rows);
    }

    [HttpGet("allocations")]
    [ProducesResponseType(typeof(IReadOnlyList<ProjectAllocationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAllocations([FromQuery] Guid? projectId, [FromQuery] Guid? employeeId, CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetProjectAllocationsQuery(projectId, employeeId), ct);
        return Ok(rows);
    }

    [HttpPost]
    [RequirePermission("projects.manage", "departments.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateProject([FromBody] CreateProjectRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateProjectCommand(
                body.Code,
                body.Name,
                body.ClientName,
                body.DepartmentId,
                body.LeadEmployeeId,
                body.Priority,
                body.StartDate,
                body.EndDate,
                body.AllocatedBudget,
                body.Description),
            ct);
        return CreatedAtAction(nameof(GetProjects), new { id }, new { id });
    }

    [HttpPatch("{id:guid}/status")]
    [RequirePermission("projects.manage", "departments.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateProjectStatusRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new UpdateProjectStatusCommand(id, body.Status), ct);
        return Ok(new { id, status });
    }

    [HttpPost("allocations")]
    [RequirePermission("projects.manage", "team.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> AssignResource([FromBody] AssignResourceRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new AssignResourceCommand(
                body.ProjectId,
                body.EmployeeId,
                body.RoleOnProject,
                body.AllocationPercent,
                body.BillableType,
                body.HourlyRate,
                body.StartDate,
                body.EndDate,
                body.Notes),
            ct);
        return CreatedAtAction(nameof(GetAllocations), new { id }, new { id });
    }

    [HttpPost("allocations/{id:guid}/release")]
    [RequirePermission("projects.manage", "team.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ReleaseAllocation(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new ReleaseAllocationCommand(id), ct);
        return NoContent();
    }

    [HttpGet("timesheets")]
    [ProducesResponseType(typeof(IReadOnlyList<ProjectTimeEntryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTimesheets(
        [FromQuery] Guid? projectId,
        [FromQuery] Guid? employeeId,
        [FromQuery] string? status,
        CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetProjectTimesheetsQuery(projectId, employeeId, status), ct);
        return Ok(rows);
    }

    [HttpGet("utilization")]
    [ProducesResponseType(typeof(IReadOnlyList<ProjectUtilizationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUtilization(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetProjectUtilizationQuery(), ct);
        return Ok(rows);
    }

    [HttpGet("timesheets/export.csv")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    public async Task<IActionResult> ExportTimesheetsCsv(
        [FromQuery] Guid? projectId,
        [FromQuery] string? status,
        CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetProjectTimesheetsQuery(projectId, null, status), ct);
        var sb = new StringBuilder();
        sb.AppendLine("WeekStartDate,ProjectCode,ProjectName,ClientName,EmployeeCode,EmployeeName,Role,BillableHours,InternalHours,HourlyRate,BillableAmount,Status");
        foreach (var r in rows)
        {
            sb.AppendLine(string.Join(",",
                CsvCell(r.WeekStartDate.ToString("yyyy-MM-dd")),
                CsvCell(r.ProjectCode),
                CsvCell(r.ProjectName),
                CsvCell(r.ClientName),
                CsvCell(r.EmployeeCode),
                CsvCell(r.EmployeeName),
                CsvCell(r.RoleOnProject),
                r.BillableHours.ToString("0.00"),
                r.InternalHours.ToString("0.00"),
                r.HourlyRate?.ToString("0.00") ?? "",
                r.BillableAmount.ToString("0.00"),
                CsvCell(r.Status)));
        }
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", "project-utilization-billing.csv");
    }

    [HttpPost("timesheets")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> SubmitTimesheet([FromBody] SubmitProjectTimesheetRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new SubmitProjectTimesheetCommand(
                body.ProjectId,
                body.EmployeeId,
                body.WeekStartDate,
                body.BillableHours,
                body.InternalHours,
                body.HourlyRate,
                body.Notes),
            ct);
        return CreatedAtAction(nameof(GetTimesheets), new { id }, new { id });
    }

    [HttpPatch("timesheets/{id:guid}/decision")]
    [RequirePermission("projects.manage", "team.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> DecideTimesheet(Guid id, [FromBody] DecideProjectTimesheetRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(
            new DecideProjectTimesheetCommand(id, body.Status, body.ReviewerEmployeeId, body.ReviewerNotes),
            ct);
        return Ok(new { id, status });
    }

    private static string CsvCell(string? value)
    {
        var text = value ?? string.Empty;
        if (text.Length > 0 && (text[0] == '=' || text[0] == '+' || text[0] == '-' || text[0] == '@'))
        {
            text = "'" + text;
        }
        return $"\"{text.Replace("\"", "\"\"")}\"";
    }
}

public sealed record CreateProjectRequest(
    string Code,
    string Name,
    string ClientName,
    Guid DepartmentId,
    Guid? LeadEmployeeId,
    string Priority,
    DateOnly StartDate,
    DateOnly? EndDate,
    decimal AllocatedBudget,
    string? Description);

public sealed record UpdateProjectStatusRequest(string Status);

public sealed record AssignResourceRequest(
    Guid ProjectId,
    Guid EmployeeId,
    string RoleOnProject,
    int AllocationPercent,
    string BillableType,
    decimal? HourlyRate,
    DateOnly StartDate,
    DateOnly? EndDate,
    string? Notes);

public sealed record SubmitProjectTimesheetRequest(
    Guid ProjectId,
    Guid EmployeeId,
    DateOnly WeekStartDate,
    decimal BillableHours,
    decimal InternalHours,
    decimal? HourlyRate,
    string? Notes);

public sealed record DecideProjectTimesheetRequest(
    string Status,
    Guid? ReviewerEmployeeId,
    string? ReviewerNotes);
