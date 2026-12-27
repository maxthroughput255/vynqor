using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Lifecycle;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class LifecycleController(ISender sender) : ControllerBase
{
    [HttpGet("tasks")]
    [ProducesResponseType(typeof(IReadOnlyList<LifecycleTaskDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTasks(
        [FromQuery] Guid? employeeId = null,
        [FromQuery] string? category = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        IReadOnlyList<Guid>? scopedIds = null;
        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<LifecycleTaskDto>());

            if (currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase))
            {
                var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
                var list = new List<Guid>(teamIds.Count + 1) { currentUser.EmployeeId.Value };
                list.AddRange(teamIds);
                scopedIds = list;
            }
            else
            {
                employeeId = currentUser.EmployeeId.Value;
            }
        }

        var rows = await sender.QueryAsync(new GetLifecycleTasksQuery(employeeId, scopedIds, category), ct);
        return Ok(rows);
    }

    [HttpPost("tasks")]
    [RequirePermission("employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateTask([FromBody] CreateLifecycleTaskRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(new CreateLifecycleTaskCommand(body.EmployeeId, body.Title, body.Category), ct);
        return CreatedAtAction(nameof(GetTasks), new { id }, new { id });
    }

    [HttpPost("offboarding-checklist/{employeeId:guid}")]
    [RequirePermission("employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> GenerateOffboardingChecklist(Guid employeeId, CancellationToken ct)
    {
        var added = await sender.SendAsync(new GenerateOffboardingChecklistCommand(employeeId), ct);
        return Ok(new { added });
    }
}

public sealed record CreateLifecycleTaskRequest(Guid EmployeeId, string Title, string Category);
