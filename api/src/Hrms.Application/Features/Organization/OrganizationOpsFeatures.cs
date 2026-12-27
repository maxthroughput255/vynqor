using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Organization;

public sealed class LegalEntityDto
{
    public Guid Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Country { get; init; } = string.Empty;
    public string Currency { get; init; } = string.Empty;
    public string CostCenterCode { get; init; } = string.Empty;
    public string TaxRegistrationId { get; init; } = string.Empty;
    public bool IsActive { get; init; }
}

public sealed class EmployeeJobChangeDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string ChangeType { get; init; } = string.Empty;
    public string PreviousRole { get; init; } = string.Empty;
    public string NewRole { get; init; } = string.Empty;
    public string PreviousDepartmentName { get; init; } = string.Empty;
    public string NewDepartmentName { get; init; } = string.Empty;
    public string PreviousLocation { get; init; } = string.Empty;
    public string NewLocation { get; init; } = string.Empty;
    public string CostCenterCode { get; init; } = string.Empty;
    public string EffectiveDate { get; init; } = string.Empty;
    public string Reason { get; init; } = string.Empty;
    public string ChangedBy { get; init; } = string.Empty;
}

public sealed class ContingentContractorDto
{
    public Guid Id { get; init; }
    public string ContractorCode { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string AgencyName { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string SpecialtyRole { get; init; } = string.Empty;
    public Guid? DepartmentId { get; init; }
    public string DepartmentName { get; init; } = string.Empty;
    public decimal HourlyOrDailyRate { get; init; }
    public string RateUnit { get; init; } = string.Empty;
    public string StartDate { get; init; } = string.Empty;
    public string ContractEndDate { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
}

public sealed record GetLegalEntitiesQuery : IQuery<IReadOnlyList<LegalEntityDto>>;

public sealed class GetLegalEntitiesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetLegalEntitiesQuery, IReadOnlyList<LegalEntityDto>>
{
    public async Task<IReadOnlyList<LegalEntityDto>> HandleAsync(
        GetLegalEntitiesQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, Code, Name, Country, Currency, CostCenterCode, TaxRegistrationId, IsActive
            FROM LegalEntityUnits
            ORDER BY Code;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<LegalEntityDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateLegalEntityCommand(
    string Code,
    string Name,
    string Country,
    string Currency,
    string CostCenterCode,
    string TaxRegistrationId) : ICommand<Guid>;

public sealed class CreateLegalEntityCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateLegalEntityCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateLegalEntityCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.Code) || string.IsNullOrWhiteSpace(command.Name))
        {
            throw new BusinessRuleException("Legal entity code and name are required.");
        }

        var normalizedCode = command.Code.Trim().ToUpperInvariant();
        if (await db.LegalEntityUnits.AnyAsync(e => e.Code == normalizedCode, cancellationToken))
        {
            throw new BusinessRuleException($"Legal entity code '{normalizedCode}' already exists.");
        }

        var entity = new LegalEntityUnit
        {
            Code = normalizedCode,
            Name = command.Name.Trim(),
            Country = command.Country.Trim(),
            Currency = string.IsNullOrWhiteSpace(command.Currency) ? "USD" : command.Currency.Trim().ToUpperInvariant(),
            CostCenterCode = string.IsNullOrWhiteSpace(command.CostCenterCode) ? "CC-100" : command.CostCenterCode.Trim().ToUpperInvariant(),
            TaxRegistrationId = command.TaxRegistrationId?.Trim() ?? string.Empty,
            IsActive = true,
        };
        db.LegalEntityUnits.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return entity.Id;
    }
}

public sealed record GetEmployeeJobChangesQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<EmployeeJobChangeDto>>;

public sealed class GetEmployeeJobChangesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmployeeJobChangesQuery, IReadOnlyList<EmployeeJobChangeDto>>
{
    public async Task<IReadOnlyList<EmployeeJobChangeDto>> HandleAsync(
        GetEmployeeJobChangesQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                j.Id,
                j.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                j.ChangeType,
                j.PreviousRole,
                j.NewRole,
                j.PreviousDepartmentName,
                j.NewDepartmentName,
                j.PreviousLocation,
                j.NewLocation,
                j.CostCenterCode,
                CAST(j.EffectiveDate AS varchar(10)) AS EffectiveDate,
                j.Reason,
                j.ChangedBy
            FROM EmployeeJobChanges j
            INNER JOIN Employees e ON e.Id = j.EmployeeId
            WHERE (@EmployeeId IS NULL OR j.EmployeeId = @EmployeeId)
            ORDER BY j.EffectiveDate DESC, j.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<EmployeeJobChangeDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record RecordEmployeeJobChangeCommand(
    Guid EmployeeId,
    string ChangeType,
    string NewRole,
    Guid? NewDepartmentId,
    string? NewLocation,
    string CostCenterCode,
    DateOnly EffectiveDate,
    string Reason,
    string ChangedBy) : ICommand<Guid>;

public sealed class RecordEmployeeJobChangeCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RecordEmployeeJobChangeCommand, Guid>
{
    public async Task<Guid> HandleAsync(RecordEmployeeJobChangeCommand command, CancellationToken cancellationToken = default)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");

        if (string.IsNullOrWhiteSpace(command.NewRole))
        {
            throw new BusinessRuleException("New role title is required.");
        }

        var oldDept = await db.Departments.AsNoTracking().FirstOrDefaultAsync(d => d.Id == employee.DepartmentId, cancellationToken);
        var targetDeptId = command.NewDepartmentId ?? employee.DepartmentId;
        var newDept = await db.Departments.AsNoTracking().FirstOrDefaultAsync(d => d.Id == targetDeptId, cancellationToken)
            ?? throw new NotFoundException($"Department '{targetDeptId}' was not found.");

        var resolvedLocation = string.IsNullOrWhiteSpace(command.NewLocation) ? employee.Location : command.NewLocation.Trim();
        var entry = new EmployeeJobChange
        {
            EmployeeId = employee.Id,
            ChangeType = string.IsNullOrWhiteSpace(command.ChangeType) ? "Promotion" : command.ChangeType.Trim(),
            PreviousRole = employee.Role,
            NewRole = command.NewRole.Trim(),
            PreviousDepartmentName = oldDept?.Name ?? "General",
            NewDepartmentName = newDept.Name,
            PreviousLocation = employee.Location,
            NewLocation = resolvedLocation,
            CostCenterCode = string.IsNullOrWhiteSpace(command.CostCenterCode) ? "CC-100" : command.CostCenterCode.Trim().ToUpperInvariant(),
            EffectiveDate = command.EffectiveDate,
            Reason = command.Reason?.Trim() ?? string.Empty,
            ChangedBy = command.ChangedBy,
        };
        db.EmployeeJobChanges.Add(entry);

        // Reflect active role/department/location on employee record
        employee.Role = entry.NewRole;
        employee.DepartmentId = targetDeptId;
        employee.Location = resolvedLocation;
        employee.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return entry.Id;
    }
}

public sealed record GetContingentContractorsQuery : IQuery<IReadOnlyList<ContingentContractorDto>>;

public sealed class GetContingentContractorsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetContingentContractorsQuery, IReadOnlyList<ContingentContractorDto>>
{
    public async Task<IReadOnlyList<ContingentContractorDto>> HandleAsync(
        GetContingentContractorsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                c.Id,
                c.ContractorCode,
                c.FullName,
                c.AgencyName,
                c.Email,
                c.SpecialtyRole,
                c.DepartmentId,
                COALESCE(d.Name, 'Unassigned') AS DepartmentName,
                c.HourlyOrDailyRate,
                c.RateUnit,
                CAST(c.StartDate AS varchar(10)) AS StartDate,
                CAST(c.ContractEndDate AS varchar(10)) AS ContractEndDate,
                c.Status
            FROM ContingentContractors c
            LEFT JOIN Departments d ON d.Id = c.DepartmentId
            ORDER BY c.ContractEndDate ASC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<ContingentContractorDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateContingentContractorCommand(
    string ContractorCode,
    string FullName,
    string AgencyName,
    string Email,
    string SpecialtyRole,
    Guid? DepartmentId,
    decimal HourlyOrDailyRate,
    string RateUnit,
    DateOnly StartDate,
    DateOnly ContractEndDate) : ICommand<Guid>;

public sealed class CreateContingentContractorCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateContingentContractorCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateContingentContractorCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.FullName) || string.IsNullOrWhiteSpace(command.ContractorCode))
        {
            throw new BusinessRuleException("Contractor code and full name are required.");
        }
        if (command.ContractEndDate < command.StartDate)
        {
            throw new BusinessRuleException("Contract end date must be on or after start date.");
        }

        var normalizedCode = command.ContractorCode.Trim().ToUpperInvariant();
        if (await db.ContingentContractors.AnyAsync(c => c.ContractorCode == normalizedCode, cancellationToken))
        {
            throw new BusinessRuleException($"Contractor code '{normalizedCode}' already exists.");
        }

        var daysRemaining = command.ContractEndDate.DayNumber - DateOnly.FromDateTime(DateTime.UtcNow).DayNumber;
        var contractor = new ContingentContractor
        {
            ContractorCode = normalizedCode,
            FullName = command.FullName.Trim(),
            AgencyName = command.AgencyName.Trim(),
            Email = command.Email.Trim(),
            SpecialtyRole = command.SpecialtyRole.Trim(),
            DepartmentId = command.DepartmentId,
            HourlyOrDailyRate = decimal.Round(command.HourlyOrDailyRate, 2),
            RateUnit = string.IsNullOrWhiteSpace(command.RateUnit) ? "Hourly" : command.RateUnit.Trim(),
            StartDate = command.StartDate,
            ContractEndDate = command.ContractEndDate,
            Status = daysRemaining <= 30 ? "ExpiringSoon" : "Active",
        };
        db.ContingentContractors.Add(contractor);
        await db.SaveChangesAsync(cancellationToken);
        return contractor.Id;
    }
}

public sealed record UpdateContractorStatusCommand(
    Guid ContractorId,
    string Status,
    int ExtendDays = 0) : ICommand<string>;

public sealed class UpdateContractorStatusCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateContractorStatusCommand, string>
{
    public async Task<string> HandleAsync(UpdateContractorStatusCommand command, CancellationToken cancellationToken = default)
    {
        var contractor = await db.ContingentContractors.FirstOrDefaultAsync(c => c.Id == command.ContractorId, cancellationToken)
            ?? throw new NotFoundException($"Contractor '{command.ContractorId}' was not found.");

        if (command.ExtendDays > 0)
        {
            contractor.ContractEndDate = contractor.ContractEndDate.AddDays(command.ExtendDays);
            contractor.Status = "Active";
        }
        else if (!string.IsNullOrWhiteSpace(command.Status))
        {
            contractor.Status = command.Status.Trim();
        }
        contractor.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return contractor.Status;
    }
}
