using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Training;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class TrainingController(ISender sender) : ControllerBase
{
    [HttpGet("courses")]
    [ProducesResponseType(typeof(IReadOnlyList<TrainingCourseDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCourses(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetTrainingCoursesQuery(), ct);
        return Ok(rows);
    }

    [HttpPost("courses")]
    [RequirePermission("training.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateCourse([FromBody] CreateCourseRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateTrainingCourseCommand(
                body.Code,
                body.Title,
                body.Category,
                body.Description,
                body.DurationHours,
                body.IsMandatory,
                body.ValidityMonths),
            ct);
        return CreatedAtAction(nameof(GetCourses), new { id }, new { id });
    }

    [HttpGet("enrollments")]
    [ProducesResponseType(typeof(IReadOnlyList<TrainingEnrollmentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEnrollments([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("training.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase);

        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<TrainingEnrollmentDto>());
            employeeId = currentUser.EmployeeId.Value;
        }

        var rows = await sender.QueryAsync(new GetTrainingEnrollmentsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost("enrollments")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Enroll([FromBody] EnrollCourseRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("training.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        var targetEmp = body.EmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile to enroll.");

        if (!canManageAll && currentUser.EmployeeId != targetEmp)
        {
            throw new ForbiddenException("You can only enroll yourself in training courses.");
        }

        var id = await sender.SendAsync(new EnrollTrainingCourseCommand(body.CourseId, targetEmp), ct);
        return Ok(new { id });
    }

    [HttpPost("enrollments/{id:guid}/complete")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Complete(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new CompleteTrainingEnrollmentCommand(id), ct);
        return NoContent();
    }
}

public sealed record CreateCourseRequest(
    string Code,
    string Title,
    string Category,
    string Description,
    int DurationHours,
    bool IsMandatory,
    int? ValidityMonths);

public sealed record EnrollCourseRequest(Guid CourseId, Guid? EmployeeId);
