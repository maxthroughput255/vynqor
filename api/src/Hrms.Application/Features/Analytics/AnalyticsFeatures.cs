using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;

namespace Hrms.Application.Features.Analytics;

public sealed class DepartmentHeadcountDto
{
    public string Department { get; init; } = string.Empty;
    public int Headcount { get; init; }
}

public sealed class AttendanceBreakdownDto
{
    public string Status { get; init; } = string.Empty;
    public int Count { get; init; }
}

public sealed class LocationHeadcountDto
{
    public string Location { get; init; } = string.Empty;
    public int Headcount { get; init; }
}

public sealed record HrmsDashboardSummaryDto(
    int ActiveEmployees,
    int PendingLeaveRequests,
    decimal MonthlyPayrollTotal,
    IReadOnlyList<DepartmentHeadcountDto> ByDepartment,
    IReadOnlyList<AttendanceBreakdownDto> ByAttendanceStatus,
    IReadOnlyList<LocationHeadcountDto> ByLocation);

public sealed record GetDashboardSummaryQuery : IQuery<HrmsDashboardSummaryDto>;

public sealed class GetDashboardSummaryQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetDashboardSummaryQuery, HrmsDashboardSummaryDto>
{
    public async Task<HrmsDashboardSummaryDto> HandleAsync(GetDashboardSummaryQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT COUNT(*) FROM Employees WHERE IsActive = 1;
            SELECT COUNT(*) FROM LeaveRequests WHERE Status = 'Pending';
            SELECT COALESCE(SUM(BaseSalary) / 12.0, 0) FROM Employees WHERE IsActive = 1;

            SELECT d.Name AS Department, COUNT(e.Id) AS Headcount
            FROM Departments d
            LEFT JOIN Employees e ON e.DepartmentId = d.Id AND e.IsActive = 1
            GROUP BY d.Name
            ORDER BY Headcount DESC;

            SELECT AttendanceStatus AS Status, COUNT(*) AS Count
            FROM Employees
            WHERE IsActive = 1
            GROUP BY AttendanceStatus;

            SELECT Location, COUNT(*) AS Headcount
            FROM Employees
            WHERE IsActive = 1
            GROUP BY Location
            ORDER BY Headcount DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(
            new CommandDefinition(sql, cancellationToken: cancellationToken));

        var activeEmployees = await multi.ReadSingleAsync<int>();
        var pendingLeaves = await multi.ReadSingleAsync<int>();
        var monthlyPayroll = await multi.ReadSingleAsync<decimal>();
        var byDepartment = (await multi.ReadAsync<DepartmentHeadcountDto>()).AsList();
        var byStatus = (await multi.ReadAsync<AttendanceBreakdownDto>()).AsList();
        var byLocation = (await multi.ReadAsync<LocationHeadcountDto>()).AsList();

        return new HrmsDashboardSummaryDto(
            activeEmployees,
            pendingLeaves,
            decimal.Round(monthlyPayroll, 2),
            byDepartment,
            byStatus,
            byLocation);
    }
}

public sealed class PayrollTrendPointDto
{
    public int Year { get; init; }
    public int Month { get; init; }
    public string PeriodLabel { get; init; } = string.Empty;
    public decimal GrossPay { get; init; }
    public decimal OvertimePay { get; init; }
    public decimal NetPay { get; init; }
}

public sealed class DepartmentAttendanceHeatRowDto
{
    public string Department { get; init; } = string.Empty;
    public int ActiveHeadcount { get; init; }
    public int PresentCount { get; init; }
    public int RemoteCount { get; init; }
    public int OnLeaveCount { get; init; }
    public double AvgWeeklyHours { get; init; }
}

public sealed class HiringFunnelStageDto
{
    public string Stage { get; init; } = string.Empty;
    public int Count { get; init; }
}

public sealed class ExecutiveAnalyticsDto
{
    public decimal AverageBaseSalary { get; init; }
    public double AverageTenureMonths { get; init; }
    public int InactiveEmployees { get; init; }
    public int OpenAssetsAssigned { get; init; }
    public int OpenTicketsCount { get; init; }
    public IReadOnlyList<PayrollTrendPointDto> PayrollTrend { get; init; } = [];
    public IReadOnlyList<DepartmentAttendanceHeatRowDto> DepartmentHeatmap { get; init; } = [];
    public IReadOnlyList<HiringFunnelStageDto> HiringFunnel { get; init; } = [];
    public IReadOnlyList<int> HeadcountSparkline { get; init; } = [];
}

public sealed record GetExecutiveAnalyticsQuery : IQuery<ExecutiveAnalyticsDto>;

public sealed class GetExecutiveAnalyticsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetExecutiveAnalyticsQuery, ExecutiveAnalyticsDto>
{
    private sealed class WorkforceMetricsRow
    {
        public decimal AverageBaseSalary { get; init; }
        public double AverageTenureDays { get; init; }
        public int InactiveEmployees { get; init; }
        public int ActiveEmployees { get; init; }
    }

    private sealed class RawPayrollTrendRow
    {
        public int Year { get; init; }
        public int Month { get; init; }
        public decimal GrossPay { get; init; }
        public decimal OvertimePay { get; init; }
        public decimal NetPay { get; init; }
    }

    public async Task<ExecutiveAnalyticsDto> HandleAsync(
        GetExecutiveAnalyticsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                COALESCE(AVG(CASE WHEN IsActive = 1 THEN BaseSalary END), 0) AS AverageBaseSalary,
                0.0 AS AverageTenureDays,
                SUM(CASE WHEN IsActive = 0 THEN 1 ELSE 0 END) AS InactiveEmployees,
                SUM(CASE WHEN IsActive = 1 THEN 1 ELSE 0 END) AS ActiveEmployees
            FROM Employees;

            SELECT
                Year,
                Month,
                COALESCE(SUM(GrossPay), 0) AS GrossPay,
                COALESCE(SUM(OvertimePay), 0) AS OvertimePay,
                COALESCE(SUM(NetPay), 0) AS NetPay
            FROM PayrollRecords
            GROUP BY Year, Month
            ORDER BY Year, Month;

            SELECT
                d.Name AS Department,
                COUNT(e.Id) AS ActiveHeadcount,
                SUM(CASE WHEN e.AttendanceStatus = 'Present' THEN 1 ELSE 0 END) AS PresentCount,
                SUM(CASE WHEN e.AttendanceStatus = 'Remote' THEN 1 ELSE 0 END) AS RemoteCount,
                SUM(CASE WHEN e.AttendanceStatus = 'OnLeave' THEN 1 ELSE 0 END) AS OnLeaveCount,
                COALESCE(AVG(a.TotalHours), 8.0) AS AvgWeeklyHours
            FROM Departments d
            LEFT JOIN Employees e ON e.DepartmentId = d.Id AND e.IsActive = 1
            LEFT JOIN AttendanceLogs a ON a.EmployeeId = e.Id
            GROUP BY d.Name
            ORDER BY ActiveHeadcount DESC;

            SELECT
                CASE Stage
                    WHEN 0 THEN 'Applied'
                    WHEN 1 THEN 'Screening'
                    WHEN 2 THEN 'Interview'
                    WHEN 3 THEN 'Offer'
                    WHEN 4 THEN 'Hired'
                    ELSE 'Declined'
                END AS Stage,
                COUNT(*) AS Count
            FROM CandidateApplications
            GROUP BY Stage
            ORDER BY Stage;

            SELECT COUNT(*) FROM CompanyAssets WHERE Status = 1;
            SELECT COUNT(*) FROM HrTickets WHERE Status IN (0, 1);
            SELECT HireDate FROM Employees WHERE IsActive = 1;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(new CommandDefinition(sql, cancellationToken: cancellationToken));

        var metrics = await multi.ReadFirstOrDefaultAsync<WorkforceMetricsRow>() ?? new WorkforceMetricsRow();
        var rawTrend = (await multi.ReadAsync<RawPayrollTrendRow>()).AsList();
        var heatmap = (await multi.ReadAsync<DepartmentAttendanceHeatRowDto>()).AsList();
        var funnel = (await multi.ReadAsync<HiringFunnelStageDto>()).AsList();
        var assignedAssets = await multi.ReadSingleAsync<int>();
        var openTickets = await multi.ReadSingleAsync<int>();
        var hireDates = (await multi.ReadAsync<DateTime>()).AsList();

        var trend = rawTrend
            .TakeLast(12)
            .Select(r => new PayrollTrendPointDto
            {
                Year = r.Year,
                Month = r.Month,
                PeriodLabel = $"{r.Year}-{r.Month:D2}",
                GrossPay = decimal.Round(r.GrossPay, 2),
                OvertimePay = decimal.Round(r.OvertimePay, 2),
                NetPay = decimal.Round(r.NetPay, 2),
            })
            .ToList();

        var now = DateTime.UtcNow;
        var avgTenureMonths = hireDates.Count > 0
            ? Math.Round(hireDates.Average(h => Math.Max(0, (now - h).TotalDays / 30.4375)), 1)
            : 0;

        // Cumulative 6-month headcount growth series based on real hire dates
        var sparkline = Enumerable.Range(0, 6)
            .Select(offset =>
            {
                var cutoff = now.AddMonths(-(5 - offset));
                return hireDates.Count(h => h <= cutoff);
            })
            .ToList();

        return new ExecutiveAnalyticsDto
        {
            AverageBaseSalary = decimal.Round(metrics.AverageBaseSalary, 2),
            AverageTenureMonths = avgTenureMonths,
            InactiveEmployees = metrics.InactiveEmployees,
            OpenAssetsAssigned = assignedAssets,
            OpenTicketsCount = openTickets,
            PayrollTrend = trend,
            DepartmentHeatmap = heatmap,
            HiringFunnel = funnel,
            HeadcountSparkline = sparkline,
        };
    }
}

public sealed class OffboardingImpactItemDto
{
    public Guid EmployeeId { get; init; }
    public string FullName { get; init; } = string.Empty;
    public int AssignedAssetsCount { get; init; }
    public int PendingTasksCount { get; init; }
    public int PendingLeavesCount { get; init; }
    public int PendingExpensesCount { get; init; }
}

public sealed record GetOffboardingImpactQuery(IReadOnlyList<Guid> EmployeeIds) : IQuery<IReadOnlyList<OffboardingImpactItemDto>>;

public sealed class GetOffboardingImpactQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetOffboardingImpactQuery, IReadOnlyList<OffboardingImpactItemDto>>
{
    public async Task<IReadOnlyList<OffboardingImpactItemDto>> HandleAsync(
        GetOffboardingImpactQuery query,
        CancellationToken cancellationToken = default)
    {
        if (query.EmployeeIds.Count == 0) return [];

        const string sql = """
            SELECT
                e.Id AS EmployeeId,
                e.FullName,
                (SELECT COUNT(*) FROM CompanyAssets a WHERE a.AssignedToEmployeeId = e.Id AND a.Status = 1) AS AssignedAssetsCount,
                (SELECT COUNT(*) FROM OnboardingTasks t WHERE t.EmployeeId = e.Id AND t.IsCompleted = 0) AS PendingTasksCount,
                (SELECT COUNT(*) FROM LeaveRequests l WHERE l.EmployeeId = e.Id AND l.Status = 'Pending') AS PendingLeavesCount,
                (SELECT COUNT(*) FROM ExpenseClaims c WHERE c.EmployeeId = e.Id AND c.Status = 0) AS PendingExpensesCount
            FROM Employees e;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = (await conn.QueryAsync<OffboardingImpactItemDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken))).AsList();

        var set = query.EmployeeIds.ToHashSet();
        return rows.Where(r => set.Contains(r.EmployeeId)).ToList();
    }
}
