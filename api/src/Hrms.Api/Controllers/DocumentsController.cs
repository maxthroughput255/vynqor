using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Employees;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Engagement;
using Hrms.Application.Features.Notifications;
using Hrms.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/documents")]
public sealed class DocumentsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [RequirePermission]
    [ProducesResponseType(typeof(IReadOnlyList<EmployeeDocumentVaultItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetVault(
        [FromQuery] Guid? employeeId = null,
        [FromQuery] string? category = null,
        [FromQuery] string? status = null,
        [FromQuery] string? search = null,
        [FromQuery] string? expiry = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        Guid? scopedEmployeeId = employeeId;
        IReadOnlyList<Guid>? scopedIds = null;
        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                return Ok(Array.Empty<EmployeeDocumentVaultItemDto>());
            }

            if (currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase))
            {
                var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
                var allowed = new List<Guid>(teamIds.Count + 1) { currentUser.EmployeeId.Value };
                allowed.AddRange(teamIds);
                scopedIds = allowed;
            }
            else
            {
                scopedEmployeeId = currentUser.EmployeeId.Value;
            }
        }

        var items = await sender.QueryAsync(
            new GetDocumentVaultQuery(scopedEmployeeId, category, status, search, expiry, scopedIds),
            ct);
        return Ok(items);
    }

    [HttpPost]
    [RequirePermission]
    [RequestSizeLimit(10_485_760)]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Upload(
        [FromForm] Guid? employeeId,
        [FromForm] string title,
        [FromForm] string category,
        [FromForm] IFormFile file,
        [FromForm] DateOnly? expiresOn = null,
        [FromForm] string? notes = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        var targetEmployeeId = employeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile to upload this document.");

        if (!canManageAll && currentUser.EmployeeId != targetEmployeeId)
        {
            throw new ForbiddenException("You can only upload documents to your own employee vault.");
        }

        await using var stream = file.OpenReadStream();
        var docId = await sender.SendAsync(
            new UploadEmployeeDocumentCommand(
                targetEmployeeId,
                title,
                category,
                file.FileName,
                file.ContentType,
                file.Length,
                stream,
                currentUser.DisplayName,
                expiresOn,
                notes),
            ct);

        await this.RecordAuditAsync(
            sender,
            "Documents",
            "DocumentUploaded",
            "EmployeeDocument",
            docId.ToString(),
            string.IsNullOrWhiteSpace(title) ? file.FileName : title,
            $"Uploaded '{file.FileName}' ({category}) to document vault.",
            ct: ct);
        await sender.SendAsync(
            new EmitWorkflowNotificationCommand(
                "Document Pending Review",
                $"'{(string.IsNullOrWhiteSpace(title) ? file.FileName : title)}' ({category}) was uploaded and requires verification.",
                "Documents",
                "Info",
                "documents",
                docId.ToString(),
                TargetEmployeeIds: null,
                TargetPermissions: ["employees.manage"],
                ManagerOfEmployeeIds: [targetEmployeeId],
                ExcludeUserId: currentUser.Id),
            ct);

        return CreatedAtAction(nameof(GetContent), new { documentId = docId }, new { id = docId });
    }

    [HttpGet("{documentId:guid}/content")]
    [RequirePermission]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetContent(
        Guid documentId,
        [FromQuery] bool inline = false,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var meta = await sender.QueryAsync(new GetDocumentMetaQuery(documentId), ct);
        if (meta is null)
        {
            return NotFound();
        }

        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);
        var canAccess = canManageAll || currentUser.EmployeeId == meta.EmployeeId;
        if (!canAccess &&
            currentUser.EmployeeId.HasValue &&
            currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase))
        {
            var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
            canAccess = teamIds.Contains(meta.EmployeeId);
        }

        if (!canAccess)
        {
            throw new ForbiddenException("You can only access documents within your authorized scope.");
        }

        var download = await sender.QueryAsync(new DownloadEmployeeDocumentQuery(meta.EmployeeId, meta.Id), ct);
        if (download is null)
        {
            return NotFound();
        }

        return inline
            ? File(download.Content, download.ContentType)
            : File(download.Content, download.ContentType, download.FileName);
    }

    [HttpPut("{documentId:guid}/review")]
    [RequirePermission("employees.manage", "team.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Review(
        Guid documentId,
        [FromBody] ReviewDocumentRequest request,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        if (!Enum.TryParse<DocumentVerificationStatus>(request.Status, ignoreCase: true, out var parsedStatus))
        {
            throw new BusinessRuleException("Review status must be Verified or Rejected.");
        }

        var meta = await sender.QueryAsync(new GetDocumentMetaQuery(documentId), ct)
            ?? throw new NotFoundException($"Document '{documentId}' was not found.");

        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);
        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                throw new ForbiddenException("Your manager account is not linked to an employee profile.");
            }
            var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
            if (!teamIds.Contains(meta.EmployeeId))
            {
                throw new ForbiddenException("Managers can only verify documents for employees in their reporting chain.");
            }
        }

        await sender.SendAsync(
            new ReviewEmployeeDocumentCommand(
                documentId,
                parsedStatus,
                currentUser.DisplayName,
                request.Notes,
                request.RejectionReason),
            ct);

        await this.RecordAuditAsync(
            sender,
            "Documents",
            parsedStatus == DocumentVerificationStatus.Verified ? "DocumentVerified" : "DocumentRejected",
            "EmployeeDocument",
            documentId.ToString(),
            meta.FileName,
            parsedStatus == DocumentVerificationStatus.Verified
                ? $"Verified document '{meta.FileName}'."
                : $"Rejected document '{meta.FileName}': {request.RejectionReason}",
            parsedStatus == DocumentVerificationStatus.Rejected ? "Warning" : "Info",
            ct: ct);
        await sender.SendAsync(
            new EmitWorkflowNotificationCommand(
                parsedStatus == DocumentVerificationStatus.Verified
                    ? "Document Verified"
                    : "Document Revision Requested",
                parsedStatus == DocumentVerificationStatus.Verified
                    ? $"'{meta.FileName}' has been verified by {currentUser.DisplayName}."
                    : $"'{meta.FileName}' needs re-upload: {request.RejectionReason}",
                "Documents",
                parsedStatus == DocumentVerificationStatus.Rejected ? "Critical" : "Info",
                "documents",
                documentId.ToString(),
                TargetEmployeeIds: [meta.EmployeeId],
                ExcludeUserId: currentUser.Id),
            ct);

        return NoContent();
    }

    [HttpDelete("{documentId:guid}")]
    [RequirePermission]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid documentId, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var meta = await sender.QueryAsync(new GetDocumentMetaQuery(documentId), ct)
            ?? throw new NotFoundException($"Document '{documentId}' was not found.");

        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);
        if (!canManageAll && currentUser.EmployeeId != meta.EmployeeId)
        {
            throw new ForbiddenException("You can only delete documents from your own vault.");
        }

        await sender.SendAsync(new DeleteEmployeeDocumentCommand(meta.EmployeeId, meta.Id), ct);
        await this.RecordAuditAsync(
            sender,
            "Documents",
            "DocumentDeleted",
            "EmployeeDocument",
            documentId.ToString(),
            meta.FileName,
            $"Removed document '{meta.FileName}' from vault.",
            "Warning",
            ct: ct);
        return NoContent();
    }

    [HttpGet("esign")]
    [RequirePermission]
    [ProducesResponseType(typeof(IReadOnlyList<DocumentESignPacketDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetESignPackets([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);
        if (!canManageAll)
        {
            employeeId = currentUser.EmployeeId;
        }
        return Ok(await sender.QueryAsync(new GetDocumentESignPacketsQuery(employeeId), ct));
    }

    [HttpPost("esign")]
    [RequirePermission("employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateESignPacket([FromBody] CreateESignPacketRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateDocumentESignPacketCommand(body.EmployeeId, body.Title, body.DocumentCategory, body.Notes),
            ct);
        return CreatedAtAction(nameof(GetESignPackets), new { id }, new { id });
    }

    [HttpPost("esign/{id:guid}/sign")]
    [RequirePermission]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> SignPacket(Guid id, [FromBody] SignPacketRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var status = await sender.SendAsync(
            new SignDocumentPacketCommand(id, body.Accept, string.IsNullOrWhiteSpace(body.SignatureText) ? currentUser.DisplayName : body.SignatureText),
            ct);
        return Ok(new { id, status });
    }
}

public sealed record ReviewDocumentRequest(
    string Status,
    string? Notes,
    string? RejectionReason);

public sealed record CreateESignPacketRequest(
    Guid EmployeeId,
    string Title,
    string DocumentCategory,
    string? Notes = null);

public sealed record SignPacketRequest(bool Accept = true, string? SignatureText = null);
