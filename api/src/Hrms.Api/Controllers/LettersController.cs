using System.Net;
using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Letters;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class LettersController(ISender sender) : ControllerBase
{
    [HttpGet("employment-verification/{employeeId:guid}")]
    [ProducesResponseType(typeof(EmploymentVerificationLetterDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEmploymentVerification(
        Guid employeeId,
        [FromQuery] string format = "json",
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("helpdesk.manage", StringComparer.OrdinalIgnoreCase);

        if (!canManageAll && currentUser.EmployeeId != employeeId)
        {
            throw new ForbiddenException("You can only generate verification letters for your own profile.");
        }

        var dto = await sender.QueryAsync(new GetEmploymentVerificationLetterQuery(employeeId), ct);

        if (string.Equals(format, "html", StringComparison.OrdinalIgnoreCase))
        {
            var html = BuildVerificationHtml(dto);
            return Content(html, "text/html; charset=utf-8");
        }

        return Ok(dto);
    }

    [HttpGet("offer/{candidateId:guid}")]
    [RequirePermission("recruitment.manage", "employees.manage")]
    [ProducesResponseType(typeof(CandidateOfferLetterDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOfferLetter(
        Guid candidateId,
        [FromQuery] string format = "json",
        CancellationToken ct = default)
    {
        var dto = await sender.QueryAsync(new GetCandidateOfferLetterQuery(candidateId), ct);
        if (string.Equals(format, "html", StringComparison.OrdinalIgnoreCase))
        {
            var html = BuildOfferHtml(dto);
            return Content(html, "text/html; charset=utf-8");
        }
        return Ok(dto);
    }

    private static string BuildVerificationHtml(EmploymentVerificationLetterDto dto)
    {
        var org = WebUtility.HtmlEncode(dto.OrganizationName);
        var name = WebUtility.HtmlEncode(dto.EmployeeName);
        var code = WebUtility.HtmlEncode(dto.EmployeeCode);
        var role = WebUtility.HtmlEncode(dto.Role);
        var dept = WebUtility.HtmlEncode(dto.DepartmentName);
        var loc = WebUtility.HtmlEncode(dto.Location);
        var status = dto.IsActive ? "currently employed in good standing" : "previously employed";
        var issued = DateTime.UtcNow.ToString("MMMM dd, yyyy");

        return $$"""
            <!doctype html>
            <html>
            <head>
              <meta charset="utf-8" />
              <title>Employment Verification - {{name}}</title>
              <style>
                body { font-family: Inter, -apple-system, sans-serif; color: #1B262C; max-width: 720px; margin: 48px auto; line-height: 1.65; }
                .hdr { border-bottom: 2px solid #0F4C75; padding-bottom: 14px; margin-bottom: 28px; display: flex; justify-content: space-between; }
                .brand { font-size: 22px; font-weight: 700; color: #0F4C75; }
                .meta { color: #5E7583; font-size: 13px; }
                .box { background: #F4FAFE; border: 1px solid #CBE2F2; border-radius: 8px; padding: 16px 20px; margin: 24px 0; }
              </style>
            </head>
            <body>
              <div class="hdr">
                <div><div class="brand">{{org}}</div><div class="meta">People Operations &amp; Compliance</div></div>
                <div class="meta">Issued {{issued}}</div>
              </div>
              <h2>Official Employment Verification Letter</h2>
              <p>To Whom It May Concern,</p>
              <p>This letter confirms that <strong>{{name}}</strong> (Employee ID: <strong>{{code}}</strong>) is {{status}} at <strong>{{org}}</strong>.</p>
              <div class="box">
                <div><strong>Title:</strong> {{role}}</div>
                <div><strong>Department:</strong> {{dept}}</div>
                <div><strong>Work Location:</strong> {{loc}}</div>
                <div><strong>Start Date:</strong> {{dto.HireDate:yyyy-MM-dd}}</div>
                <div><strong>Annualized Base Compensation:</strong> ${{dto.BaseSalary:N2}} USD</div>
              </div>
              <p>This document has been issued electronically from {{org}} HR records.</p>
              <p>Sincerely,<br /><strong>People Operations</strong><br />{{org}}</p>
            </body>
            </html>
            """;
    }

    private static string BuildOfferHtml(CandidateOfferLetterDto dto)
    {
        var org = WebUtility.HtmlEncode(dto.OrganizationName);
        var name = WebUtility.HtmlEncode(dto.CandidateName);
        var title = WebUtility.HtmlEncode(dto.JobTitle);
        var dept = WebUtility.HtmlEncode(dto.DepartmentName);
        var loc = WebUtility.HtmlEncode(dto.Location);
        var empType = WebUtility.HtmlEncode(dto.EmploymentType);
        var issued = DateTime.UtcNow.ToString("MMMM dd, yyyy");
        var midComp = (dto.TargetSalaryMin + dto.TargetSalaryMax) / 2m;

        return $$"""
            <!doctype html>
            <html>
            <head>
              <meta charset="utf-8" />
              <title>Offer of Employment - {{name}}</title>
              <style>
                body { font-family: Inter, -apple-system, sans-serif; color: #1B262C; max-width: 720px; margin: 48px auto; line-height: 1.65; }
                .hdr { border-bottom: 2px solid #0F4C75; padding-bottom: 14px; margin-bottom: 28px; display: flex; justify-content: space-between; }
                .brand { font-size: 22px; font-weight: 700; color: #0F4C75; }
                .meta { color: #5E7583; font-size: 13px; }
                .box { background: #F4FAFE; border: 1px solid #CBE2F2; border-radius: 8px; padding: 16px 20px; margin: 24px 0; }
              </style>
            </head>
            <body>
              <div class="hdr">
                <div><div class="brand">{{org}}</div><div class="meta">Talent Acquisition</div></div>
                <div class="meta">{{issued}}</div>
              </div>
              <h2>Conditional Offer of Employment</h2>
              <p>Dear <strong>{{name}}</strong>,</p>
              <p>We are delighted to extend this offer to join <strong>{{org}}</strong> in our <strong>{{dept}}</strong> team as <strong>{{title}}</strong>.</p>
              <div class="box">
                <div><strong>Position:</strong> {{title}} ({{empType}})</div>
                <div><strong>Department:</strong> {{dept}}</div>
                <div><strong>Location:</strong> {{loc}}</div>
                <div><strong>Proposed Base Salary:</strong> ${{midComp:N2}} USD / year (Band ${{dto.TargetSalaryMin:N0}} – ${{dto.TargetSalaryMax:N0}})</div>
              </div>
              <p>This offer includes full eligibility for {{org}} Medical, Dental, Wellness, and 401(k) matching plans upon your start date.</p>
              <p>Warm regards,<br /><strong>Talent &amp; People Operations</strong><br />{{org}}</p>
            </body>
            </html>
            """;
    }
}
