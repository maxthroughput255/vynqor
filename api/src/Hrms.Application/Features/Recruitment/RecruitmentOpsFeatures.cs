using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Recruitment;

public sealed class InterviewScorecardDto
{
    public Guid Id { get; init; }
    public Guid CandidateId { get; init; }
    public string CandidateName { get; init; } = string.Empty;
    public string RequisitionTitle { get; init; } = string.Empty;
    public string RoundName { get; init; } = string.Empty;
    public string InterviewerName { get; init; } = string.Empty;
    public int TechnicalScore { get; init; }
    public int CommunicationScore { get; init; }
    public int ProblemSolvingScore { get; init; }
    public decimal OverallRating { get; init; }
    public string Recommendation { get; init; } = string.Empty;
    public string Notes { get; init; } = string.Empty;
    public DateTime EvaluatedAtUtc { get; init; }
}

public sealed class CandidateOfferPackageDto
{
    public Guid Id { get; init; }
    public Guid CandidateId { get; init; }
    public string CandidateName { get; init; } = string.Empty;
    public string RequisitionTitle { get; init; } = string.Empty;
    public decimal AnnualCtc { get; init; }
    public decimal BaseSalary { get; init; }
    public decimal VariablePay { get; init; }
    public decimal SigningBonus { get; init; }
    public string ProposedJoiningDate { get; init; } = string.Empty;
    public string Status { get; init; } = "Draft";
    public int PreBoardingProgressPercent { get; init; }
    public string PreBoardingNotes { get; init; } = string.Empty;
    public string? CandidateSignatureName { get; init; }
    public string? CandidateComments { get; init; }
    public DateTime? SentAtUtc { get; init; }
    public DateTime? RespondedAtUtc { get; init; }
}

public sealed class CandidateBgvCheckDto
{
    public Guid Id { get; init; }
    public Guid CandidateId { get; init; }
    public string CandidateName { get; init; } = string.Empty;
    public string RequisitionTitle { get; init; } = string.Empty;
    public string CheckType { get; init; } = string.Empty;
    public string VendorName { get; init; } = string.Empty;
    public string Status { get; init; } = "Pending";
    public string Remarks { get; init; } = string.Empty;
    public DateTime? VerifiedAtUtc { get; init; }
}

public sealed record GetInterviewScorecardsQuery(Guid? CandidateId = null) : IQuery<IReadOnlyList<InterviewScorecardDto>>;

public sealed class GetInterviewScorecardsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetInterviewScorecardsQuery, IReadOnlyList<InterviewScorecardDto>>
{
    public async Task<IReadOnlyList<InterviewScorecardDto>> HandleAsync(
        GetInterviewScorecardsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                s.Id,
                s.CandidateId,
                c.FullName AS CandidateName,
                r.Title AS RequisitionTitle,
                s.RoundName,
                s.InterviewerName,
                s.TechnicalScore,
                s.CommunicationScore,
                s.ProblemSolvingScore,
                s.OverallRating,
                s.Recommendation,
                s.Notes,
                s.EvaluatedAtUtc
            FROM InterviewScorecards s
            INNER JOIN CandidateApplications c ON c.Id = s.CandidateId
            INNER JOIN JobRequisitions r ON r.Id = c.JobRequisitionId
            WHERE (@CandidateId IS NULL OR s.CandidateId = @CandidateId)
            ORDER BY s.EvaluatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<InterviewScorecardDto>(
            new CommandDefinition(sql, new { query.CandidateId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateInterviewScorecardCommand(
    Guid CandidateId,
    string RoundName,
    string InterviewerName,
    int TechnicalScore,
    int CommunicationScore,
    int ProblemSolvingScore,
    string Recommendation,
    string? Notes = null) : ICommand<Guid>;

public sealed class CreateInterviewScorecardCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateInterviewScorecardCommand, Guid>
{
    private static readonly HashSet<string> ValidRecs = ["Strong Hire", "Hire", "Hold", "No Hire"];

    public async Task<Guid> HandleAsync(CreateInterviewScorecardCommand command, CancellationToken cancellationToken = default)
    {
        var candidate = await db.CandidateApplications.FirstOrDefaultAsync(c => c.Id == command.CandidateId, cancellationToken)
            ?? throw new NotFoundException($"Candidate '{command.CandidateId}' was not found.");

        if (string.IsNullOrWhiteSpace(command.RoundName) || string.IsNullOrWhiteSpace(command.InterviewerName))
        {
            throw new BusinessRuleException("Round name and interviewer name are required.");
        }
        if (command.TechnicalScore is < 1 or > 5 || command.CommunicationScore is < 1 or > 5 || command.ProblemSolvingScore is < 1 or > 5)
        {
            throw new BusinessRuleException("Scorecard ratings must be between 1 and 5.");
        }
        if (!ValidRecs.Contains(command.Recommendation))
        {
            throw new BusinessRuleException("Recommendation must be Strong Hire, Hire, Hold, or No Hire.");
        }

        var overall = decimal.Round((command.TechnicalScore + command.CommunicationScore + command.ProblemSolvingScore) / 3m, 2);
        var card = new InterviewScorecard
        {
            CandidateId = candidate.Id,
            RoundName = command.RoundName.Trim(),
            InterviewerName = command.InterviewerName.Trim(),
            TechnicalScore = command.TechnicalScore,
            CommunicationScore = command.CommunicationScore,
            ProblemSolvingScore = command.ProblemSolvingScore,
            OverallRating = overall,
            Recommendation = command.Recommendation,
            Notes = command.Notes?.Trim() ?? string.Empty,
            EvaluatedAtUtc = DateTime.UtcNow,
        };
        db.InterviewScorecards.Add(card);

        // Update candidate headline rating from rounded scorecard average
        var existingAvg = await db.InterviewScorecards
            .Where(s => s.CandidateId == candidate.Id)
            .Select(s => s.OverallRating)
            .ToListAsync(cancellationToken);
        existingAvg.Add(overall);
        candidate.Rating = Math.Clamp((int)Math.Round(existingAvg.Average(), MidpointRounding.AwayFromZero), 1, 5);
        candidate.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return card.Id;
    }
}

public sealed record GetCandidateOffersQuery(Guid? CandidateId = null) : IQuery<IReadOnlyList<CandidateOfferPackageDto>>;

public sealed class GetCandidateOffersQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCandidateOffersQuery, IReadOnlyList<CandidateOfferPackageDto>>
{
    public async Task<IReadOnlyList<CandidateOfferPackageDto>> HandleAsync(
        GetCandidateOffersQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                o.Id,
                o.CandidateId,
                c.FullName AS CandidateName,
                r.Title AS RequisitionTitle,
                o.AnnualCtc,
                o.BaseSalary,
                o.VariablePay,
                o.SigningBonus,
                CAST(o.ProposedJoiningDate AS varchar(10)) AS ProposedJoiningDate,
                o.Status,
                o.PreBoardingProgressPercent,
                o.PreBoardingNotes,
                o.CandidateSignatureName,
                o.CandidateComments,
                o.SentAtUtc,
                o.RespondedAtUtc
            FROM CandidateOfferPackages o
            INNER JOIN CandidateApplications c ON c.Id = o.CandidateId
            INNER JOIN JobRequisitions r ON r.Id = c.JobRequisitionId
            WHERE (@CandidateId IS NULL OR o.CandidateId = @CandidateId)
            ORDER BY o.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<CandidateOfferPackageDto>(
            new CommandDefinition(sql, new { query.CandidateId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record UpsertCandidateOfferCommand(
    Guid CandidateId,
    decimal BaseSalary,
    decimal VariablePay,
    decimal SigningBonus,
    DateOnly ProposedJoiningDate,
    bool SendImmediately = true,
    int PreBoardingProgressPercent = 25,
    string? PreBoardingNotes = null) : ICommand<Guid>;

public sealed class UpsertCandidateOfferCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpsertCandidateOfferCommand, Guid>
{
    public async Task<Guid> HandleAsync(UpsertCandidateOfferCommand command, CancellationToken cancellationToken = default)
    {
        var candidate = await db.CandidateApplications.FirstOrDefaultAsync(c => c.Id == command.CandidateId, cancellationToken)
            ?? throw new NotFoundException($"Candidate '{command.CandidateId}' was not found.");

        if (command.BaseSalary <= 0 || command.VariablePay < 0 || command.SigningBonus < 0)
        {
            throw new BusinessRuleException("Offer compensation components must be non-negative with positive base salary.");
        }

        var annualCtc = command.BaseSalary + command.VariablePay + command.SigningBonus;
        var offer = await db.CandidateOfferPackages.FirstOrDefaultAsync(o => o.CandidateId == candidate.Id, cancellationToken);
        if (offer is null)
        {
            offer = new CandidateOfferPackage { CandidateId = candidate.Id };
            db.CandidateOfferPackages.Add(offer);
        }

        offer.BaseSalary = decimal.Round(command.BaseSalary, 2);
        offer.VariablePay = decimal.Round(command.VariablePay, 2);
        offer.SigningBonus = decimal.Round(command.SigningBonus, 2);
        offer.AnnualCtc = decimal.Round(annualCtc, 2);
        offer.ProposedJoiningDate = command.ProposedJoiningDate;
        offer.PreBoardingProgressPercent = Math.Clamp(command.PreBoardingProgressPercent, 0, 100);
        offer.PreBoardingNotes = command.PreBoardingNotes?.Trim() ?? string.Empty;
        offer.UpdatedAtUtc = DateTime.UtcNow;

        if (command.SendImmediately)
        {
            offer.Status = "Sent";
            offer.SentAtUtc ??= DateTime.UtcNow;
            if (candidate.Stage != CandidateStage.Hired && candidate.Stage != CandidateStage.Declined)
            {
                candidate.Stage = CandidateStage.Offer;
                candidate.UpdatedAtUtc = DateTime.UtcNow;
            }
        }
        else if (string.IsNullOrWhiteSpace(offer.Status))
        {
            offer.Status = "Draft";
        }

        await db.SaveChangesAsync(cancellationToken);
        return offer.Id;
    }
}

public sealed record RespondToCandidateOfferCommand(
    Guid OfferId,
    bool Accept,
    string? SignatureName,
    string? Comments = null,
    int? PreBoardingProgressPercent = null) : ICommand<string>;

public sealed class RespondToCandidateOfferCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RespondToCandidateOfferCommand, string>
{
    public async Task<string> HandleAsync(RespondToCandidateOfferCommand command, CancellationToken cancellationToken = default)
    {
        var offer = await db.CandidateOfferPackages.FirstOrDefaultAsync(o => o.Id == command.OfferId, cancellationToken)
            ?? throw new NotFoundException($"Offer package '{command.OfferId}' was not found.");

        var candidate = await db.CandidateApplications.FirstOrDefaultAsync(c => c.Id == offer.CandidateId, cancellationToken);

        offer.Status = command.Accept ? "Accepted" : "Declined";
        offer.CandidateSignatureName = command.Accept
            ? (string.IsNullOrWhiteSpace(command.SignatureName) ? candidate?.FullName ?? "Candidate E-Signed" : command.SignatureName.Trim())
            : null;
        offer.CandidateComments = command.Comments?.Trim();
        offer.RespondedAtUtc = DateTime.UtcNow;
        if (command.PreBoardingProgressPercent.HasValue)
        {
            offer.PreBoardingProgressPercent = Math.Clamp(command.PreBoardingProgressPercent.Value, 0, 100);
        }
        else if (command.Accept && offer.PreBoardingProgressPercent < 75)
        {
            offer.PreBoardingProgressPercent = 75;
        }
        offer.UpdatedAtUtc = DateTime.UtcNow;

        if (candidate is not null && candidate.ConvertedEmployeeId is null)
        {
            candidate.Stage = command.Accept ? CandidateStage.Hired : CandidateStage.Declined;
            candidate.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(cancellationToken);
        return offer.Status;
    }
}

public sealed record GetCandidateBgvChecksQuery(Guid? CandidateId = null) : IQuery<IReadOnlyList<CandidateBgvCheckDto>>;

public sealed class GetCandidateBgvChecksQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCandidateBgvChecksQuery, IReadOnlyList<CandidateBgvCheckDto>>
{
    public async Task<IReadOnlyList<CandidateBgvCheckDto>> HandleAsync(
        GetCandidateBgvChecksQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                b.Id,
                b.CandidateId,
                c.FullName AS CandidateName,
                r.Title AS RequisitionTitle,
                b.CheckType,
                b.VendorName,
                b.Status,
                b.Remarks,
                b.VerifiedAtUtc
            FROM CandidateBgvChecks b
            INNER JOIN CandidateApplications c ON c.Id = b.CandidateId
            INNER JOIN JobRequisitions r ON r.Id = c.JobRequisitionId
            WHERE (@CandidateId IS NULL OR b.CandidateId = @CandidateId)
            ORDER BY c.FullName, b.CheckType;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<CandidateBgvCheckDto>(
            new CommandDefinition(sql, new { query.CandidateId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record InitiateBgvPackageCommand(Guid CandidateId, string VendorName = "Checkr Enterprise") : ICommand<int>;

public sealed class InitiateBgvPackageCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<InitiateBgvPackageCommand, int>
{
    private static readonly string[] StandardChecks =
    [
        "Identity Verification",
        "Prior Employment",
        "Education Credentials",
        "Criminal Background",
    ];

    public async Task<int> HandleAsync(InitiateBgvPackageCommand command, CancellationToken cancellationToken = default)
    {
        if (!await db.CandidateApplications.AnyAsync(c => c.Id == command.CandidateId, cancellationToken))
        {
            throw new NotFoundException($"Candidate '{command.CandidateId}' was not found.");
        }

        var existingTypes = await db.CandidateBgvChecks
            .Where(b => b.CandidateId == command.CandidateId)
            .Select(b => b.CheckType)
            .ToListAsync(cancellationToken);

        var vendor = string.IsNullOrWhiteSpace(command.VendorName) ? "Checkr Enterprise" : command.VendorName.Trim();
        var added = 0;
        foreach (var checkType in StandardChecks)
        {
            if (existingTypes.Contains(checkType, StringComparer.OrdinalIgnoreCase)) continue;
            db.CandidateBgvChecks.Add(new CandidateBgvCheck
            {
                CandidateId = command.CandidateId,
                CheckType = checkType,
                VendorName = vendor,
                Status = "InProgress",
                Remarks = "Submitted to verification partner",
            });
            added++;
        }

        if (added > 0)
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        return added;
    }
}

public sealed record UpdateBgvCheckCommand(Guid CheckId, string Status, string? Remarks = null) : ICommand<string>;

public sealed class UpdateBgvCheckCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateBgvCheckCommand, string>
{
    private static readonly HashSet<string> AllowedStatuses = ["Pending", "InProgress", "Cleared", "Flagged"];

    public async Task<string> HandleAsync(UpdateBgvCheckCommand command, CancellationToken cancellationToken = default)
    {
        if (!AllowedStatuses.Contains(command.Status))
        {
            throw new BusinessRuleException("BGV status must be Pending, InProgress, Cleared, or Flagged.");
        }

        var check = await db.CandidateBgvChecks.FirstOrDefaultAsync(b => b.Id == command.CheckId, cancellationToken)
            ?? throw new NotFoundException($"BGV check '{command.CheckId}' was not found.");

        check.Status = command.Status;
        if (!string.IsNullOrWhiteSpace(command.Remarks))
        {
            check.Remarks = command.Remarks.Trim();
        }
        check.VerifiedAtUtc = command.Status is "Cleared" or "Flagged" ? DateTime.UtcNow : null;
        check.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return check.Status;
    }
}
