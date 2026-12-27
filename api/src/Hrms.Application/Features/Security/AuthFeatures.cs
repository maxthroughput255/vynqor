using System.Text.Json;
using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Common;
using Hrms.Domain.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Security;

public sealed class AuthUserDto
{
    public Guid Id { get; init; }
    public Guid TenantId { get; init; } = TenantConstants.DefaultTenantId;
    public string TenantSlug { get; init; } = TenantConstants.DefaultTenantSlug;
    public string TenantName { get; init; } = "OceanSlate Inc.";
    public string TenantStatus { get; init; } = "Active";
    public string EnabledModulesJson { get; init; } = "[]";
    public bool IsPlatformAdmin { get; init; }
    public string Username { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public bool TwoFactorEnabled { get; init; }
    public int SessionVersion { get; init; } = 1;
    public DateTime? LastLoginAtUtc { get; init; }

    public Guid RoleId { get; init; }
    public string RoleName { get; init; } = string.Empty;
    public string RoleCode { get; init; } = string.Empty;
    public string PermissionsJson { get; init; } = "[]";

    public Guid? EmployeeId { get; init; }
    public string? EmployeeCode { get; init; }
    public string? EmployeeFullName { get; init; }
    public string? JobTitle { get; init; }
    public string? DepartmentName { get; init; }
    public string? Location { get; init; }
    public string? AvatarBlobName { get; init; }
    public DateTime? AvatarUpdatedAtUtc { get; init; }

    public IReadOnlyList<string> Permissions
    {
        get
        {
            try
            {
                return JsonSerializer.Deserialize<string[]>(PermissionsJson) ?? [];
            }
            catch
            {
                return [];
            }
        }
    }

    public IReadOnlyList<string> EnabledModules
    {
        get
        {
            try
            {
                return JsonSerializer.Deserialize<string[]>(EnabledModulesJson) ?? [];
            }
            catch
            {
                return [];
            }
        }
    }

    public string? AvatarUrl =>
        EmployeeId.HasValue && !string.IsNullOrWhiteSpace(AvatarBlobName)
            ? $"/api/employees/{EmployeeId.Value}/avatar?v={(AvatarUpdatedAtUtc ?? DateTime.UnixEpoch).Ticks}"
            : null;
}

public sealed record TenantDiscoveryDto(
    Guid? TenantId,
    string Slug,
    string Name,
    bool IsPlatform,
    string Status);

public sealed record DiscoverTenantQuery(string Input) : IQuery<TenantDiscoveryDto?>;

public sealed class DiscoverTenantQueryHandler(IHrmsWriteDbContext db, ITenantContext? tenantContext = null)
    : IQueryHandler<DiscoverTenantQuery, TenantDiscoveryDto?>
{
    public async Task<TenantDiscoveryDto?> HandleAsync(DiscoverTenantQuery query, CancellationToken cancellationToken = default)
    {
        tenantContext?.SetSystemBypass();
        var raw = query.Input.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(raw)) return null;

        if (raw is "platform" or "admin" or "platform@vynqor.io" or "platform@oceanhr.io" or "platform.admin")
        {
            return new TenantDiscoveryDto(null, "platform", "Vynqor Platform", true, "Active");
        }

        // Exact slug match
        var bySlug = await db.Tenants.AsNoTracking()
            .FirstOrDefaultAsync(t => t.Slug.ToLower() == raw, cancellationToken);
        if (bySlug is not null)
        {
            return new TenantDiscoveryDto(bySlug.Id, bySlug.Slug, bySlug.Name, false, bySlug.Status);
        }

        // Email domain match
        if (raw.Contains('@'))
        {
            var domain = raw.Split('@', 2)[1];
            var byDomain = await db.Tenants.AsNoTracking()
                .FirstOrDefaultAsync(t => t.PrimaryDomain != null && t.PrimaryDomain.ToLower() == domain, cancellationToken);
            if (byDomain is not null)
            {
                return new TenantDiscoveryDto(byDomain.Id, byDomain.Slug, byDomain.Name, false, byDomain.Status);
            }
        }

        // Match user email or username
        var userMatch = await db.UserAccounts.IgnoreQueryFilters().AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email.ToLower() == raw || u.Username.ToLower() == raw, cancellationToken);
        if (userMatch is not null)
        {
            if (userMatch.IsPlatformAdmin)
            {
                return new TenantDiscoveryDto(null, "platform", "Vynqor Platform", true, "Active");
            }
            var t = await db.Tenants.AsNoTracking().FirstOrDefaultAsync(x => x.Id == userMatch.TenantId, cancellationToken);
            if (t is not null)
            {
                return new TenantDiscoveryDto(t.Id, t.Slug, t.Name, false, t.Status);
            }
        }

        return null;
    }
}

public sealed record LoginResultDto(
    string AccessToken,
    DateTime? ExpiresAtUtc,
    AuthUserDto? User,
    bool RequiresTwoFactor = false,
    string? ChallengeHint = null,
    Guid? SessionId = null);

public sealed record LoginCommand(
    string Identifier,
    string Password,
    bool RememberMe = false,
    string? TwoFactorCode = null,
    string? DeviceLabel = null,
    string? IpAddress = null,
    string? WorkspaceSlug = null) : ICommand<LoginResultDto>;

public sealed class LoginCommandHandler(
    IHrmsWriteDbContext db,
    IAuthTokenService tokenService,
    ITenantContext? tenantContext = null)
    : ICommandHandler<LoginCommand, LoginResultDto>
{
    public async Task<LoginResultDto> HandleAsync(LoginCommand command, CancellationToken cancellationToken = default)
    {
        tenantContext?.SetSystemBypass();

        var identifier = command.Identifier.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrEmpty(command.Password))
        {
            throw new BusinessRuleException("Username or email and password are required.");
        }

        var slugInput = command.WorkspaceSlug?.Trim().ToLowerInvariant();
        Tenant? resolvedTenant = null;
        UserAccount? user;

        if (slugInput == "platform")
        {
            user = await db.UserAccounts
                .IgnoreQueryFilters()
                .Include(u => u.Role)
                .FirstOrDefaultAsync(
                    u => u.IsPlatformAdmin && (u.Username.ToLower() == identifier || u.Email.ToLower() == identifier),
                    cancellationToken);
        }
        else if (!string.IsNullOrWhiteSpace(slugInput))
        {
            resolvedTenant = await db.Tenants
                .FirstOrDefaultAsync(t => t.Slug.ToLower() == slugInput, cancellationToken)
                ?? throw new AuthenticationFailedException($"Workspace '{slugInput}' was not found.");

            if (!string.Equals(resolvedTenant.Status, "Active", StringComparison.OrdinalIgnoreCase))
            {
                throw new BusinessRuleException(
                    $"Workspace '{resolvedTenant.Name}' is currently {resolvedTenant.Status}. Contact Platform Support.");
            }

            user = await db.UserAccounts
                .IgnoreQueryFilters()
                .Include(u => u.Role)
                .Include(u => u.Employee)
                .ThenInclude(e => e!.Department)
                .FirstOrDefaultAsync(
                    u => u.TenantId == resolvedTenant.Id &&
                         !u.IsPlatformAdmin &&
                         (u.Username.ToLower() == identifier || u.Email.ToLower() == identifier),
                    cancellationToken);
        }
        else
        {
            // Auto-discover by email across tenants, or match username within default tenant
            var candidates = await db.UserAccounts
                .IgnoreQueryFilters()
                .Include(u => u.Role)
                .Include(u => u.Employee)
                .ThenInclude(e => e!.Department)
                .Where(u => u.Username.ToLower() == identifier || u.Email.ToLower() == identifier)
                .ToListAsync(cancellationToken);

            user = candidates.Count == 1
                ? candidates[0]
                : candidates.FirstOrDefault(u => u.IsPlatformAdmin || u.TenantId == TenantConstants.DefaultTenantId)
                  ?? candidates.FirstOrDefault();

            if (user is not null && !user.IsPlatformAdmin)
            {
                resolvedTenant = await db.Tenants.FirstOrDefaultAsync(t => t.Id == user.TenantId, cancellationToken);
                if (resolvedTenant is not null && !string.Equals(resolvedTenant.Status, "Active", StringComparison.OrdinalIgnoreCase))
                {
                    throw new BusinessRuleException(
                        $"Workspace '{resolvedTenant.Name}' is currently {resolvedTenant.Status}. Contact Platform Support.");
                }
            }
        }

        var now = DateTime.UtcNow;
        var auditTenantId = user?.TenantId ?? resolvedTenant?.Id ?? TenantConstants.DefaultTenantId;

        if (user is not null && user.LockoutUntilUtc.HasValue && user.LockoutUntilUtc.Value > now)
        {
            var remainingMinutes = Math.Max(1, (int)Math.Ceiling((user.LockoutUntilUtc.Value - now).TotalMinutes));
            db.AuditLogs.Add(new AuditLog
            {
                TenantId = auditTenantId,
                ActorUserId = user.Id,
                ActorName = user.DisplayName,
                ActorRole = user.Role?.Name ?? "User",
                Category = "Security",
                Action = "LoginBlocked",
                TargetType = "UserAccount",
                TargetId = user.Id.ToString(),
                TargetLabel = user.Username,
                Summary = $"Sign-in attempt blocked due to temporary lockout ({remainingMinutes} min remaining).",
                Severity = "Critical",
            });
            await db.SaveChangesAsync(cancellationToken);
            throw new AuthenticationFailedException(
                $"Account temporarily locked after multiple failed sign-in attempts. Try again in {remainingMinutes} minute(s).");
        }

        if (user is null || !PasswordHasher.Verify(command.Password, user.PasswordHash))
        {
            if (user is not null)
            {
                user.FailedLoginAttempts += 1;
                if (user.FailedLoginAttempts >= 5)
                {
                    user.LockoutUntilUtc = now.AddMinutes(5);
                }
                user.UpdatedAtUtc = now;

                db.AuditLogs.Add(new AuditLog
                {
                    TenantId = auditTenantId,
                    ActorUserId = user.Id,
                    ActorName = user.DisplayName,
                    ActorRole = user.Role?.Name ?? "User",
                    Category = "Security",
                    Action = user.LockoutUntilUtc.HasValue ? "AccountLocked" : "LoginFailed",
                    TargetType = "UserAccount",
                    TargetId = user.Id.ToString(),
                    TargetLabel = user.Username,
                    Summary = user.LockoutUntilUtc.HasValue
                        ? $"Account '{user.Username}' temporarily locked after {user.FailedLoginAttempts} failed sign-in attempts."
                        : $"Failed sign-in attempt ({user.FailedLoginAttempts}/5) for '{user.Username}'.",
                    Severity = user.LockoutUntilUtc.HasValue ? "Critical" : "Warning",
                });
                await db.SaveChangesAsync(cancellationToken);
            }
            else
            {
                db.AuditLogs.Add(new AuditLog
                {
                    TenantId = auditTenantId,
                    ActorUserId = null,
                    ActorName = identifier,
                    ActorRole = "Anonymous",
                    Category = "Security",
                    Action = "LoginFailed",
                    TargetType = "UserAccount",
                    TargetId = null,
                    TargetLabel = identifier,
                    Summary = $"Failed sign-in attempt for unknown account '{identifier}'.",
                    Severity = "Warning",
                });
                await db.SaveChangesAsync(cancellationToken);
            }

            throw new AuthenticationFailedException("Invalid workspace, username/email, or password.");
        }

        if (!user.IsActive)
        {
            throw new BusinessRuleException("Your user account is suspended. Contact an administrator.");
        }

        if (user.TwoFactorEnabled)
        {
            if (string.IsNullOrWhiteSpace(command.TwoFactorCode))
            {
                return new LoginResultDto(
                    AccessToken: string.Empty,
                    ExpiresAtUtc: null,
                    User: null,
                    RequiresTwoFactor: true,
                    ChallengeHint: "Enter the 6-digit code from your authenticator app or a recovery code.");
            }

            var codeInput = command.TwoFactorCode.Trim();
            var totpValid = TotpHelper.VerifyCode(user.TwoFactorSecret, codeInput, now);
            var recoveryMatched = false;

            if (!totpValid && !string.IsNullOrWhiteSpace(user.TwoFactorRecoveryCodesJson))
            {
                var recoveryCodes = JsonSerializer.Deserialize<List<string>>(user.TwoFactorRecoveryCodesJson) ?? [];
                var match = recoveryCodes.FirstOrDefault(c => string.Equals(c, codeInput, StringComparison.OrdinalIgnoreCase));
                if (match is not null)
                {
                    recoveryCodes.Remove(match);
                    user.TwoFactorRecoveryCodesJson = JsonSerializer.Serialize(recoveryCodes);
                    recoveryMatched = true;
                }
            }

            if (!totpValid && !recoveryMatched)
            {
                db.AuditLogs.Add(new AuditLog
                {
                    TenantId = user.TenantId,
                    ActorUserId = user.Id,
                    ActorName = user.DisplayName,
                    ActorRole = user.Role?.Name ?? "User",
                    Category = "Security",
                    Action = "TwoFactorFailed",
                    TargetType = "UserAccount",
                    TargetId = user.Id.ToString(),
                    TargetLabel = user.Username,
                    Summary = $"Invalid 2FA verification code entered for '{user.Username}'.",
                    Severity = "Warning",
                });
                await db.SaveChangesAsync(cancellationToken);
                throw new AuthenticationFailedException("Invalid two-factor authentication code.");
            }
        }

        if (!user.IsPlatformAdmin && resolvedTenant is null)
        {
            resolvedTenant = await db.Tenants.FirstOrDefaultAsync(t => t.Id == user.TenantId, cancellationToken);
        }

        var resolvedSlug = user.IsPlatformAdmin ? "platform" : (resolvedTenant?.Slug ?? TenantConstants.DefaultTenantSlug);
        var resolvedName = user.IsPlatformAdmin ? "Vynqor Platform" : (resolvedTenant?.Name ?? "OceanSlate Inc.");
        var resolvedStatus = user.IsPlatformAdmin ? "Active" : (resolvedTenant?.Status ?? "Active");
        var resolvedModulesJson = user.IsPlatformAdmin
            ? "[]"
            : (resolvedTenant?.EnabledModulesJson ?? "[\"Core HR\",\"Payroll\",\"Recruitment\",\"Performance\",\"Attendance\",\"Leaves\",\"Projects\",\"Attrition Radar\"]");

        var expiresAtUtc = command.RememberMe ? now.AddDays(7) : now.AddHours(12);
        var session = new UserSession
        {
            TenantId = user.TenantId,
            UserAccountId = user.Id,
            DeviceLabel = string.IsNullOrWhiteSpace(command.DeviceLabel) ? "Web Browser" : command.DeviceLabel.Trim()[..Math.Min(160, command.DeviceLabel.Trim().Length)],
            IpAddress = string.IsNullOrWhiteSpace(command.IpAddress) ? "127.0.0.1" : command.IpAddress.Trim(),
            ExpiresAtUtc = expiresAtUtc,
            LastSeenAtUtc = now,
        };
        db.UserSessions.Add(session);

        user.FailedLoginAttempts = 0;
        user.LockoutUntilUtc = null;
        user.LastLoginAtUtc = now;
        user.UpdatedAtUtc = now;
        db.AuditLogs.Add(new AuditLog
        {
            TenantId = user.TenantId,
            ActorUserId = user.Id,
            ActorName = user.DisplayName,
            ActorRole = user.Role?.Name ?? "Employee",
            Category = "Security",
            Action = "LoginSucceeded",
            TargetType = "UserAccount",
            TargetId = user.Id.ToString(),
            TargetLabel = user.Username,
            Summary = $"{user.DisplayName} ({user.Role?.Name ?? "User"}) signed in to '{resolvedSlug}'.",
            Severity = "Info",
        });
        await db.SaveChangesAsync(cancellationToken);

        var roleCode = user.Role?.Code ?? "EMPLOYEE";
        var token = tokenService.IssueToken(
            user.Id,
            user.Username,
            roleCode,
            expiresAtUtc,
            session.Id,
            user.SessionVersion,
            user.TenantId,
            resolvedSlug,
            user.IsPlatformAdmin);

        var dto = new AuthUserDto
        {
            Id = user.Id,
            TenantId = user.TenantId,
            TenantSlug = resolvedSlug,
            TenantName = resolvedName,
            TenantStatus = resolvedStatus,
            EnabledModulesJson = resolvedModulesJson,
            IsPlatformAdmin = user.IsPlatformAdmin,
            Username = user.Username,
            Email = user.Email,
            DisplayName = user.DisplayName,
            IsActive = user.IsActive,
            TwoFactorEnabled = user.TwoFactorEnabled,
            SessionVersion = user.SessionVersion,
            LastLoginAtUtc = user.LastLoginAtUtc,
            RoleId = user.RoleId,
            RoleName = user.Role?.Name ?? "Employee",
            RoleCode = roleCode,
            PermissionsJson = user.Role?.PermissionsJson ?? "[]",
            EmployeeId = user.EmployeeId,
            EmployeeCode = user.Employee?.EmployeeCode,
            EmployeeFullName = user.Employee?.FullName,
            JobTitle = user.Employee?.Role,
            DepartmentName = user.Employee?.Department?.Name,
            Location = user.Employee?.Location,
            AvatarBlobName = user.Employee?.AvatarBlobName,
            AvatarUpdatedAtUtc = user.Employee?.AvatarUpdatedAtUtc,
        };

        return new LoginResultDto(token, expiresAtUtc, dto, RequiresTwoFactor: false, SessionId: session.Id);
    }
}

public sealed record ChangePasswordCommand(
    Guid UserId,
    string CurrentPassword,
    string NewPassword) : ICommand<bool>;

public sealed class ChangePasswordCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ChangePasswordCommand, bool>
{
    public async Task<bool> HandleAsync(ChangePasswordCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(command.CurrentPassword) || string.IsNullOrEmpty(command.NewPassword))
        {
            throw new BusinessRuleException("Current password and new password are required.");
        }

        var user = await db.UserAccounts
            .IgnoreQueryFilters()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == command.UserId, cancellationToken)
            ?? throw new NotFoundException($"User account '{command.UserId}' was not found.");

        if (!PasswordHasher.Verify(command.CurrentPassword, user.PasswordHash))
        {
            throw new BusinessRuleException("Current password is incorrect.");
        }

        if (command.NewPassword == command.CurrentPassword)
        {
            throw new BusinessRuleException("New password must be different from your current password.");
        }

        var pwd = command.NewPassword;
        var hasUpper = pwd.Any(char.IsUpper);
        var hasLower = pwd.Any(char.IsLower);
        var hasDigitOrSymbol = pwd.Any(c => char.IsDigit(c) || !char.IsLetterOrDigit(c));
        if (pwd.Length < 8 || !hasUpper || !hasLower || !hasDigitOrSymbol)
        {
            throw new BusinessRuleException(
                "New password must be at least 8 characters and include uppercase, lowercase, and a number or symbol.");
        }

        var now = DateTime.UtcNow;
        user.PasswordHash = PasswordHasher.Hash(pwd);
        user.FailedLoginAttempts = 0;
        user.LockoutUntilUtc = null;
        user.UpdatedAtUtc = now;

        db.AuditLogs.Add(new AuditLog
        {
            TenantId = user.TenantId,
            ActorUserId = user.Id,
            ActorName = user.DisplayName,
            ActorRole = user.Role?.Name ?? "User",
            Category = "Security",
            Action = "PasswordChanged",
            TargetType = "UserAccount",
            TargetId = user.Id.ToString(),
            TargetLabel = user.Username,
            Summary = $"{user.DisplayName} updated their account password.",
            Severity = "Info",
        });

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record GetCurrentUserQuery(Guid UserId) : IQuery<AuthUserDto?>;

public sealed class GetCurrentUserQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCurrentUserQuery, AuthUserDto?>
{
    public async Task<AuthUserDto?> HandleAsync(GetCurrentUserQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                u.Id,
                u.TenantId,
                COALESCE(t.Slug, CASE WHEN u.IsPlatformAdmin = 1 THEN 'platform' ELSE 'oceanslate' END) AS TenantSlug,
                COALESCE(t.Name, CASE WHEN u.IsPlatformAdmin = 1 THEN 'Vynqor Platform' ELSE 'OceanSlate Inc.' END) AS TenantName,
                COALESCE(t.Status, 'Active') AS TenantStatus,
                COALESCE(t.EnabledModulesJson, '["Core HR","Payroll","Recruitment","Performance","Attendance","Leaves","Projects","Attrition Radar"]') AS EnabledModulesJson,
                u.IsPlatformAdmin,
                u.Username,
                u.Email,
                u.DisplayName,
                u.IsActive,
                u.TwoFactorEnabled,
                u.SessionVersion,
                u.LastLoginAtUtc,
                u.RoleId,
                r.Name AS RoleName,
                r.Code AS RoleCode,
                r.PermissionsJson,
                u.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeFullName,
                e.Role AS JobTitle,
                d.Name AS DepartmentName,
                e.Location,
                e.AvatarBlobName,
                e.AvatarUpdatedAtUtc
            FROM UserAccounts u
            INNER JOIN Roles r ON r.Id = u.RoleId
            LEFT JOIN Tenants t ON t.Id = u.TenantId
            LEFT JOIN Employees e ON e.Id = u.EmployeeId
            LEFT JOIN Departments d ON d.Id = e.DepartmentId
            WHERE u.Id = @UserId;
            """;

        using var conn = connectionFactory.CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<AuthUserDto>(
            new CommandDefinition(sql, new { query.UserId }, cancellationToken: cancellationToken));
    }
}

public sealed record ValidateSessionQuery(Guid UserId, Guid SessionId) : IQuery<bool>;

public sealed class ValidateSessionQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<ValidateSessionQuery, bool>
{
    public async Task<bool> HandleAsync(ValidateSessionQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT COUNT(*)
            FROM UserSessions
            WHERE Id = @SessionId
              AND UserAccountId = @UserId
              AND IsRevoked = 0;
            """;

        using var conn = connectionFactory.CreateConnection();
        var count = await conn.ExecuteScalarAsync<int>(
            new CommandDefinition(sql, new { query.UserId, query.SessionId }, cancellationToken: cancellationToken));
        return count > 0;
    }
}

public sealed record TwoFactorSetupDto(string Secret, string OtpAuthUri);

public sealed record BeginTwoFactorSetupCommand(Guid UserId) : ICommand<TwoFactorSetupDto>;

public sealed class BeginTwoFactorSetupCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<BeginTwoFactorSetupCommand, TwoFactorSetupDto>
{
    public async Task<TwoFactorSetupDto> HandleAsync(BeginTwoFactorSetupCommand command, CancellationToken cancellationToken = default)
    {
        var user = await db.UserAccounts.IgnoreQueryFilters().FirstOrDefaultAsync(u => u.Id == command.UserId, cancellationToken)
            ?? throw new NotFoundException($"User '{command.UserId}' was not found.");

        var secret = TotpHelper.GenerateBase32Secret();
        user.TwoFactorSecret = secret;
        user.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        return new TwoFactorSetupDto(secret, TotpHelper.BuildOtpAuthUri("Vynqor", user.Username, secret));
    }
}

public sealed record VerifyTwoFactorSetupCommand(Guid UserId, string Code) : ICommand<IReadOnlyList<string>>;

public sealed class VerifyTwoFactorSetupCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<VerifyTwoFactorSetupCommand, IReadOnlyList<string>>
{
    public async Task<IReadOnlyList<string>> HandleAsync(VerifyTwoFactorSetupCommand command, CancellationToken cancellationToken = default)
    {
        var user = await db.UserAccounts
            .IgnoreQueryFilters()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == command.UserId, cancellationToken)
            ?? throw new NotFoundException($"User '{command.UserId}' was not found.");

        if (string.IsNullOrWhiteSpace(user.TwoFactorSecret) || !TotpHelper.VerifyCode(user.TwoFactorSecret, command.Code))
        {
            throw new BusinessRuleException("The 6-digit authenticator code is invalid or expired.");
        }

        var recoveryCodes = TotpHelper.GenerateRecoveryCodes();
        user.TwoFactorEnabled = true;
        user.TwoFactorRecoveryCodesJson = JsonSerializer.Serialize(recoveryCodes);
        user.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            TenantId = user.TenantId,
            ActorUserId = user.Id,
            ActorName = user.DisplayName,
            ActorRole = user.Role?.Name ?? "User",
            Category = "Security",
            Action = "TwoFactorEnabled",
            TargetType = "UserAccount",
            TargetId = user.Id.ToString(),
            TargetLabel = user.Username,
            Summary = $"{user.DisplayName} enabled TOTP two-factor authentication.",
            Severity = "Info",
        });

        await db.SaveChangesAsync(cancellationToken);
        return recoveryCodes;
    }
}

public sealed record DisableTwoFactorCommand(Guid UserId, string Password) : ICommand<bool>;

public sealed class DisableTwoFactorCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DisableTwoFactorCommand, bool>
{
    public async Task<bool> HandleAsync(DisableTwoFactorCommand command, CancellationToken cancellationToken = default)
    {
        var user = await db.UserAccounts
            .IgnoreQueryFilters()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == command.UserId, cancellationToken)
            ?? throw new NotFoundException($"User '{command.UserId}' was not found.");

        if (!PasswordHasher.Verify(command.Password, user.PasswordHash))
        {
            throw new BusinessRuleException("Current password is incorrect.");
        }

        user.TwoFactorEnabled = false;
        user.TwoFactorSecret = null;
        user.TwoFactorRecoveryCodesJson = null;
        user.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            TenantId = user.TenantId,
            ActorUserId = user.Id,
            ActorName = user.DisplayName,
            ActorRole = user.Role?.Name ?? "User",
            Category = "Security",
            Action = "TwoFactorDisabled",
            TargetType = "UserAccount",
            TargetId = user.Id.ToString(),
            TargetLabel = user.Username,
            Summary = $"{user.DisplayName} disabled two-factor authentication.",
            Severity = "Warning",
        });

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed class UserSessionDto
{
    public Guid Id { get; init; }
    public string DeviceLabel { get; init; } = string.Empty;
    public string IpAddress { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
    public DateTime LastSeenAtUtc { get; init; }
    public DateTime ExpiresAtUtc { get; init; }
    public bool IsRevoked { get; init; }
}

public sealed record GetUserSessionsQuery(Guid UserId) : IQuery<IReadOnlyList<UserSessionDto>>;

public sealed class GetUserSessionsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetUserSessionsQuery, IReadOnlyList<UserSessionDto>>
{
    public async Task<IReadOnlyList<UserSessionDto>> HandleAsync(
        GetUserSessionsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                Id,
                DeviceLabel,
                IpAddress,
                CreatedAtUtc,
                LastSeenAtUtc,
                ExpiresAtUtc,
                IsRevoked
            FROM UserSessions
            WHERE UserAccountId = @UserId
            ORDER BY CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<UserSessionDto>(
            new CommandDefinition(sql, new { query.UserId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record RevokeSessionCommand(Guid UserId, Guid SessionId) : ICommand<bool>;

public sealed class RevokeSessionCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RevokeSessionCommand, bool>
{
    public async Task<bool> HandleAsync(RevokeSessionCommand command, CancellationToken cancellationToken = default)
    {
        var session = await db.UserSessions.IgnoreQueryFilters().FirstOrDefaultAsync(
            s => s.Id == command.SessionId && s.UserAccountId == command.UserId,
            cancellationToken)
            ?? throw new NotFoundException($"Session '{command.SessionId}' was not found.");

        session.IsRevoked = true;
        session.RevokedAtUtc = DateTime.UtcNow;
        session.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record RevokeAllSessionsCommand(Guid UserId) : ICommand<int>;

public sealed class RevokeAllSessionsCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RevokeAllSessionsCommand, int>
{
    public async Task<int> HandleAsync(RevokeAllSessionsCommand command, CancellationToken cancellationToken = default)
    {
        var user = await db.UserAccounts
            .IgnoreQueryFilters()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == command.UserId, cancellationToken)
            ?? throw new NotFoundException($"User '{command.UserId}' was not found.");

        user.SessionVersion += 1;
        user.UpdatedAtUtc = DateTime.UtcNow;

        var active = await db.UserSessions
            .IgnoreQueryFilters()
            .Where(s => s.UserAccountId == command.UserId && !s.IsRevoked)
            .ToListAsync(cancellationToken);
        foreach (var s in active)
        {
            s.IsRevoked = true;
            s.RevokedAtUtc = DateTime.UtcNow;
            s.UpdatedAtUtc = DateTime.UtcNow;
        }

        db.AuditLogs.Add(new AuditLog
        {
            TenantId = user.TenantId,
            ActorUserId = user.Id,
            ActorName = user.DisplayName,
            ActorRole = user.Role?.Name ?? "User",
            Category = "Security",
            Action = "SessionsRevokedAll",
            TargetType = "UserAccount",
            TargetId = user.Id.ToString(),
            TargetLabel = user.Username,
            Summary = $"{user.DisplayName} revoked all active sessions ({active.Count} terminated).",
            Severity = "Warning",
        });

        await db.SaveChangesAsync(cancellationToken);
        return active.Count;
    }
}
