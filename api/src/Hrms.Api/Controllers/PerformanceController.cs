using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Notifications;
using Hrms.Application.Features.Performance;
using Hrms.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class PerformanceController(ISender sender) : ControllerBase
{
    [HttpGet("goals")]
    [ProducesResponseType(typeof(IReadOnlyList<PerformanceGoalDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGoals([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("performance.manage", StringComparer.OrdinalIgnoreCase);

        IReadOnlyList<Guid>? scopedIds = null;
        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<PerformanceGoalDto>());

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

        var rows = await sender.QueryAsync(new GetPerformanceGoalsQuery(employeeId, scopedIds), ct);
        return Ok(rows);
    }

    [HttpPost("goals")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateGoal([FromBody] CreateGoalRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("performance.manage", StringComparer.OrdinalIgnoreCase);

        var targetEmployeeId = body.EmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile for this goal.");
        if (!canManageAll && currentUser.EmployeeId != targetEmployeeId)
        {
            throw new ForbiddenException("You can only create OKR goals for yourself.");
        }

        var id = await sender.SendAsync(
            new CreatePerformanceGoalCommand(targetEmployeeId, body.Title, body.CycleLabel, body.MetricTarget, body.OwnerNote),
            ct);
        return CreatedAtAction(nameof(GetGoals), new { id }, new { id });
    }

    [HttpPut("goals/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateGoal(Guid id, [FromBody] UpdateGoalRequest body, CancellationToken ct)
    {
        if (!Enum.TryParse<GoalStatus>(body.Status, true, out var status))
        {
            return BadRequest(new { detail = "Status must be OnTrack, AtRisk, or Completed." });
        }
        await sender.SendAsync(new UpdatePerformanceGoalCommand(id, body.ProgressPercent, status, body.OwnerNote), ct);
        return NoContent();
    }

    [HttpGet("reviews")]
    [ProducesResponseType(typeof(IReadOnlyList<PerformanceReviewDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReviews([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("performance.manage", StringComparer.OrdinalIgnoreCase);

        IReadOnlyList<Guid>? scopedIds = null;
        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<PerformanceReviewDto>());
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

        var rows = await sender.QueryAsync(new GetPerformanceReviewsQuery(employeeId, scopedIds), ct);
        return Ok(rows);
    }

    [HttpPost("reviews")]
    [RequirePermission("performance.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateReview([FromBody] CreateReviewRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreatePerformanceReviewCommand(body.EmployeeId, body.CycleLabel, body.ReviewerEmployeeId),
            ct);
        await sender.SendAsync(
            new EmitWorkflowNotificationCommand(
                $"Performance Review Initiated ({body.CycleLabel})",
                "A new performance review cycle has been opened for your self-assessment.",
                "Compliance",
                "Info",
                "performance",
                id.ToString(),
                TargetEmployeeIds: [body.EmployeeId]),
            ct);
        return CreatedAtAction(nameof(GetReviews), new { id }, new { id });
    }

    [HttpPost("reviews/{id:guid}/self-submit")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SubmitSelfReview(Guid id, [FromBody] SubmitSelfReviewRequest body, CancellationToken ct)
    {
        await sender.SendAsync(new SubmitSelfReviewCommand(id, body.SelfRating, body.SelfSummary), ct);
        return NoContent();
    }

    [HttpPost("reviews/{id:guid}/complete")]
    [RequirePermission("performance.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> CompleteReview(Guid id, [FromBody] CompleteManagerReviewRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(
            new CompleteManagerReviewCommand(
                id,
                body.ManagerRating,
                body.ManagerFeedback,
                body.ProposedSalaryIncreasePercent,
                body.ApplySalaryIncrease,
                currentUser.DisplayName),
            ct);

        await this.RecordAuditAsync(
            sender,
            body.ApplySalaryIncrease ? "Compensation" : "Workforce",
            "PerformanceReviewCompleted",
            "PerformanceReview",
            id.ToString(),
            null,
            $"Completed performance review '{id}' (rating={body.ManagerRating}/5{(body.ApplySalaryIncrease ? $", salary raise +{body.ProposedSalaryIncreasePercent:0.##}%" : "")}).",
            body.ApplySalaryIncrease ? "Warning" : "Info",
            ct: ct);
        return NoContent();
    }

    [HttpGet("succession")]
    [ProducesResponseType(typeof(IReadOnlyList<SuccessionPlanDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSuccessionPlans(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetSuccessionPlansQuery(), ct);
        return Ok(rows);
    }

    [HttpPut("succession")]
    [RequirePermission("performance.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpsertSuccession([FromBody] UpsertSuccessionRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new UpsertSuccessionPlanCommand(
                body.EmployeeId,
                body.TargetRoleTitle,
                body.PerformanceTier,
                body.PotentialTier,
                body.ReadinessHorizon,
                body.RetentionRisk,
                body.BackupEmployeeId,
                body.DevelopmentFocus),
            ct);
        return Ok(new { id });
    }

    [HttpDelete("succession/{id:guid}")]
    [RequirePermission("performance.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteSuccession(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteSuccessionPlanCommand(id), ct);
        return NoContent();
    }

    [HttpGet("one-on-ones")]
    [ProducesResponseType(typeof(IReadOnlyList<OneOnOneMeetingDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOneOnOnes([FromQuery] Guid? employeeId, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("performance.manage", StringComparer.OrdinalIgnoreCase);
        if (!canManageAll && !employeeId.HasValue)
        {
            employeeId = currentUser.EmployeeId;
        }
        var rows = await sender.QueryAsync(new GetOneOnOneMeetingsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost("one-on-ones")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateOneOnOne([FromBody] CreateOneOnOneRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var mgrId = body.ManagerEmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select a manager or coach for this 1-on-1 meeting.");
        var id = await sender.SendAsync(
            new CreateOneOnOneCommand(
                body.EmployeeId,
                mgrId,
                body.MeetingDate,
                body.Agenda,
                body.ActionItems,
                body.MoodRating),
            ct);
        return Ok(new { id });
    }

    [HttpPatch("one-on-ones/{id:guid}/complete")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> CompleteOneOnOne(Guid id, [FromBody] CompleteOneOnOneRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new CompleteOneOnOneCommand(id, body.ActionItems, body.MoodRating), ct);
        return Ok(new { id, status });
    }

    [HttpGet("feedback-360")]
    [ProducesResponseType(typeof(IReadOnlyList<Feedback360Dto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFeedback360([FromQuery] Guid? subjectEmployeeId, CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetFeedback360Query(subjectEmployeeId), ct);
        return Ok(rows);
    }

    [HttpPost("feedback-360")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> SubmitFeedback360([FromBody] SubmitFeedback360Request body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var reviewerId = body.ReviewerEmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select a reviewer profile for 360 feedback.");
        var id = await sender.SendAsync(
            new SubmitFeedback360Command(
                body.SubjectEmployeeId,
                reviewerId,
                body.RelationshipType,
                body.CycleLabel,
                body.Rating,
                body.Strengths,
                body.GrowthAreas,
                body.IsAnonymous),
            ct);
        return Ok(new { id });
    }

    [HttpGet("merit-cycles")]
    [ProducesResponseType(typeof(IReadOnlyList<MeritNominationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMeritNominations([FromQuery] string? cycleLabel, CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetMeritNominationsQuery(cycleLabel), ct));

    [HttpPost("merit-cycles")]
    [RequirePermission("performance.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateMeritNomination([FromBody] CreateMeritNominationRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateMeritNominationCommand(
                body.EmployeeId,
                body.CycleLabel,
                body.MeritIncreasePercent,
                body.BonusAmount,
                body.CompaRatioPercent,
                body.CalibrationRating,
                body.Justification),
            ct);
        return CreatedAtAction(nameof(GetMeritNominations), new { id }, new { id });
    }

    [HttpPost("merit-cycles/{id:guid}/apply")]
    [RequirePermission("performance.manage", "employees.manage", "payroll.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> ApplyMeritNomination(Guid id, [FromBody] ApplyMeritRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var status = await sender.SendAsync(
            new ApplyMeritNominationCommand(id, body.ApproveAndApply, currentUser.DisplayName),
            ct);
        if (body.ApproveAndApply)
        {
            await this.RecordAuditAsync(
                sender,
                "Compensation",
                "MeritCycleApplied",
                "MeritCycleNomination",
                id.ToString(),
                null,
                $"Applied calibrated merit increase '{id}' by '{currentUser.DisplayName}'.",
                "Warning",
                ct: ct);
        }
        return Ok(new { id, status });
    }

    [HttpGet("pips")]
    [ProducesResponseType(typeof(IReadOnlyList<PipPlanDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPipPlans([FromQuery] Guid? employeeId, CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetPipPlansQuery(employeeId), ct));

    [HttpPost("pips")]
    [RequirePermission("performance.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreatePipPlan([FromBody] CreatePipRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreatePipPlanCommand(
                body.EmployeeId,
                body.CoachEmployeeId,
                body.Title,
                body.DurationDays,
                body.StartDate,
                body.MilestonesSummary),
            ct);
        return CreatedAtAction(nameof(GetPipPlans), new { id }, new { id });
    }

    [HttpPatch("pips/{id:guid}")]
    [RequirePermission("performance.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdatePipPlan(Guid id, [FromBody] UpdatePipRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(
            new UpdatePipPlanCommand(id, body.ProgressPercent, body.Status, body.OutcomeNotes),
            ct);
        return Ok(new { id, status });
    }
}

public sealed record CreateGoalRequest(Guid? EmployeeId, string Title, string CycleLabel, string MetricTarget, string? OwnerNote = null);
public sealed record UpdateGoalRequest(int ProgressPercent, string Status, string? OwnerNote = null);
public sealed record CreateReviewRequest(Guid EmployeeId, string CycleLabel, Guid? ReviewerEmployeeId = null);
public sealed record SubmitSelfReviewRequest(int SelfRating, string SelfSummary);
public sealed record CompleteManagerReviewRequest(
    int ManagerRating,
    string ManagerFeedback,
    decimal? ProposedSalaryIncreasePercent,
    bool ApplySalaryIncrease = false);

public sealed record UpsertSuccessionRequest(
    Guid EmployeeId,
    string TargetRoleTitle,
    int PerformanceTier,
    int PotentialTier,
    string ReadinessHorizon,
    string RetentionRisk,
    Guid? BackupEmployeeId,
    string? DevelopmentFocus);

public sealed record CreateOneOnOneRequest(
    Guid EmployeeId,
    Guid? ManagerEmployeeId,
    DateOnly MeetingDate,
    string Agenda,
    string? ActionItems,
    int MoodRating = 4);

public sealed record CompleteOneOnOneRequest(string? ActionItems, int MoodRating = 5);

public sealed record SubmitFeedback360Request(
    Guid SubjectEmployeeId,
    Guid? ReviewerEmployeeId,
    string RelationshipType,
    string CycleLabel,
    int Rating,
    string Strengths,
    string? GrowthAreas,
    bool IsAnonymous);

public sealed record CreateMeritNominationRequest(
    Guid EmployeeId,
    string CycleLabel,
    decimal MeritIncreasePercent,
    decimal BonusAmount,
    decimal CompaRatioPercent,
    int CalibrationRating,
    string Justification);

public sealed record ApplyMeritRequest(bool ApproveAndApply = true);

public sealed record CreatePipRequest(
    Guid EmployeeId,
    Guid? CoachEmployeeId,
    string Title,
    int DurationDays,
    DateOnly StartDate,
    string MilestonesSummary);

public sealed record UpdatePipRequest(int ProgressPercent, string Status, string? OutcomeNotes = null);
