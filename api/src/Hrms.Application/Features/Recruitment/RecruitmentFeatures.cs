using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Abstractions.Storage;
using Hrms.Application.Common;
using Hrms.Application.Features.Platform;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Recruitment;

public sealed class JobRequisitionDto
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public Guid DepartmentId { get; init; }
    public string DepartmentName { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string EmploymentType { get; init; } = string.Empty;
    public int Openings { get; init; }
    public decimal TargetSalaryMin { get; init; }
    public decimal TargetSalaryMax { get; init; }
    public string Status { get; init; } = "Open";
    public string? Description { get; init; }
    public int CandidateCount { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class CandidateDto
{
    public Guid Id { get; init; }
    public Guid JobRequisitionId { get; init; }
    public string RequisitionTitle { get; init; } = string.Empty;
    public Guid DepartmentId { get; init; }
    public string DepartmentName { get; init; } = string.Empty;
    public string FirstName { get; init; } = string.Empty;
    public string? MiddleName { get; init; }
    public string LastName { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string? Phone { get; init; }
    public string Stage { get; init; } = "Applied";
    public int Rating { get; init; }
    public string? Notes { get; init; }
    public bool HasResume { get; init; }
    public string? ResumeFileName { get; init; }
    public string? ResumeContentType { get; init; }
    public Guid? ConvertedEmployeeId { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetJobRequisitionsQuery : IQuery<IReadOnlyList<JobRequisitionDto>>;

public sealed class GetJobRequisitionsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetJobRequisitionsQuery, IReadOnlyList<JobRequisitionDto>>
{
    public async Task<IReadOnlyList<JobRequisitionDto>> HandleAsync(
        GetJobRequisitionsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                r.Id,
                r.Title,
                r.DepartmentId,
                d.Name AS DepartmentName,
                r.Location,
                r.EmploymentType,
                r.Openings,
                r.TargetSalaryMin,
                r.TargetSalaryMax,
                CASE r.Status WHEN 1 THEN 'Paused' WHEN 2 THEN 'Closed' ELSE 'Open' END AS Status,
                r.Description,
                COUNT(c.Id) AS CandidateCount,
                r.CreatedAtUtc
            FROM JobRequisitions r
            INNER JOIN Departments d ON d.Id = r.DepartmentId
            LEFT JOIN CandidateApplications c ON c.JobRequisitionId = r.Id
            GROUP BY r.Id, r.Title, r.DepartmentId, d.Name, r.Location, r.EmploymentType,
                     r.Openings, r.TargetSalaryMin, r.TargetSalaryMax, r.Status, r.Description, r.CreatedAtUtc
            ORDER BY r.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<JobRequisitionDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateJobRequisitionCommand(
    string Title,
    Guid DepartmentId,
    string Location,
    string EmploymentType,
    int Openings,
    decimal TargetSalaryMin,
    decimal TargetSalaryMax,
    string? Description) : ICommand<Guid>;

public sealed class CreateJobRequisitionCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateJobRequisitionCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateJobRequisitionCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.Title))
        {
            throw new BusinessRuleException("Job requisition title is required.");
        }
        if (!await db.Departments.AnyAsync(d => d.Id == command.DepartmentId, cancellationToken))
        {
            throw new NotFoundException($"Department '{command.DepartmentId}' was not found.");
        }
        if (command.Openings <= 0)
        {
            throw new BusinessRuleException("Openings must be at least 1.");
        }
        if (command.TargetSalaryMax < command.TargetSalaryMin)
        {
            throw new BusinessRuleException("Maximum target salary must be greater than or equal to minimum.");
        }

        var req = new JobRequisition
        {
            Title = command.Title.Trim(),
            DepartmentId = command.DepartmentId,
            Location = string.IsNullOrWhiteSpace(command.Location) ? "Remote" : command.Location.Trim(),
            EmploymentType = string.IsNullOrWhiteSpace(command.EmploymentType) ? "Full-Time" : command.EmploymentType.Trim(),
            Openings = command.Openings,
            TargetSalaryMin = command.TargetSalaryMin,
            TargetSalaryMax = command.TargetSalaryMax,
            Status = RequisitionStatus.Open,
            Description = string.IsNullOrWhiteSpace(command.Description) ? null : command.Description.Trim(),
        };

        db.JobRequisitions.Add(req);
        await db.SaveChangesAsync(cancellationToken);
        return req.Id;
    }
}

public sealed record UpdateRequisitionStatusCommand(Guid RequisitionId, RequisitionStatus Status) : ICommand<bool>;

public sealed class UpdateRequisitionStatusCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateRequisitionStatusCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateRequisitionStatusCommand command, CancellationToken cancellationToken = default)
    {
        var req = await db.JobRequisitions.FirstOrDefaultAsync(r => r.Id == command.RequisitionId, cancellationToken)
            ?? throw new NotFoundException($"Requisition '{command.RequisitionId}' was not found.");
        req.Status = command.Status;
        req.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record GetCandidatesQuery(Guid? RequisitionId = null) : IQuery<IReadOnlyList<CandidateDto>>;

public sealed class GetCandidatesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCandidatesQuery, IReadOnlyList<CandidateDto>>
{
    public async Task<IReadOnlyList<CandidateDto>> HandleAsync(
        GetCandidatesQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                c.Id,
                c.JobRequisitionId,
                r.Title AS RequisitionTitle,
                r.DepartmentId,
                d.Name AS DepartmentName,
                c.FirstName,
                c.MiddleName,
                c.LastName,
                c.FullName,
                c.Email,
                c.Phone,
                CASE c.Stage
                    WHEN 1 THEN 'Screening'
                    WHEN 2 THEN 'Interview'
                    WHEN 3 THEN 'Offer'
                    WHEN 4 THEN 'Hired'
                    WHEN 5 THEN 'Declined'
                    ELSE 'Applied'
                END AS Stage,
                c.Rating,
                c.Notes,
                CASE WHEN c.ResumeBlobName IS NOT NULL THEN 1 ELSE 0 END AS HasResume,
                c.ResumeFileName,
                c.ResumeContentType,
                c.ConvertedEmployeeId,
                c.CreatedAtUtc
            FROM CandidateApplications c
            INNER JOIN JobRequisitions r ON r.Id = c.JobRequisitionId
            INNER JOIN Departments d ON d.Id = r.DepartmentId
            WHERE (@RequisitionId IS NULL OR c.JobRequisitionId = @RequisitionId)
            ORDER BY c.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<CandidateDto>(
            new CommandDefinition(sql, new { query.RequisitionId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateCandidateCommand(
    Guid JobRequisitionId,
    string FirstName,
    string? MiddleName,
    string LastName,
    string Email,
    string? Phone,
    int Rating = 4,
    string? Notes = null,
    string? ResumeFileName = null,
    string? ResumeContentType = null,
    long ResumeSizeBytes = 0,
    Stream? ResumeContent = null) : ICommand<Guid>;

public sealed class CreateCandidateCommandHandler(
    IHrmsWriteDbContext db,
    IEmployeeDocumentStorage storage,
    ITenantContext? tenantContext = null)
    : ICommandHandler<CreateCandidateCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateCandidateCommand command, CancellationToken cancellationToken = default)
    {
        if (!await db.JobRequisitions.AnyAsync(r => r.Id == command.JobRequisitionId, cancellationToken))
        {
            throw new NotFoundException($"Job requisition '{command.JobRequisitionId}' was not found.");
        }
        if (string.IsNullOrWhiteSpace(command.FirstName) || string.IsNullOrWhiteSpace(command.LastName))
        {
            throw new BusinessRuleException("Candidate first and last names are required.");
        }
        if (string.IsNullOrWhiteSpace(command.Email))
        {
            throw new BusinessRuleException("Candidate email is required.");
        }

        string? blobName = null;
        string? safeFileName = null;
        string? contentType = null;

        if (command.ResumeContent is not null && !string.IsNullOrWhiteSpace(command.ResumeFileName))
        {
            if (command.ResumeSizeBytes <= 0 || command.ResumeSizeBytes > 10 * 1024 * 1024)
            {
                throw new BusinessRuleException("Resume must be between 1 byte and 10 MB.");
            }
            safeFileName = Path.GetFileName(command.ResumeFileName);
            var ext = Path.GetExtension(safeFileName);
            contentType = string.IsNullOrWhiteSpace(command.ResumeContentType) ? "application/pdf" : command.ResumeContentType;
            var candPrefix = TenantEntitlementHelper.BuildBlobPrefix(tenantContext, "candidates");
            blobName = $"{candPrefix}/{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
            await storage.UploadAsync(blobName, command.ResumeContent, contentType, cancellationToken);
        }

        var fullName = Employee.BuildFullName(command.FirstName, command.MiddleName, command.LastName);
        var candidate = new CandidateApplication
        {
            JobRequisitionId = command.JobRequisitionId,
            FirstName = command.FirstName.Trim(),
            MiddleName = string.IsNullOrWhiteSpace(command.MiddleName) ? null : command.MiddleName.Trim(),
            LastName = command.LastName.Trim(),
            FullName = fullName,
            Email = command.Email.Trim(),
            Phone = string.IsNullOrWhiteSpace(command.Phone) ? null : command.Phone.Trim(),
            Stage = CandidateStage.Applied,
            Rating = Math.Clamp(command.Rating, 1, 5),
            Notes = string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim(),
            ResumeBlobName = blobName,
            ResumeFileName = safeFileName,
            ResumeContentType = contentType,
        };

        db.CandidateApplications.Add(candidate);
        await db.SaveChangesAsync(cancellationToken);
        return candidate.Id;
    }
}

public sealed record MoveCandidateStageCommand(
    Guid CandidateId,
    CandidateStage Stage,
    int? Rating = null,
    string? Notes = null) : ICommand<bool>;

public sealed class MoveCandidateStageCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<MoveCandidateStageCommand, bool>
{
    public async Task<bool> HandleAsync(MoveCandidateStageCommand command, CancellationToken cancellationToken = default)
    {
        var cand = await db.CandidateApplications.FirstOrDefaultAsync(c => c.Id == command.CandidateId, cancellationToken)
            ?? throw new NotFoundException($"Candidate '{command.CandidateId}' was not found.");

        cand.Stage = command.Stage;
        if (command.Rating.HasValue) cand.Rating = Math.Clamp(command.Rating.Value, 1, 5);
        if (command.Notes is not null) cand.Notes = string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim();
        cand.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record ConvertCandidateToEmployeeCommand(
    Guid CandidateId,
    decimal BaseSalary,
    DateOnly HireDate,
    Guid? ManagerId = null,
    string? EmployeeCode = null) : ICommand<Guid>;

public sealed class ConvertCandidateToEmployeeCommandHandler(
    IHrmsWriteDbContext db,
    ITenantContext? tenantContext = null)
    : ICommandHandler<ConvertCandidateToEmployeeCommand, Guid>
{
    public async Task<Guid> HandleAsync(
        ConvertCandidateToEmployeeCommand command,
        CancellationToken cancellationToken = default)
    {
        var cand = await db.CandidateApplications
            .Include(c => c.JobRequisition)
            .ThenInclude(r => r!.Department)
            .FirstOrDefaultAsync(c => c.Id == command.CandidateId, cancellationToken)
            ?? throw new NotFoundException($"Candidate '{command.CandidateId}' was not found.");

        if (cand.ConvertedEmployeeId.HasValue)
        {
            throw new BusinessRuleException("Candidate has already been converted to an employee record.");
        }

        if (cand.JobRequisition is null)
        {
            throw new BusinessRuleException("Candidate requisition metadata was not found.");
        }

        await TenantEntitlementHelper.EnsureSeatCapacityAsync(db, tenantContext, 1, cancellationToken);

        var email = cand.Email.Trim();
        if (await db.Employees.AnyAsync(e => e.Email == email, cancellationToken))
        {
            throw new BusinessRuleException($"An employee with email '{email}' already exists.");
        }

        var code = string.IsNullOrWhiteSpace(command.EmployeeCode)
            ? $"EMP-{Random.Shared.Next(2000, 9999)}"
            : command.EmployeeCode.Trim();
        while (await db.Employees.AnyAsync(e => e.EmployeeCode == code, cancellationToken))
        {
            code = $"EMP-{Random.Shared.Next(2000, 9999)}";
        }

        var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
        var policyCheck = await HrmsPolicyRulesService.EvaluateEmployeePolicyAsync(
            policy?.RulesWorkflowJson,
            new EmployeeLifecycleInput(
                command.BaseSalary,
                cand.JobRequisition.Title,
                cand.JobRequisition.Department?.Code ?? "GEN",
                cand.JobRequisition.Location,
                0,
                "Onboarding",
                true));
        if (!policyCheck.Allowed)
        {
            throw new BusinessRuleException(policyCheck.ErrorMessage ?? "Candidate hire violates workspace policy.");
        }

        var employee = new Employee
        {
            EmployeeCode = code,
            FirstName = cand.FirstName,
            MiddleName = cand.MiddleName,
            LastName = cand.LastName,
            FullName = cand.FullName,
            Email = email,
            Role = cand.JobRequisition.Title,
            Location = cand.JobRequisition.Location,
            BaseSalary = command.BaseSalary,
            HireDate = command.HireDate,
            DepartmentId = cand.JobRequisition.DepartmentId,
            ManagerId = command.ManagerId,
            AttendanceStatus = AttendanceStatus.Onboarding,
            AnnualLeaveBalance = policy?.AnnualLeaveQuota ?? 20,
            SickLeaveBalance = policy?.SickLeaveQuota ?? 10,
            IsActive = true,
        };

        db.Employees.Add(employee);
        db.SalaryRevisions.Add(new SalaryRevision
        {
            EmployeeId = employee.Id,
            PreviousSalary = 0m,
            NewSalary = employee.BaseSalary,
            EffectiveDate = employee.HireDate,
            Reason = $"ATS Hire Conversion ({cand.JobRequisition.Title})",
            ChangedBy = "Talent Acquisition",
        });

        var milestones = new (string Title, string Category, int Order)[]
        {
            ("Offer Signed", "HR", 1),
            ("Tax & Compliance Docs", "Payroll", 2),
            ("IT Provisioning", "IT & Security", 3),
            ("Team Orientation", "People Ops", 4),
        };
        foreach (var (title, category, order) in milestones)
        {
            db.OnboardingTasks.Add(new OnboardingTask
            {
                EmployeeId = employee.Id,
                Title = title,
                Category = category,
                SortOrder = order,
                IsCompleted = order == 1,
                CompletedAtUtc = order == 1 ? DateTime.UtcNow : null,
            });
        }

        cand.Stage = CandidateStage.Hired;
        cand.ConvertedEmployeeId = employee.Id;
        cand.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return employee.Id;
    }
}

public sealed record DownloadCandidateResumeQuery(Guid CandidateId)
    : IQuery<(Stream Content, string ContentType, string FileName)?>;

public sealed class DownloadCandidateResumeQueryHandler(
    IHrmsWriteDbContext db,
    IEmployeeDocumentStorage storage)
    : IQueryHandler<DownloadCandidateResumeQuery, (Stream Content, string ContentType, string FileName)?>
{
    public async Task<(Stream Content, string ContentType, string FileName)?> HandleAsync(
        DownloadCandidateResumeQuery query,
        CancellationToken cancellationToken = default)
    {
        var cand = await db.CandidateApplications.FirstOrDefaultAsync(c => c.Id == query.CandidateId, cancellationToken);
        if (cand is null || string.IsNullOrWhiteSpace(cand.ResumeBlobName)) return null;
        var blob = await storage.OpenReadAsync(cand.ResumeBlobName, cancellationToken);
        if (blob is null) return null;
        return (blob.Content, cand.ResumeContentType ?? blob.ContentType, cand.ResumeFileName ?? "resume.pdf");
    }
}
