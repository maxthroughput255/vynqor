using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Expenses;
using Hrms.Application.Features.Notifications;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class ExpensesController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ExpenseClaimDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] Guid? employeeId = null,
        [FromQuery] string? status = null,
        [FromQuery] string? category = null,
        [FromQuery] string? search = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canApproveAll = currentUser.Permissions.Contains("expenses.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        IReadOnlyList<Guid>? scopedIds = null;
        if (!canApproveAll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                return Ok(Array.Empty<ExpenseClaimDto>());
            }

            if (currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase))
            {
                var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
                var allowed = new List<Guid>(teamIds.Count + 1) { currentUser.EmployeeId.Value };
                allowed.AddRange(teamIds);
                scopedIds = allowed;
            }
            else
            {
                employeeId = currentUser.EmployeeId.Value;
            }
        }

        var rows = await sender.QueryAsync(
            new GetExpenseClaimsQuery(employeeId, status, category, search, scopedIds),
            ct);
        return Ok(rows);
    }

    [HttpPost]
    [RequirePermission("expenses.submit", "expenses.approve", "team.manage")]
    [RequestSizeLimit(10_485_760)]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Submit(
        [FromForm] Guid? employeeId,
        [FromForm] string title,
        [FromForm] string category,
        [FromForm] decimal amount,
        [FromForm] DateOnly expenseDate,
        [FromForm] string? currency = "USD",
        [FromForm] string? merchant = null,
        [FromForm] string? notes = null,
        [FromForm] IFormFile? receipt = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canSubmitForOthers = currentUser.Permissions.Contains("expenses.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        var targetEmployeeId = employeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile for this expense claim.");

        if (!canSubmitForOthers && currentUser.EmployeeId != targetEmployeeId)
        {
            throw new ForbiddenException("You can only submit expense claims for your own employee record.");
        }

        await using var stream = receipt?.OpenReadStream();
        var claimId = await sender.SendAsync(
            new SubmitExpenseClaimCommand(
                targetEmployeeId,
                title,
                category,
                amount,
                currency ?? "USD",
                expenseDate,
                merchant,
                notes,
                receipt?.FileName,
                receipt?.ContentType,
                receipt?.Length ?? 0,
                stream),
            ct);

        await this.RecordAuditAsync(
            sender,
            "Payroll",
            "ExpenseClaimSubmitted",
            "ExpenseClaim",
            claimId.ToString(),
            title,
            $"Submitted expense claim '{title}' for ${amount:N2} ({category}).",
            ct: ct);

        await sender.SendAsync(
            new EmitWorkflowNotificationCommand(
                "Expense Claim Awaiting Approval",
                $"{currentUser.DisplayName} submitted '{title}' (${amount:N2}).",
                "Payroll",
                "Info",
                "expenses",
                claimId.ToString(),
                TargetEmployeeIds: null,
                ManagerOfEmployeeIds: [targetEmployeeId],
                TargetPermissions: ["expenses.approve"],
                ExcludeUserId: currentUser.Id),
            ct);

        return CreatedAtAction(nameof(GetAll), new { id = claimId }, new { id = claimId });
    }

    [HttpPost("{id:guid}/decision")]
    [RequirePermission("expenses.approve", "team.manage", "payroll.run")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Decide(
        Guid id,
        [FromBody] DecideExpenseRequest body,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var meta = await sender.QueryAsync(new GetExpenseClaimMetaQuery(id), ct)
            ?? throw new NotFoundException($"Expense claim '{id}' was not found.");

        var canApproveAll = currentUser.Permissions.Contains("expenses.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (!canApproveAll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                throw new ForbiddenException("Your manager account is not linked to an employee profile.");
            }
            var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
            if (!teamIds.Contains(meta.EmployeeId))
            {
                throw new ForbiddenException("Managers can only approve expense claims for employees in their reporting chain.");
            }
        }

        await sender.SendAsync(
            new DecideExpenseClaimCommand(id, body.Approve, currentUser.DisplayName, body.DecisionNote),
            ct);

        await this.RecordAuditAsync(
            sender,
            "Payroll",
            body.Approve ? "ExpenseClaimApproved" : "ExpenseClaimDeclined",
            "ExpenseClaim",
            id.ToString(),
            meta.Title,
            $"{(body.Approve ? "Approved" : "Declined")} expense claim '{meta.Title}'.",
            body.Approve ? "Info" : "Warning",
            ct: ct);

        await sender.SendAsync(
            new EmitWorkflowNotificationCommand(
                body.Approve ? "Expense Claim Approved" : "Expense Claim Declined",
                body.Approve
                    ? $"'{meta.Title}' was approved by {currentUser.DisplayName} and queued for your next payroll run."
                    : $"'{meta.Title}' was declined: {body.DecisionNote}",
                "Payroll",
                body.Approve ? "Info" : "Warning",
                "expenses",
                id.ToString(),
                TargetEmployeeIds: [meta.EmployeeId],
                ExcludeUserId: currentUser.Id),
            ct);

        return NoContent();
    }

    [HttpGet("{id:guid}/receipt")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReceipt(
        Guid id,
        [FromQuery] bool inline = false,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var meta = await sender.QueryAsync(new GetExpenseClaimMetaQuery(id), ct);
        if (meta is null) return NotFound();

        var canApproveAll = currentUser.Permissions.Contains("expenses.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        var canAccess = canApproveAll || currentUser.EmployeeId == meta.EmployeeId;
        if (!canAccess &&
            currentUser.EmployeeId.HasValue &&
            currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase))
        {
            var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
            canAccess = teamIds.Contains(meta.EmployeeId);
        }

        if (!canAccess)
        {
            throw new ForbiddenException("You do not have permission to view this expense receipt.");
        }

        var download = await sender.QueryAsync(new DownloadExpenseReceiptQuery(id), ct);
        if (download is null) return NotFound();

        return inline
            ? File(download.Value.Content, download.Value.ContentType)
            : File(download.Value.Content, download.Value.ContentType, download.Value.FileName);
    }
}

public sealed record DecideExpenseRequest(
    bool Approve,
    string? DecisionNote);
