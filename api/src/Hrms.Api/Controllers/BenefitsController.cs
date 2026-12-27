using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Benefits;
using Hrms.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class BenefitsController(ISender sender) : ControllerBase
{
    [HttpGet("plans")]
    [ProducesResponseType(typeof(IReadOnlyList<BenefitPlanDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPlans(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetBenefitPlansQuery(), ct);
        return Ok(rows);
    }

    [HttpPost("plans")]
    [RequirePermission("benefits.manage", "payroll.run", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreatePlan([FromBody] CreateBenefitPlanRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateBenefitPlanCommand(
                body.Code,
                body.Name,
                body.Category,
                body.Provider,
                body.Description,
                body.EmployerMonthlyContribution,
                body.EmployeeMonthlyContribution),
            ct);
        return CreatedAtAction(nameof(GetPlans), new { id }, new { id });
    }

    [HttpGet("enrollments")]
    [ProducesResponseType(typeof(IReadOnlyList<BenefitEnrollmentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEnrollments([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAll = currentUser.Permissions.Contains("benefits.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.view", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (!canViewAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<BenefitEnrollmentDto>());
            employeeId = currentUser.EmployeeId.Value;
        }

        var rows = await sender.QueryAsync(new GetBenefitEnrollmentsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost("enroll")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> Enroll([FromBody] EnrollBenefitRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("benefits.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        var targetEmployeeId = body.EmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile to update benefit enrollment.");

        if (!canManageAll && currentUser.EmployeeId != targetEmployeeId)
        {
            throw new ForbiddenException("You can only manage your own benefit enrollments.");
        }

        if (!Enum.TryParse<CoverageTier>(body.CoverageTier, true, out var tier))
        {
            tier = CoverageTier.Employee;
        }
        if (!Enum.TryParse<BenefitEnrollmentStatus>(body.Status, true, out var status))
        {
            status = BenefitEnrollmentStatus.Active;
        }

        var id = await sender.SendAsync(new EnrollBenefitCommand(targetEmployeeId, body.BenefitPlanId, tier, status), ct);
        return Ok(new { id });
    }

    [HttpGet("compensation-timeline")]
    [ProducesResponseType(typeof(IReadOnlyList<CompensationTimelineItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCompensationTimeline([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAll = currentUser.Permissions.Contains("payroll.view", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (!canViewAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<CompensationTimelineItemDto>());
            employeeId = currentUser.EmployeeId.Value;
        }

        var rows = await sender.QueryAsync(new GetCompensationTimelineQuery(employeeId), ct);
        return Ok(rows);
    }
}

public sealed record CreateBenefitPlanRequest(
    string Code,
    string Name,
    string Category,
    string Provider,
    string Description,
    decimal EmployerMonthlyContribution,
    decimal EmployeeMonthlyContribution);

public sealed record EnrollBenefitRequest(
    Guid? EmployeeId,
    Guid BenefitPlanId,
    string CoverageTier,
    string Status);
