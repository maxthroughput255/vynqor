using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Travel;

public sealed class TravelCurrencyRateDto
{
    public string Currency { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public decimal ExchangeRateToUsd { get; init; }
    public decimal StandardPerDiemLocal { get; init; }
}

public sealed class TravelRequestDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string TripTitle { get; init; } = string.Empty;
    public string Destination { get; init; } = string.Empty;
    public DateTime StartDate { get; init; }
    public DateTime EndDate { get; init; }
    public int TravelDays { get; init; }
    public string Currency { get; init; } = string.Empty;
    public decimal PerDiemDailyRate { get; init; }
    public decimal PerDiemTotalLocal { get; init; }
    public decimal AdvanceRequestedLocal { get; init; }
    public decimal ExchangeRateToUsd { get; init; }
    public decimal ApprovedAdvanceUsd { get; init; }
    public decimal EstimatedTotalUsd { get; init; }
    public string ProjectCode { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public string Notes { get; init; } = string.Empty;
    public string ReviewerNotes { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public static class CurrencyPerDiemCatalog
{
    public static readonly IReadOnlyList<TravelCurrencyRateDto> Supported =
    [
        new TravelCurrencyRateDto { Currency = "USD", Label = "US Dollar (USD)", ExchangeRateToUsd = 1.0000m, StandardPerDiemLocal = 110m },
        new TravelCurrencyRateDto { Currency = "EUR", Label = "Euro (EUR)", ExchangeRateToUsd = 1.0800m, StandardPerDiemLocal = 100m },
        new TravelCurrencyRateDto { Currency = "GBP", Label = "British Pound (GBP)", ExchangeRateToUsd = 1.2700m, StandardPerDiemLocal = 95m },
        new TravelCurrencyRateDto { Currency = "CAD", Label = "Canadian Dollar (CAD)", ExchangeRateToUsd = 0.7200m, StandardPerDiemLocal = 140m },
        new TravelCurrencyRateDto { Currency = "INR", Label = "Indian Rupee (INR)", ExchangeRateToUsd = 0.0119m, StandardPerDiemLocal = 4500m },
        new TravelCurrencyRateDto { Currency = "JPY", Label = "Japanese Yen (JPY)", ExchangeRateToUsd = 0.0067m, StandardPerDiemLocal = 14000m },
    ];

    public static TravelCurrencyRateDto ResolveOrThrow(string currency)
    {
        var code = (currency ?? string.Empty).Trim().ToUpperInvariant();
        return Supported.FirstOrDefault(c => c.Currency == code)
            ?? throw new BusinessRuleException($"Currency '{currency}' is not in the supported corporate travel policy catalog.");
    }
}

public sealed record GetTravelCurrencyRatesQuery : IQuery<IReadOnlyList<TravelCurrencyRateDto>>;

public sealed class GetTravelCurrencyRatesQueryHandler
    : IQueryHandler<GetTravelCurrencyRatesQuery, IReadOnlyList<TravelCurrencyRateDto>>
{
    public Task<IReadOnlyList<TravelCurrencyRateDto>> HandleAsync(
        GetTravelCurrencyRatesQuery query,
        CancellationToken ct = default)
        => Task.FromResult(CurrencyPerDiemCatalog.Supported);
}

public sealed record GetTravelRequestsQuery(
    Guid? EmployeeId = null,
    string? Status = null,
    string? Search = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null
) : IQuery<IReadOnlyList<TravelRequestDto>>;

public sealed class GetTravelRequestsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetTravelRequestsQuery, IReadOnlyList<TravelRequestDto>>
{
    public async Task<IReadOnlyList<TravelRequestDto>> HandleAsync(
        GetTravelRequestsQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                t.Id,
                t.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                t.TripTitle,
                t.Destination,
                t.StartDate,
                t.EndDate,
                t.TravelDays,
                t.Currency,
                t.PerDiemDailyRate,
                t.PerDiemTotalLocal,
                t.AdvanceRequestedLocal,
                t.ExchangeRateToUsd,
                t.ApprovedAdvanceUsd,
                t.EstimatedTotalUsd,
                t.ProjectCode,
                t.Status,
                t.Notes,
                t.ReviewerNotes,
                t.CreatedAtUtc
            FROM TravelRequests t
            INNER JOIN Employees e ON e.Id = t.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR t.EmployeeId = @EmployeeId)
              AND (@Status IS NULL OR @Status = '' OR t.Status = @Status)
            ORDER BY t.StartDate DESC, t.CreatedAtUtc DESC;
            """;

        var rows = (await conn.QueryAsync<TravelRequestDto>(
            new CommandDefinition(sql, new { query.EmployeeId, query.Status }, cancellationToken: ct))).ToList();

        if (query.ScopedEmployeeIds is { Count: > 0 })
        {
            var set = query.ScopedEmployeeIds.ToHashSet();
            rows = rows.Where(r => set.Contains(r.EmployeeId)).ToList();
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var q = query.Search.Trim();
            rows = rows.Where(r =>
                r.EmployeeName.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                r.TripTitle.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                r.Destination.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                r.Currency.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                r.ProjectCode.Contains(q, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        return rows;
    }
}

public sealed record SubmitTravelRequestCommand(
    Guid EmployeeId,
    string TripTitle,
    string Destination,
    DateOnly StartDate,
    DateOnly EndDate,
    string Currency,
    decimal? CustomDailyPerDiemLocal,
    decimal AdvanceRequestedLocal,
    string? ProjectCode,
    string? Notes
) : ICommand<Guid>;

public sealed class SubmitTravelRequestCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitTravelRequestCommand, Guid>
{
    public async Task<Guid> HandleAsync(SubmitTravelRequestCommand cmd, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(cmd.TripTitle) || string.IsNullOrWhiteSpace(cmd.Destination))
        {
            throw new BusinessRuleException("Trip title and destination are required.");
        }

        if (cmd.EndDate < cmd.StartDate)
        {
            throw new BusinessRuleException("Return date must be on or after the departure date.");
        }

        if (cmd.AdvanceRequestedLocal < 0m)
        {
            throw new BusinessRuleException("Cash advance cannot be negative.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");
        }

        var rateMeta = CurrencyPerDiemCatalog.ResolveOrThrow(cmd.Currency);
        var days = cmd.EndDate.DayNumber - cmd.StartDate.DayNumber + 1;
        var dailyRate = cmd.CustomDailyPerDiemLocal.HasValue && cmd.CustomDailyPerDiemLocal.Value > 0m
            ? cmd.CustomDailyPerDiemLocal.Value
            : rateMeta.StandardPerDiemLocal;

        if (dailyRate > rateMeta.StandardPerDiemLocal * 1.5m)
        {
            throw new BusinessRuleException(
                $"Requested daily per diem ({rateMeta.Currency} {dailyRate:0.##}) exceeds corporate ceiling ({rateMeta.Currency} {rateMeta.StandardPerDiemLocal * 1.5m:0.##}).");
        }

        var perDiemTotalLocal = Math.Round(dailyRate * days, 2);
        var totalLocalEstimate = perDiemTotalLocal + cmd.AdvanceRequestedLocal;
        var estimatedTotalUsd = Math.Round(totalLocalEstimate * rateMeta.ExchangeRateToUsd, 2);

        var entity = new TravelRequest
        {
            EmployeeId = cmd.EmployeeId,
            TripTitle = cmd.TripTitle.Trim(),
            Destination = cmd.Destination.Trim(),
            StartDate = cmd.StartDate,
            EndDate = cmd.EndDate,
            TravelDays = days,
            Currency = rateMeta.Currency,
            PerDiemDailyRate = dailyRate,
            PerDiemTotalLocal = perDiemTotalLocal,
            AdvanceRequestedLocal = cmd.AdvanceRequestedLocal,
            ExchangeRateToUsd = rateMeta.ExchangeRateToUsd,
            ApprovedAdvanceUsd = 0m,
            EstimatedTotalUsd = estimatedTotalUsd,
            ProjectCode = (cmd.ProjectCode ?? string.Empty).Trim().ToUpperInvariant(),
            Status = "Pending",
            Notes = (cmd.Notes ?? string.Empty).Trim(),
        };

        db.TravelRequests.Add(entity);
        await db.SaveChangesAsync(ct);
        return entity.Id;
    }
}

public sealed record DecideTravelRequestCommand(
    Guid TravelRequestId,
    string Status,
    string? ReviewerNotes
) : ICommand<string>;

public sealed class DecideTravelRequestCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideTravelRequestCommand, string>
{
    public async Task<string> HandleAsync(DecideTravelRequestCommand cmd, CancellationToken ct = default)
    {
        var req = await db.TravelRequests.FirstOrDefaultAsync(t => t.Id == cmd.TravelRequestId, ct)
            ?? throw new NotFoundException($"Travel request '{cmd.TravelRequestId}' was not found.");

        if (cmd.Status is "Approved" or "Rejected")
        {
            if (req.Status != "Pending")
            {
                throw new BusinessRuleException("Only pending travel requests can be approved or declined.");
            }
            req.Status = cmd.Status;
            req.ApprovedAdvanceUsd = cmd.Status == "Approved"
                ? Math.Round(req.AdvanceRequestedLocal * req.ExchangeRateToUsd, 2)
                : 0m;
            req.DecidedAtUtc = DateTime.UtcNow;
        }
        else if (cmd.Status == "Settled")
        {
            if (req.Status != "Approved")
            {
                throw new BusinessRuleException("Only approved travel requests can be marked settled.");
            }
            req.Status = "Settled";
        }
        else
        {
            throw new BusinessRuleException("Status must be Approved, Rejected, or Settled.");
        }

        req.ReviewerNotes = (cmd.ReviewerNotes ?? req.ReviewerNotes).Trim();
        req.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return req.Status;
    }
}
