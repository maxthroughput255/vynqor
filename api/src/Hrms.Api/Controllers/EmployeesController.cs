using System.Text;
using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Employees;
using Hrms.Application.Features.Employees.Commands;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Organization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class EmployeesController(ISender sender) : ControllerBase
{
    [HttpGet]
    [RequirePermission("employees.view", "employees.manage")]
    [ProducesResponseType(typeof(PagedResult<EmployeeListItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] Guid? departmentId,
        [FromQuery] bool onlyActive = true,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var result = await sender.QueryAsync(
            new GetEmployeesQuery(search, departmentId, onlyActive, page, pageSize),
            ct);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    [RequirePermission("employees.view", "employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(typeof(EmployeeListItemDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(Guid id, CancellationToken ct)
    {
        var employee = await sender.QueryAsync(new GetEmployeeByIdQuery(id), ct);
        return employee is null ? NotFound() : Ok(employee);
    }

    [HttpGet("org-hierarchy")]
    [RequirePermission("employees.view", "employees.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<OrgNodeDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOrgHierarchy(CancellationToken ct)
    {
        var tree = await sender.QueryAsync(new GetOrgHierarchyQuery(), ct);
        return Ok(tree);
    }

    [HttpPost]
    [RequirePermission("employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateEmployeeCommand command, CancellationToken ct)
    {
        var id = await sender.SendAsync(command, ct);
        await this.RecordAuditAsync(
            sender,
            "Workforce",
            "EmployeeCreated",
            "Employee",
            id.ToString(),
            $"{command.EmployeeCode} · {command.FirstName} {command.LastName}".Trim(),
            $"Onboarded employee '{command.FirstName} {command.LastName}' ({command.EmployeeCode}) as {command.Role}.",
            afterState: new { command.EmployeeCode, command.Role, command.BaseSalary, command.Location },
            ct: ct);
        return CreatedAtAction(nameof(GetById), new { id }, new { id });
    }

    [HttpPut("{id:guid}")]
    [RequirePermission("employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateEmployeeRequest body, CancellationToken ct)
    {
        var before = await sender.QueryAsync(new GetEmployeeByIdQuery(id), ct);
        await sender.SendAsync(
            new UpdateEmployeeCommand(
                id,
                body.FirstName,
                body.MiddleName,
                body.LastName,
                body.Role,
                body.Location,
                body.BaseSalary,
                body.DepartmentId,
                body.ManagerId,
                body.AttendanceStatus),
            ct);

        var salaryChanged = before is not null && before.BaseSalary != body.BaseSalary;
        await this.RecordAuditAsync(
            sender,
            salaryChanged ? "Compensation" : "Workforce",
            salaryChanged ? "SalaryAndProfileUpdated" : "EmployeeUpdated",
            "Employee",
            id.ToString(),
            before?.FullName ?? $"{body.FirstName} {body.LastName}",
            salaryChanged
                ? $"Updated {before?.FullName}: base salary ${before?.BaseSalary:N0} → ${body.BaseSalary:N0}, role '{body.Role}'."
                : $"Updated employee profile for '{before?.FullName ?? id.ToString()}' ({body.Role}).",
            salaryChanged ? "Warning" : "Info",
            before is null ? null : new { before.Role, before.Location, before.BaseSalary, before.DepartmentName },
            new { body.Role, body.Location, body.BaseSalary, body.DepartmentId, body.ManagerId },
            ct);
        return NoContent();
    }

    [HttpGet("{id:guid}/onboarding")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(typeof(IReadOnlyList<OnboardingTaskDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOnboarding(Guid id, CancellationToken ct)
    {
        var tasks = await sender.QueryAsync(new GetEmployeeOnboardingQuery(id), ct);
        return Ok(tasks);
    }

    [HttpPost("{id:guid}/onboarding/{taskId:guid}/toggle")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> ToggleOnboardingTask(Guid id, Guid taskId, CancellationToken ct)
    {
        var completed = await sender.SendAsync(new ToggleOnboardingTaskCommand(id, taskId), ct);
        return Ok(new { isCompleted = completed });
    }

    [HttpGet("{id:guid}/timeline")]
    [RequirePermission("employees.view", "employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(typeof(IReadOnlyList<EmployeeTimelineEventDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTimeline(Guid id, CancellationToken ct)
    {
        var events = await sender.QueryAsync(new GetEmployeeTimelineQuery(id), ct);
        return Ok(events);
    }

    [HttpGet("{id:guid}/avatar")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAvatar(Guid id, CancellationToken ct)
    {
        var download = await sender.QueryAsync(new GetEmployeeAvatarQuery(id), ct);
        if (download is null)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public,max-age=3600";
        return File(download.Content, download.ContentType);
    }

    [HttpPost("{id:guid}/avatar")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [RequestSizeLimit(5_242_880)]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UploadAvatar(Guid id, [FromForm] IFormFile file, CancellationToken ct)
    {
        await using var stream = file.OpenReadStream();
        var avatarUrl = await sender.SendAsync(
            new UploadEmployeeAvatarCommand(id, file.FileName, file.ContentType, file.Length, stream),
            ct);
        return Ok(new { avatarUrl });
    }

    [HttpDelete("{id:guid}/avatar")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteAvatar(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteEmployeeAvatarCommand(id), ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [RequirePermission("employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Offboard(Guid id, CancellationToken ct)
    {
        var before = await sender.QueryAsync(new GetEmployeeByIdQuery(id), ct);
        await sender.SendAsync(new OffboardEmployeeCommand(id), ct);
        await this.RecordAuditAsync(
            sender,
            "Workforce",
            "EmployeeOffboarded",
            "Employee",
            id.ToString(),
            before?.FullName,
            $"Offboarded employee '{before?.FullName ?? id.ToString()}' ({before?.EmployeeCode ?? ""}).",
            "Critical",
            ct: ct);
        return NoContent();
    }

    [HttpGet("{id:guid}/documents")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(typeof(IReadOnlyList<EmployeeDocumentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDocuments(Guid id, CancellationToken ct)
    {
        var docs = await sender.QueryAsync(new GetEmployeeDocumentsQuery(id), ct);
        return Ok(docs);
    }

    [HttpPost("{id:guid}/documents")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [RequestSizeLimit(10_485_760)]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> UploadDocument(
        Guid id,
        [FromForm] string title,
        [FromForm] string category,
        [FromForm] IFormFile file,
        [FromForm] DateOnly? expiresOn = null,
        [FromForm] string? notes = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await using var stream = file.OpenReadStream();
        var docId = await sender.SendAsync(
            new UploadEmployeeDocumentCommand(
                id,
                title,
                category,
                file.FileName,
                file.ContentType,
                file.Length,
                stream,
                currentUser.DisplayName,
                expiresOn,
                notes),
            ct);
        return Ok(new { id = docId });
    }

    [HttpGet("{id:guid}/documents/{documentId:guid}/download")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadDocument(
        Guid id,
        Guid documentId,
        [FromQuery] bool inline = false,
        CancellationToken ct = default)
    {
        var download = await sender.QueryAsync(new DownloadEmployeeDocumentQuery(id, documentId), ct);
        if (download is null)
        {
            return NotFound();
        }

        return inline
            ? File(download.Content, download.ContentType)
            : File(download.Content, download.ContentType, download.FileName);
    }

    [HttpDelete("{id:guid}/documents/{documentId:guid}")]
    [RequirePermission("employees.manage", AllowSelfRouteParam = "id")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteDocument(Guid id, Guid documentId, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteEmployeeDocumentCommand(id, documentId), ct);
        return NoContent();
    }

    [HttpGet("{id:guid}/compensation")]
    [RequirePermission("employees.manage", "payroll.view", AllowSelfRouteParam = "id")]
    [ProducesResponseType(typeof(IReadOnlyList<SalaryRevisionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCompensationHistory(Guid id, CancellationToken ct)
    {
        var history = await sender.QueryAsync(new GetCompensationHistoryQuery(id), ct);
        return Ok(history);
    }

    [HttpGet("import-template.csv")]
    [RequirePermission("employees.manage")]
    public IActionResult DownloadImportTemplate()
    {
        const string csv =
            "EmployeeCode,FirstName,MiddleName,LastName,Email,Role,Location,BaseSalary,HireDate,DepartmentCode\n" +
            "EMP-3001,Sanya,,Kapoor,sanya.kapoor@oceanslate.io,Product Engineer,Bengaluru,115000,2026-12-28,ENG\n";
        return File(Encoding.UTF8.GetBytes(csv), "text/csv; charset=utf-8", "employee-import-template.csv");
    }

    [HttpPost("import-csv")]
    [RequirePermission("employees.manage")]
    [RequestSizeLimit(10_485_760)]
    [ProducesResponseType(typeof(BulkEmployeeImportResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ImportCsv(
        [FromForm] IFormFile file,
        [FromQuery] bool dryRun = true,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await using var stream = file.OpenReadStream();
        var result = await sender.SendAsync(new ImportEmployeesCsvCommand(stream, dryRun, currentUser.DisplayName), ct);
        return Ok(result);
    }

    [HttpGet("job-history")]
    [RequirePermission("employees.view", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<EmployeeJobChangeDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetJobHistory([FromQuery] Guid? employeeId, CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetEmployeeJobChangesQuery(employeeId), ct));

    [HttpPost("{id:guid}/job-changes")]
    [RequirePermission("employees.manage", "departments.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> RecordJobChange(Guid id, [FromBody] RecordJobChangeRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var changeId = await sender.SendAsync(
            new RecordEmployeeJobChangeCommand(
                id,
                body.ChangeType,
                body.NewRole,
                body.NewDepartmentId,
                body.NewLocation,
                body.CostCenterCode ?? "CC-100",
                body.EffectiveDate,
                body.Reason ?? string.Empty,
                currentUser.DisplayName),
            ct);
        await this.RecordAuditAsync(
            sender,
            "Workforce",
            "EmployeeJobChangeRecorded",
            "EmployeeJobChange",
            changeId.ToString(),
            null,
            $"Recorded '{body.ChangeType}' for employee '{id}' -> '{body.NewRole}'.",
            "Info",
            ct: ct);
        return CreatedAtAction(nameof(GetJobHistory), new { employeeId = id }, new { id = changeId });
    }
}

public sealed record UpdateEmployeeRequest(
    string FirstName,
    string? MiddleName,
    string LastName,
    string Role,
    string Location,
    decimal BaseSalary,
    Guid DepartmentId,
    Guid? ManagerId,
    Hrms.Domain.Enums.AttendanceStatus AttendanceStatus);

public sealed record RecordJobChangeRequest(
    string ChangeType,
    string NewRole,
    Guid? NewDepartmentId,
    string? NewLocation,
    string? CostCenterCode,
    DateOnly EffectiveDate,
    string? Reason);
