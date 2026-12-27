using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class PulseSurvey : TenantScopedEntity
{
    public string Title { get; set; } = string.Empty;
    public string Question { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string CreatedByName { get; set; } = string.Empty;
}

public class PulseSurveyResponse : TenantScopedEntity
{
    public Guid SurveyId { get; set; }
    public PulseSurvey? Survey { get; set; }
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public int Score { get; set; }
    public string? Comment { get; set; }
}

public class PeerKudo : TenantScopedEntity
{
    public Guid FromEmployeeId { get; set; }
    public Employee? FromEmployee { get; set; }
    public Guid ToEmployeeId { get; set; }
    public Employee? ToEmployee { get; set; }
    public string BadgeCategory { get; set; } = "Team Player";
    public string Message { get; set; } = string.Empty;
}
