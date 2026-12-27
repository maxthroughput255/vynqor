using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Holidays;

public sealed class CompanyHolidayDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public DateTime HolidayDate { get; init; }
    public string Region { get; init; } = string.Empty;
    public bool IsOptional { get; init; }
}

public sealed record GetCompanyHolidaysQuery : IQuery<IReadOnlyList<CompanyHolidayDto>>;

public sealed class GetCompanyHolidaysQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCompanyHolidaysQuery, IReadOnlyList<CompanyHolidayDto>>
{
    public async Task<IReadOnlyList<CompanyHolidayDto>> HandleAsync(
        GetCompanyHolidaysQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                Id,
                Name,
                HolidayDate,
                Region,
                IsOptional
            FROM CompanyHolidays
            ORDER BY HolidayDate;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<CompanyHolidayDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateCompanyHolidayCommand(
    string Name,
    DateOnly HolidayDate,
    string Region = "Global",
    bool IsOptional = false) : ICommand<Guid>;

public sealed class CreateCompanyHolidayCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateCompanyHolidayCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateCompanyHolidayCommand command, CancellationToken cancellationToken = default)
    {
        var name = command.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new BusinessRuleException("Holiday name is required.");
        }

        var region = string.IsNullOrWhiteSpace(command.Region) ? "Global" : command.Region.Trim();

        var holiday = new CompanyHoliday
        {
            Name = name,
            HolidayDate = command.HolidayDate,
            Region = region,
            IsOptional = command.IsOptional,
        };

        db.CompanyHolidays.Add(holiday);
        await db.SaveChangesAsync(cancellationToken);
        return holiday.Id;
    }
}

public sealed record DeleteCompanyHolidayCommand(Guid Id) : ICommand<bool>;

public sealed class DeleteCompanyHolidayCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DeleteCompanyHolidayCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteCompanyHolidayCommand command, CancellationToken cancellationToken = default)
    {
        var holiday = await db.CompanyHolidays.FirstOrDefaultAsync(h => h.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"Company holiday '{command.Id}' was not found.");

        db.CompanyHolidays.Remove(holiday);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
