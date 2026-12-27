using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class InterviewScorecard : TenantScopedEntity
{
    public Guid CandidateId { get; set; }
    public CandidateApplication? Candidate { get; set; }
    public string RoundName { get; set; } = string.Empty;
    public string InterviewerName { get; set; } = string.Empty;
    public int TechnicalScore { get; set; } = 4;
    public int CommunicationScore { get; set; } = 4;
    public int ProblemSolvingScore { get; set; } = 4;
    public decimal OverallRating { get; set; } = 4m;
    public string Recommendation { get; set; } = "Hire";
    public string Notes { get; set; } = string.Empty;
    public DateTime EvaluatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class CandidateOfferPackage : TenantScopedEntity
{
    public Guid CandidateId { get; set; }
    public CandidateApplication? Candidate { get; set; }
    public decimal AnnualCtc { get; set; }
    public decimal BaseSalary { get; set; }
    public decimal VariablePay { get; set; }
    public decimal SigningBonus { get; set; }
    public DateOnly ProposedJoiningDate { get; set; }
    public string Status { get; set; } = "Draft";
    public int PreBoardingProgressPercent { get; set; }
    public string PreBoardingNotes { get; set; } = string.Empty;
    public string? CandidateSignatureName { get; set; }
    public string? CandidateComments { get; set; }
    public DateTime? SentAtUtc { get; set; }
    public DateTime? RespondedAtUtc { get; set; }
}

public class CandidateBgvCheck : TenantScopedEntity
{
    public Guid CandidateId { get; set; }
    public CandidateApplication? Candidate { get; set; }
    public string CheckType { get; set; } = string.Empty;
    public string VendorName { get; set; } = "Checkr Enterprise";
    public string Status { get; set; } = "Pending";
    public string Remarks { get; set; } = string.Empty;
    public DateTime? VerifiedAtUtc { get; set; }
}
