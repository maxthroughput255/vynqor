using System.Text;
using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Audit;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission("audit.view")]
public sealed class AuditController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AuditLogDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLogs(
        [FromQuery] string? category = null,
        [FromQuery] string? severity = null,
        [FromQuery] string? search = null,
        [FromQuery] int limit = 200,
        CancellationToken ct = default)
    {
        var logs = await sender.QueryAsync(new GetAuditLogsQuery(category, severity, search, limit), ct);
        return Ok(logs);
    }

    [HttpGet("export")]
    public async Task<IActionResult> ExportCsv(
        [FromQuery] string? category = null,
        [FromQuery] string? severity = null,
        [FromQuery] string? search = null,
        CancellationToken ct = default)
    {
        var logs = await sender.QueryAsync(new GetAuditLogsQuery(category, severity, search, 500), ct);
        var sb = new StringBuilder();
        sb.AppendLine("TimestampUtc,Severity,Category,Action,ActorName,ActorRole,TargetType,TargetLabel,Summary");

        static string Csv(string? val) =>
            $"\"{(val ?? string.Empty).Replace("\"", "\"\"")}\"";

        foreach (var item in logs)
        {
            sb.AppendLine(string.Join(",",
                Csv(item.CreatedAtUtc.ToString("O")),
                Csv(item.Severity),
                Csv(item.Category),
                Csv(item.Action),
                Csv(item.ActorName),
                Csv(item.ActorRole),
                Csv(item.TargetType),
                Csv(item.TargetLabel),
                Csv(item.Summary)));
        }

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        return File(bytes, "text/csv; charset=utf-8", $"audit-trail-{DateTime.UtcNow:yyyyMMdd}.csv");
    }
}
