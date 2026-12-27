using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Notifications;
using Hrms.Application.Features.Recruitment;
using Hrms.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission("recruitment.manage", "employees.manage")]
public sealed class RecruitmentController(ISender sender) : ControllerBase
{
    [HttpGet("requisitions")]
    [ProducesResponseType(typeof(IReadOnlyList<JobRequisitionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRequisitions(CancellationToken ct)
    {
        var items = await sender.QueryAsync(new GetJobRequisitionsQuery(), ct);
        return Ok(items);
    }

    [HttpPost("requisitions")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateRequisition([FromBody] CreateJobRequisitionCommand command, CancellationToken ct)
    {
        var id = await sender.SendAsync(command, ct);
        await this.RecordAuditAsync(
            sender,
            "Workforce",
            "JobRequisitionCreated",
            "JobRequisition",
            id.ToString(),
            command.Title,
            $"Opened job requisition '{command.Title}' ({command.Openings} opening(s)).",
            ct: ct);
        return CreatedAtAction(nameof(GetRequisitions), new { id }, new { id });
    }

    [HttpPut("requisitions/{id:guid}/status")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateRequisitionStatus(
        Guid id,
        [FromBody] UpdateRequisitionStatusRequest body,
        CancellationToken ct)
    {
        if (!Enum.TryParse<RequisitionStatus>(body.Status, true, out var status))
        {
            return BadRequest(new { detail = "Status must be Open, Paused, or Closed." });
        }
        await sender.SendAsync(new UpdateRequisitionStatusCommand(id, status), ct);
        return NoContent();
    }

    [HttpGet("candidates")]
    [ProducesResponseType(typeof(IReadOnlyList<CandidateDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCandidates([FromQuery] Guid? requisitionId = null, CancellationToken ct = default)
    {
        var items = await sender.QueryAsync(new GetCandidatesQuery(requisitionId), ct);
        return Ok(items);
    }

    [HttpPost("candidates")]
    [RequestSizeLimit(10_485_760)]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateCandidate(
        [FromForm] Guid jobRequisitionId,
        [FromForm] string firstName,
        [FromForm] string? middleName,
        [FromForm] string lastName,
        [FromForm] string email,
        [FromForm] string? phone,
        [FromForm] int rating = 4,
        [FromForm] string? notes = null,
        [FromForm] IFormFile? resume = null,
        CancellationToken ct = default)
    {
        await using var stream = resume?.OpenReadStream();
        var id = await sender.SendAsync(
            new CreateCandidateCommand(
                jobRequisitionId,
                firstName,
                middleName,
                lastName,
                email,
                phone,
                rating,
                notes,
                resume?.FileName,
                resume?.ContentType,
                resume?.Length ?? 0,
                stream),
            ct);

        await this.RecordAuditAsync(
            sender,
            "Workforce",
            "CandidateAdded",
            "CandidateApplication",
            id.ToString(),
            $"{firstName} {lastName}".Trim(),
            $"Added candidate '{firstName} {lastName}' to recruiting pipeline.",
            ct: ct);
        return CreatedAtAction(nameof(GetCandidates), new { id }, new { id });
    }

    [HttpPut("candidates/{id:guid}/stage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> MoveStage(Guid id, [FromBody] MoveCandidateStageRequest body, CancellationToken ct)
    {
        if (!Enum.TryParse<CandidateStage>(body.Stage, true, out var stage))
        {
            return BadRequest(new { detail = "Invalid candidate pipeline stage." });
        }
        await sender.SendAsync(new MoveCandidateStageCommand(id, stage, body.Rating, body.Notes), ct);
        await this.RecordAuditAsync(
            sender,
            "Workforce",
            "CandidateStageMoved",
            "CandidateApplication",
            id.ToString(),
            null,
            $"Moved candidate '{id}' to stage '{stage}'.",
            ct: ct);
        return NoContent();
    }

    [HttpPost("candidates/{id:guid}/convert")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> ConvertToEmployee(
        Guid id,
        [FromBody] ConvertCandidateRequest body,
        CancellationToken ct)
    {
        var employeeId = await sender.SendAsync(
            new ConvertCandidateToEmployeeCommand(id, body.BaseSalary, body.HireDate, body.ManagerId, body.EmployeeCode),
            ct);

        await this.RecordAuditAsync(
            sender,
            "Workforce",
            "CandidateConvertedToEmployee",
            "Employee",
            employeeId.ToString(),
            null,
            $"Converted hired candidate '{id}' into employee '{employeeId}' (salary ${body.BaseSalary:N0}).",
            "Warning",
            ct: ct);

        await sender.SendAsync(
            new EmitWorkflowNotificationCommand(
                "New Hire Converted from ATS",
                "A hired candidate was converted into an active onboarding employee record.",
                "Compliance",
                "Info",
                "employees",
                employeeId.ToString(),
                TargetPermissions: ["employees.manage"]),
            ct);

        return Ok(new { employeeId });
    }

    [HttpGet("candidates/{id:guid}/resume")]
    public async Task<IActionResult> DownloadResume(Guid id, [FromQuery] bool inline = false, CancellationToken ct = default)
    {
        var download = await sender.QueryAsync(new DownloadCandidateResumeQuery(id), ct);
        if (download is null) return NotFound();
        return inline
            ? File(download.Value.Content, download.Value.ContentType)
            : File(download.Value.Content, download.Value.ContentType, download.Value.FileName);
    }

    [HttpGet("scorecards")]
    [ProducesResponseType(typeof(IReadOnlyList<InterviewScorecardDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetScorecards([FromQuery] Guid? candidateId, CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetInterviewScorecardsQuery(candidateId), ct));

    [HttpPost("scorecards")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateScorecard([FromBody] CreateScorecardRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateInterviewScorecardCommand(
                body.CandidateId,
                body.RoundName,
                body.InterviewerName,
                body.TechnicalScore,
                body.CommunicationScore,
                body.ProblemSolvingScore,
                body.Recommendation,
                body.Notes),
            ct);
        return CreatedAtAction(nameof(GetScorecards), new { id }, new { id });
    }

    [HttpGet("offers")]
    [ProducesResponseType(typeof(IReadOnlyList<CandidateOfferPackageDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOffers([FromQuery] Guid? candidateId, CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetCandidateOffersQuery(candidateId), ct));

    [HttpPost("offers")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpsertOffer([FromBody] UpsertCandidateOfferRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new UpsertCandidateOfferCommand(
                body.CandidateId,
                body.BaseSalary,
                body.VariablePay,
                body.SigningBonus,
                body.ProposedJoiningDate,
                body.SendImmediately,
                body.PreBoardingProgressPercent,
                body.PreBoardingNotes),
            ct);
        return Ok(new { id });
    }

    [HttpPost("offers/{id:guid}/respond")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> RespondToOffer(Guid id, [FromBody] RespondToOfferRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(
            new RespondToCandidateOfferCommand(
                id,
                body.Accept,
                body.SignatureName,
                body.Comments,
                body.PreBoardingProgressPercent),
            ct);
        return Ok(new { id, status });
    }

    [HttpGet("bgv")]
    [ProducesResponseType(typeof(IReadOnlyList<CandidateBgvCheckDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetBgvChecks([FromQuery] Guid? candidateId, CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetCandidateBgvChecksQuery(candidateId), ct));

    [HttpPost("candidates/{id:guid}/bgv/initiate")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> InitiateBgv(Guid id, [FromBody] InitiateBgvRequest? body, CancellationToken ct)
    {
        var added = await sender.SendAsync(new InitiateBgvPackageCommand(id, body?.VendorName ?? "Checkr Enterprise"), ct);
        return Ok(new { added });
    }

    [HttpPatch("bgv/{id:guid}")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateBgv(Guid id, [FromBody] UpdateBgvRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new UpdateBgvCheckCommand(id, body.Status, body.Remarks), ct);
        return Ok(new { id, status });
    }
}

public sealed record UpdateRequisitionStatusRequest(string Status);

public sealed record MoveCandidateStageRequest(string Stage, int? Rating = null, string? Notes = null);

public sealed record ConvertCandidateRequest(decimal BaseSalary, DateOnly HireDate, Guid? ManagerId = null, string? EmployeeCode = null);

public sealed record CreateScorecardRequest(
    Guid CandidateId,
    string RoundName,
    string InterviewerName,
    int TechnicalScore,
    int CommunicationScore,
    int ProblemSolvingScore,
    string Recommendation,
    string? Notes = null);

public sealed record UpsertCandidateOfferRequest(
    Guid CandidateId,
    decimal BaseSalary,
    decimal VariablePay,
    decimal SigningBonus,
    DateOnly ProposedJoiningDate,
    bool SendImmediately = true,
    int PreBoardingProgressPercent = 25,
    string? PreBoardingNotes = null);

public sealed record RespondToOfferRequest(
    bool Accept,
    string? SignatureName = null,
    string? Comments = null,
    int? PreBoardingProgressPercent = null);

public sealed record InitiateBgvRequest(string VendorName = "Checkr Enterprise");

public sealed record UpdateBgvRequest(string Status, string? Remarks = null);
