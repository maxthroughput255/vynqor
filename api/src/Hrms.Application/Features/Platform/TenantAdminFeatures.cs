using System.Text.Json;
using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Common;
using Hrms.Application.Features.Security;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Platform;

public sealed class PlatformTenantDto
{
    public Guid Id { get; init; }
    public string Slug { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string? PrimaryDomain { get; init; }
    public string PlanTier { get; init; } = "Growth";
    public int MaxEmployees { get; init; }
    public string Status { get; init; } = "Active";
    public string EnabledModulesJson { get; init; } = "[]";
    public int ActiveEmployees { get; init; }
    public int UserCount { get; init; }
    public string? SuperAdminEmail { get; init; }
    public DateTime CreatedAtUtc { get; init; }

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
}

public sealed record GetPlatformTenantsQuery : IQuery<IReadOnlyList<PlatformTenantDto>>;

public sealed class GetPlatformTenantsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetPlatformTenantsQuery, IReadOnlyList<PlatformTenantDto>>
{
    public async Task<IReadOnlyList<PlatformTenantDto>> HandleAsync(
        GetPlatformTenantsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                t.Id,
                t.Slug,
                t.Name,
                t.PrimaryDomain,
                t.PlanTier,
                t.MaxEmployees,
                t.Status,
                t.EnabledModulesJson,
                t.CreatedAtUtc,
                (SELECT COUNT(*) FROM Employees e WHERE e.TenantId = t.Id AND e.IsActive = 1) AS ActiveEmployees,
                (SELECT COUNT(*) FROM UserAccounts u WHERE u.TenantId = t.Id AND u.IsPlatformAdmin = 0) AS UserCount,
                (SELECT TOP 1 u.Email
                 FROM UserAccounts u
                 INNER JOIN Roles r ON r.Id = u.RoleId
                 WHERE u.TenantId = t.Id AND r.Code = 'SUPER_ADMIN'
                 ORDER BY u.CreatedAtUtc ASC) AS SuperAdminEmail
            FROM Tenants t
            ORDER BY t.CreatedAtUtc ASC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<PlatformTenantDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record ProvisionTenantCommand(
    string Name,
    string Slug,
    string? PrimaryDomain,
    string PlanTier,
    int MaxEmployees,
    IReadOnlyList<string> EnabledModules,
    string AdminFullName,
    string AdminUsername,
    string AdminEmail,
    string AdminPassword) : ICommand<Guid>;

public sealed class ProvisionTenantCommandHandler(
    IHrmsWriteDbContext db,
    ITenantContext? tenantContext = null) : ICommandHandler<ProvisionTenantCommand, Guid>
{
    public async Task<Guid> HandleAsync(ProvisionTenantCommand command, CancellationToken cancellationToken = default)
    {
        tenantContext?.SetSystemBypass();

        var slug = command.Slug.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(command.Name) || string.IsNullOrWhiteSpace(slug))
        {
            throw new BusinessRuleException("Company name and workspace slug are required.");
        }
        if (slug == "platform" || slug.Any(c => !char.IsLetterOrDigit(c) && c != '-'))
        {
            throw new BusinessRuleException("Workspace slug may only contain lowercase letters, numbers, and hyphens.");
        }
        if (await db.Tenants.AnyAsync(t => t.Slug.ToLower() == slug, cancellationToken))
        {
            throw new BusinessRuleException($"Workspace slug '{slug}' is already registered.");
        }
        if (string.IsNullOrWhiteSpace(command.AdminEmail) || string.IsNullOrWhiteSpace(command.AdminPassword) || command.AdminPassword.Length < 8)
        {
            throw new BusinessRuleException("Tenant Super Admin email and password (minimum 8 characters) are required.");
        }

        var tenantId = Guid.NewGuid();
        var modules = command.EnabledModules.Count > 0
            ? command.EnabledModules
            : ["Core HR", "Payroll", "Recruitment", "Performance", "Attendance", "Leaves"];

        var tenant = new Tenant
        {
            Id = tenantId,
            Slug = slug,
            Name = command.Name.Trim(),
            PrimaryDomain = string.IsNullOrWhiteSpace(command.PrimaryDomain) ? null : command.PrimaryDomain.Trim().ToLowerInvariant(),
            PlanTier = string.IsNullOrWhiteSpace(command.PlanTier) ? "Growth" : command.PlanTier.Trim(),
            MaxEmployees = Math.Max(10, command.MaxEmployees),
            Status = "Active",
            EnabledModulesJson = JsonSerializer.Serialize(modules),
        };
        db.Tenants.Add(tenant);

        var deptEng = new Department { TenantId = tenantId, Name = "Engineering", Code = "ENG", Description = "Product & platform engineering" };
        var deptHr = new Department { TenantId = tenantId, Name = "People Operations", Code = "HR", Description = "HR & talent administration" };
        db.Departments.AddRange(deptEng, deptHr);

        var adminParts = command.AdminFullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var firstName = adminParts.FirstOrDefault() ?? "Tenant";
        var lastName = adminParts.Length > 1 ? string.Join(' ', adminParts.Skip(1)) : "Admin";
        var adminEmployee = new Employee
        {
            TenantId = tenantId,
            EmployeeCode = $"{slug[..Math.Min(3, slug.Length)].ToUpperInvariant()}-001",
            FirstName = firstName,
            LastName = lastName,
            FullName = string.IsNullOrWhiteSpace(command.AdminFullName) ? "Tenant Admin" : command.AdminFullName.Trim(),
            Email = command.AdminEmail.Trim().ToLowerInvariant(),
            Role = "Workspace Super Admin",
            Location = "HQ",
            BaseSalary = 150000m,
            HireDate = DateOnly.FromDateTime(DateTime.UtcNow),
            DepartmentId = deptHr.Id,
            AttendanceStatus = AttendanceStatus.Present,
            IsActive = true,
        };
        db.Employees.Add(adminEmployee);

        db.OrganizationPolicies.Add(new OrganizationPolicy
        {
            TenantId = tenantId,
            OrganizationName = tenant.Name,
            FiscalYearLabel = $"FY {DateTime.UtcNow.Year}",
            AnnualLeaveQuota = 20,
            SickLeaveQuota = 10,
            IncomeTaxRatePercent = 18m,
            BenefitRatePercent = 6m,
            RulesWorkflowJson = HrmsPolicyRulesService.DefaultWorkflowJson,
            PrimaryOperatorEmployeeId = adminEmployee.Id,
        });

        var superRole = new AppRole
        {
            TenantId = tenantId,
            Name = "Super Admin",
            Code = "SUPER_ADMIN",
            Description = $"Full administrative control across {tenant.Name}.",
            PermissionsJson = JsonSerializer.Serialize(PermissionCatalog.All.Select(p => p.Code)),
            IsSystem = true,
        };
        var employeeRole = new AppRole
        {
            TenantId = tenantId,
            Name = "Employee",
            Code = "EMPLOYEE",
            Description = "Self-service access for staff.",
            PermissionsJson = JsonSerializer.Serialize(new[] { "leaves.submit", "expenses.submit", "employees.view" }),
            IsSystem = true,
        };
        var hrDirectorRole = new AppRole
        {
            TenantId = tenantId,
            Name = "HR Director",
            Code = "HR_DIRECTOR",
            Description = "Full people operations, recruitment, leaves, payroll review, and policy administration.",
            PermissionsJson = JsonSerializer.Serialize(new[]
            {
                "employees.view", "employees.manage", "team.manage", "departments.manage",
                "recruitment.manage", "performance.manage", "assets.manage", "helpdesk.manage",
                "shifts.manage", "training.manage", "engagement.manage", "projects.manage",
                "leaves.submit", "leaves.approve", "payroll.view", "payroll.run", "budgets.manage",
                "benefits.manage", "expenses.submit", "expenses.approve", "policy.manage", "audit.view"
            }),
            IsSystem = true,
        };
        var managerRole = new AppRole
        {
            TenantId = tenantId,
            Name = "Department Manager",
            Code = "DEPT_MANAGER",
            Description = "Lead direct reports, approve team leaves, reviews, and timesheets.",
            PermissionsJson = JsonSerializer.Serialize(new[]
            {
                "employees.view", "team.manage", "performance.manage", "shifts.manage",
                "projects.manage", "leaves.submit", "expenses.submit"
            }),
            IsSystem = true,
        };
        db.Roles.AddRange(superRole, hrDirectorRole, managerRole, employeeRole);

        db.OfficeGeoZones.Add(new OfficeGeoZone
        {
            TenantId = tenantId,
            Name = $"{tenant.Name} HQ",
            City = "Headquarters",
            Latitude = 37.7749,
            Longitude = -122.4194,
            RadiusMeters = 350,
            IsActive = true,
        });

        db.CompanyHolidays.AddRange(
            new CompanyHoliday
            {
                TenantId = tenantId,
                Name = "New Year's Day",
                HolidayDate = new DateOnly(DateTime.UtcNow.Year, 1, 1),
                Region = "Global",
                IsOptional = false,
            },
            new CompanyHoliday
            {
                TenantId = tenantId,
                Name = "Independence Holiday",
                HolidayDate = new DateOnly(DateTime.UtcNow.Year, 7, 4),
                Region = "Global",
                IsOptional = false,
            });

        var normalizedUsername = string.IsNullOrWhiteSpace(command.AdminUsername)
            ? command.AdminEmail.Split('@')[0].Trim().ToLowerInvariant()
            : command.AdminUsername.Trim().ToLowerInvariant();

        db.UserAccounts.Add(new UserAccount
        {
            TenantId = tenantId,
            Username = normalizedUsername,
            Email = command.AdminEmail.Trim().ToLowerInvariant(),
            DisplayName = adminEmployee.FullName,
            PasswordHash = PasswordHasher.Hash(command.AdminPassword),
            IsActive = true,
            IsPlatformAdmin = false,
            RoleId = superRole.Id,
            EmployeeId = adminEmployee.Id,
        });

        await db.SaveChangesAsync(cancellationToken);
        return tenant.Id;
    }
}

public sealed record UpdateTenantCommand(
    Guid TenantId,
    string? PlanTier = null,
    int? MaxEmployees = null,
    string? Status = null,
    IReadOnlyList<string>? EnabledModules = null) : ICommand<bool>;

public sealed class UpdateTenantCommandHandler(
    IHrmsWriteDbContext db,
    ITenantContext? tenantContext = null) : ICommandHandler<UpdateTenantCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateTenantCommand command, CancellationToken cancellationToken = default)
    {
        tenantContext?.SetSystemBypass();
        var tenant = await db.Tenants.FirstOrDefaultAsync(t => t.Id == command.TenantId, cancellationToken)
            ?? throw new NotFoundException($"Tenant '{command.TenantId}' was not found.");

        if (!string.IsNullOrWhiteSpace(command.PlanTier))
        {
            tenant.PlanTier = command.PlanTier.Trim();
        }
        if (command.MaxEmployees.HasValue && command.MaxEmployees.Value >= 1)
        {
            tenant.MaxEmployees = command.MaxEmployees.Value;
        }
        if (!string.IsNullOrWhiteSpace(command.Status))
        {
            if (command.Status is not ("Active" or "Suspended"))
            {
                throw new BusinessRuleException("Tenant status must be Active or Suspended.");
            }
            tenant.Status = command.Status;
        }
        if (command.EnabledModules is not null)
        {
            tenant.EnabledModulesJson = JsonSerializer.Serialize(command.EnabledModules);
        }

        tenant.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record ImpersonateTenantCommand(Guid TenantId, string PlatformActorName) : ICommand<LoginResultDto>;

public sealed class ImpersonateTenantCommandHandler(
    IHrmsWriteDbContext db,
    IAuthTokenService tokenService,
    ITenantContext? tenantContext = null) : ICommandHandler<ImpersonateTenantCommand, LoginResultDto>
{
    public async Task<LoginResultDto> HandleAsync(ImpersonateTenantCommand command, CancellationToken cancellationToken = default)
    {
        tenantContext?.SetSystemBypass();
        var tenant = await db.Tenants.FirstOrDefaultAsync(t => t.Id == command.TenantId, cancellationToken)
            ?? throw new NotFoundException($"Tenant '{command.TenantId}' was not found.");

        if (!string.Equals(tenant.Status, "Active", StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException($"Cannot enter workspace '{tenant.Name}' because it is {tenant.Status}.");
        }

        var superUser = await db.UserAccounts
            .IgnoreQueryFilters()
            .Include(u => u.Role)
            .Include(u => u.Employee)
            .ThenInclude(e => e!.Department)
            .Where(u => u.TenantId == tenant.Id && !u.IsPlatformAdmin && u.IsActive)
            .OrderByDescending(u => u.Role != null && u.Role.Code == "SUPER_ADMIN")
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new BusinessRuleException($"No active admin user exists inside '{tenant.Name}'.");

        var now = DateTime.UtcNow;
        var expiresAtUtc = now.AddHours(2);
        var session = new UserSession
        {
            TenantId = tenant.Id,
            UserAccountId = superUser.Id,
            DeviceLabel = $"Vendor Support ({command.PlatformActorName})",
            IpAddress = "127.0.0.1",
            ExpiresAtUtc = expiresAtUtc,
            LastSeenAtUtc = now,
        };
        db.UserSessions.Add(session);
        db.AuditLogs.Add(new AuditLog
        {
            TenantId = tenant.Id,
            ActorUserId = superUser.Id,
            ActorName = command.PlatformActorName,
            ActorRole = "Platform Super Admin",
            Category = "Security",
            Action = "PlatformImpersonationStarted",
            TargetType = "Tenant",
            TargetId = tenant.Id.ToString(),
            TargetLabel = tenant.Slug,
            Summary = $"Platform Support ({command.PlatformActorName}) entered tenant '{tenant.Name}' as {superUser.DisplayName}.",
            Severity = "Warning",
        });
        await db.SaveChangesAsync(cancellationToken);

        var roleCode = superUser.Role?.Code ?? "SUPER_ADMIN";
        var token = tokenService.IssueToken(
            superUser.Id,
            superUser.Username,
            roleCode,
            expiresAtUtc,
            session.Id,
            superUser.SessionVersion,
            tenant.Id,
            tenant.Slug,
            isPlatformAdmin: false);

        var dto = new AuthUserDto
        {
            Id = superUser.Id,
            TenantId = tenant.Id,
            TenantSlug = tenant.Slug,
            TenantName = tenant.Name,
            TenantStatus = tenant.Status,
            EnabledModulesJson = tenant.EnabledModulesJson,
            IsPlatformAdmin = false,
            Username = superUser.Username,
            Email = superUser.Email,
            DisplayName = superUser.DisplayName,
            IsActive = superUser.IsActive,
            TwoFactorEnabled = superUser.TwoFactorEnabled,
            SessionVersion = superUser.SessionVersion,
            LastLoginAtUtc = superUser.LastLoginAtUtc,
            RoleId = superUser.RoleId,
            RoleName = superUser.Role?.Name ?? "Super Admin",
            RoleCode = roleCode,
            PermissionsJson = superUser.Role?.PermissionsJson ?? "[]",
            EmployeeId = superUser.EmployeeId,
            EmployeeCode = superUser.Employee?.EmployeeCode,
            EmployeeFullName = superUser.Employee?.FullName,
            JobTitle = superUser.Employee?.Role,
            DepartmentName = superUser.Employee?.Department?.Name,
            Location = superUser.Employee?.Location,
            AvatarBlobName = superUser.Employee?.AvatarBlobName,
            AvatarUpdatedAtUtc = superUser.Employee?.AvatarUpdatedAtUtc,
        };

        return new LoginResultDto(token, expiresAtUtc, dto, RequiresTwoFactor: false, SessionId: session.Id);
    }
}
