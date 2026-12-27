using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;

namespace Hrms.Application.Features.Letters;

public sealed class EmploymentVerificationLetterDto
{
    public string OrganizationName { get; set; } = "OceanSlate";
    public string EmployeeName { get; init; } = string.Empty;
    public string EmployeeCode { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public DateTime HireDate { get; init; }
    public decimal BaseSalary { get; init; }
    public bool IsActive { get; init; }
}

public sealed record GetEmploymentVerificationLetterQuery(Guid EmployeeId)
    : IQuery<EmploymentVerificationLetterDto>;

public sealed class GetEmploymentVerificationLetterQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmploymentVerificationLetterQuery, EmploymentVerificationLetterDto>
{
    public async Task<EmploymentVerificationLetterDto> HandleAsync(
        GetEmploymentVerificationLetterQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT OrganizationName FROM OrganizationPolicies;

            SELECT
                e.FullName AS EmployeeName,
                e.EmployeeCode,
                e.Role,
                d.Name AS DepartmentName,
                e.Location,
                e.HireDate,
                e.BaseSalary,
                e.IsActive
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE e.Id = @EmployeeId;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));

        var orgName = await multi.ReadFirstOrDefaultAsync<string>() ?? "OceanSlate";
        var row = await multi.ReadFirstOrDefaultAsync<EmploymentVerificationLetterDto>()
            ?? throw new NotFoundException($"Employee '{query.EmployeeId}' was not found.");

        row.OrganizationName = orgName;
        return row;
    }
}

public sealed class CandidateOfferLetterDto
{
    public string OrganizationName { get; set; } = "OceanSlate";
    public string CandidateName { get; init; } = string.Empty;
    public string CandidateEmail { get; init; } = string.Empty;
    public string JobTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string EmploymentType { get; init; } = string.Empty;
    public decimal TargetSalaryMin { get; init; }
    public decimal TargetSalaryMax { get; init; }
}

public sealed record GetCandidateOfferLetterQuery(Guid CandidateId) : IQuery<CandidateOfferLetterDto>;

public sealed class GetCandidateOfferLetterQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCandidateOfferLetterQuery, CandidateOfferLetterDto>
{
    public async Task<CandidateOfferLetterDto> HandleAsync(
        GetCandidateOfferLetterQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT OrganizationName FROM OrganizationPolicies;

            SELECT
                c.FullName AS CandidateName,
                c.Email AS CandidateEmail,
                j.Title AS JobTitle,
                d.Name AS DepartmentName,
                j.Location,
                j.EmploymentType,
                j.TargetSalaryMin,
                j.TargetSalaryMax
            FROM CandidateApplications c
            INNER JOIN JobRequisitions j ON j.Id = c.JobRequisitionId
            INNER JOIN Departments d ON d.Id = j.DepartmentId
            WHERE c.Id = @CandidateId;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(
            new CommandDefinition(sql, new { query.CandidateId }, cancellationToken: cancellationToken));

        var orgName = await multi.ReadFirstOrDefaultAsync<string>() ?? "OceanSlate";
        var row = await multi.ReadFirstOrDefaultAsync<CandidateOfferLetterDto>()
            ?? throw new NotFoundException($"Candidate '{query.CandidateId}' was not found.");

        row.OrganizationName = orgName;
        return row;
    }
}
