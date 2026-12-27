using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Departments;

public sealed class DepartmentDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Code { get; init; } = string.Empty;
    public string? Description { get; init; }
    public int ActiveEmployees { get; init; }
}

public sealed record CreateDepartmentCommand(
    string Name,
    string Code,
    string? Description) : ICommand<Guid>;

public sealed class CreateDepartmentCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateDepartmentCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateDepartmentCommand command, CancellationToken cancellationToken = default)
    {
        var normalizedCode = command.Code.Trim().ToUpperInvariant();
        var exists = await db.Departments.AnyAsync(d => d.Code == normalizedCode, cancellationToken);
        if (exists)
        {
            throw new BusinessRuleException($"Department code '{normalizedCode}' already exists.");
        }

        var department = new Department
        {
            Name = command.Name.Trim(),
            Code = normalizedCode,
            Description = command.Description?.Trim(),
        };

        db.Departments.Add(department);
        await db.SaveChangesAsync(cancellationToken);
        return department.Id;
    }
}

public sealed record UpdateDepartmentCommand(
    Guid Id,
    string Name,
    string Code,
    string? Description) : ICommand<bool>;

public sealed class UpdateDepartmentCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateDepartmentCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateDepartmentCommand command, CancellationToken cancellationToken = default)
    {
        var department = await db.Departments.FirstOrDefaultAsync(d => d.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"Department '{command.Id}' was not found.");

        var normalizedCode = command.Code.Trim().ToUpperInvariant();
        var conflict = await db.Departments.AnyAsync(
            d => d.Id != command.Id && d.Code == normalizedCode,
            cancellationToken);
        if (conflict)
        {
            throw new BusinessRuleException($"Department code '{normalizedCode}' already exists.");
        }

        department.Name = command.Name.Trim();
        department.Code = normalizedCode;
        department.Description = command.Description?.Trim();
        department.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record GetDepartmentsQuery : IQuery<IReadOnlyList<DepartmentDto>>;

public sealed class GetDepartmentsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetDepartmentsQuery, IReadOnlyList<DepartmentDto>>
{
    public async Task<IReadOnlyList<DepartmentDto>> HandleAsync(GetDepartmentsQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                d.Id,
                d.Name,
                d.Code,
                d.Description,
                COUNT(CASE WHEN e.IsActive = 1 THEN 1 END) AS ActiveEmployees
            FROM Departments d
            LEFT JOIN Employees e ON e.DepartmentId = d.Id
            GROUP BY d.Id, d.Name, d.Code, d.Description
            ORDER BY d.Name;
            """;

        using var conn = connectionFactory.CreateConnection();
        var result = await conn.QueryAsync<DepartmentDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
        return result.AsList();
    }
}
