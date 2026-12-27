using System.Security.Cryptography;
using System.Text.Json;
using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Security;

public sealed record PermissionDefinitionDto(
    string Code,
    string Label,
    string Module,
    string Description);

public static class PermissionCatalog
{
    public static readonly IReadOnlyList<PermissionDefinitionDto> All =
    [
        new("employees.view", "View Staff Directory", "Workforce", "Browse active employee profiles and org hierarchy"),
        new("employees.manage", "Manage Employees", "Workforce", "Onboard, edit profiles, upload photos, and offboard staff"),
        new("team.manage", "Manage Direct Team", "Workforce", "Approve leave, inspect attendance, and review compliance documents for direct & indirect reports"),
        new("departments.manage", "Manage Departments", "Workforce", "Create and edit functional departments"),
        new("recruitment.manage", "Manage Recruitment & ATS", "Workforce", "Create job openings, review candidates, and convert hires to staff"),
        new("performance.manage", "Manage Performance & OKRs", "Workforce", "Create goals, conduct performance reviews, and calibrate compensation"),
        new("assets.manage", "Manage IT Assets & Equipment", "Workforce", "Track hardware inventory, assign devices to staff, and process returns"),
        new("helpdesk.manage", "Manage HR Helpdesk & Announcements", "Workforce", "Triage employee support tickets and publish company announcements"),
        new("shifts.manage", "Manage Shift Rosters & Swaps", "Time & Pay", "Schedule staff shifts and approve shift swap requests"),
        new("training.manage", "Manage Compliance Training", "Workforce", "Publish mandatory courses and track team certifications"),
        new("engagement.manage", "Manage Pulse Surveys & Engagement", "Workforce", "Publish pulse polls and view org engagement metrics"),
        new("projects.manage", "Manage Projects & Resource Pool", "Workforce", "Create project portfolios, allocate staff utilization, and manage the bench pool"),
        new("leaves.submit", "Submit Leave Requests", "Time & Pay", "Request annual, sick, or remote leave"),
        new("leaves.approve", "Approve All Leave Requests", "Time & Pay", "Approve or decline organization-wide leave requests"),
        new("payroll.view", "View Payroll Register", "Time & Pay", "Inspect payslips and period payroll totals"),
        new("payroll.run", "Run Monthly Payroll", "Time & Pay", "Generate monthly payroll batches and mark disbursed"),
        new("budgets.manage", "Manage Department Budgets", "Time & Pay", "Allocate annual headcount caps and department compensation envelopes"),
        new("benefits.manage", "Manage Benefits Plans", "Time & Pay", "Configure medical, dental, retirement, and wellness plans"),
        new("expenses.submit", "Submit Expense Claims", "Time & Pay", "Submit reimbursement claims with optional receipts"),
        new("expenses.approve", "Approve Expense Claims", "Time & Pay", "Approve or decline organization expense claims"),
        new("policy.manage", "Manage Workspace Policy", "Administration", "Edit organization policy rules and reviewer settings"),
        new("webhooks.manage", "Manage Outbound Webhooks", "Administration", "Configure signed integration endpoints and inspect delivery logs"),
        new("users.manage", "Manage User Accounts", "Administration", "Create users, assign roles, reset credentials, and toggle access"),
        new("roles.manage", "Manage Roles & Permissions", "Administration", "Configure role definitions and permission matrices"),
        new("audit.view", "View Audit Trail", "Administration", "Inspect immutable security, policy, compensation, and compliance audit logs"),
    ];

    public static readonly HashSet<string> ValidCodes = All.Select(p => p.Code).ToHashSet(StringComparer.OrdinalIgnoreCase);
}

public static class PasswordHasher
{
    public static string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return $"PBKDF2-SHA256.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }

    public static bool Verify(string password, string storedHash)
    {
        if (string.IsNullOrEmpty(password) || string.IsNullOrWhiteSpace(storedHash))
        {
            return false;
        }

        var parts = storedHash.Split('.');
        if (parts.Length != 3 || !string.Equals(parts[0], "PBKDF2-SHA256", StringComparison.Ordinal))
        {
            return false;
        }

        try
        {
            var salt = Convert.FromBase64String(parts[1]);
            var expectedHash = Convert.FromBase64String(parts[2]);
            var actualHash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, expectedHash.Length);
            return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
        }
        catch
        {
            return false;
        }
    }
}

public sealed record GetPermissionsQuery : IQuery<IReadOnlyList<PermissionDefinitionDto>>;

public sealed class GetPermissionsQueryHandler
    : IQueryHandler<GetPermissionsQuery, IReadOnlyList<PermissionDefinitionDto>>
{
    public Task<IReadOnlyList<PermissionDefinitionDto>> HandleAsync(
        GetPermissionsQuery query,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult(PermissionCatalog.All);
    }
}

public sealed class RoleDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Code { get; init; } = string.Empty;
    public string? Description { get; init; }
    public string PermissionsJson { get; init; } = "[]";
    public bool IsSystem { get; init; }
    public int AssignedUsers { get; init; }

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
}

public sealed record GetRolesQuery : IQuery<IReadOnlyList<RoleDto>>;

public sealed class GetRolesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetRolesQuery, IReadOnlyList<RoleDto>>
{
    public async Task<IReadOnlyList<RoleDto>> HandleAsync(GetRolesQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                r.Id,
                r.Name,
                r.Code,
                r.Description,
                r.PermissionsJson,
                r.IsSystem,
                COUNT(u.Id) AS AssignedUsers
            FROM Roles r
            LEFT JOIN UserAccounts u ON u.RoleId = r.Id
            GROUP BY r.Id, r.Name, r.Code, r.Description, r.PermissionsJson, r.IsSystem
            ORDER BY r.IsSystem DESC, r.Name;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<RoleDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateRoleCommand(
    string Name,
    string Code,
    string? Description,
    IReadOnlyList<string> Permissions) : ICommand<Guid>;

public sealed class CreateRoleCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateRoleCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateRoleCommand command, CancellationToken cancellationToken = default)
    {
        var name = command.Name.Trim();
        var code = command.Code.Trim().ToUpperInvariant().Replace(' ', '_');

        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(code))
        {
            throw new BusinessRuleException("Role name and code are required.");
        }

        if (await db.Roles.AnyAsync(r => r.Code == code || r.Name == name, cancellationToken))
        {
            throw new BusinessRuleException($"Role '{name}' ({code}) already exists.");
        }

        var normalizedPerms = NormalizePermissions(command.Permissions);

        var role = new AppRole
        {
            Name = name,
            Code = code,
            Description = command.Description?.Trim(),
            PermissionsJson = JsonSerializer.Serialize(normalizedPerms),
            IsSystem = false,
        };

        db.Roles.Add(role);
        await db.SaveChangesAsync(cancellationToken);
        return role.Id;
    }

    internal static IReadOnlyList<string> NormalizePermissions(IReadOnlyList<string>? permissions)
    {
        if (permissions is null) return [];
        var normalized = permissions
            .Select(p => p.Trim())
            .Where(p => !string.IsNullOrWhiteSpace(p))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var invalid = normalized.FirstOrDefault(p => !PermissionCatalog.ValidCodes.Contains(p));
        if (invalid is not null)
        {
            throw new BusinessRuleException($"Unknown permission '{invalid}'.");
        }

        return normalized;
    }
}

public sealed record UpdateRoleCommand(
    Guid Id,
    string Name,
    string? Description,
    IReadOnlyList<string> Permissions) : ICommand<bool>;

public sealed class UpdateRoleCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateRoleCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateRoleCommand command, CancellationToken cancellationToken = default)
    {
        var role = await db.Roles.FirstOrDefaultAsync(r => r.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"Role '{command.Id}' was not found.");

        var name = command.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new BusinessRuleException("Role name is required.");
        }

        if (await db.Roles.AnyAsync(r => r.Id != command.Id && r.Name == name, cancellationToken))
        {
            throw new BusinessRuleException($"Another role named '{name}' already exists.");
        }

        var normalizedPerms = CreateRoleCommandHandler.NormalizePermissions(command.Permissions);

        role.Name = name;
        role.Description = command.Description?.Trim();
        role.PermissionsJson = JsonSerializer.Serialize(normalizedPerms);
        role.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record DeleteRoleCommand(Guid Id) : ICommand<bool>;

public sealed class DeleteRoleCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DeleteRoleCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteRoleCommand command, CancellationToken cancellationToken = default)
    {
        var role = await db.Roles.FirstOrDefaultAsync(r => r.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"Role '{command.Id}' was not found.");

        if (role.IsSystem)
        {
            throw new BusinessRuleException($"System role '{role.Name}' cannot be deleted.");
        }

        if (await db.UserAccounts.AnyAsync(u => u.RoleId == command.Id, cancellationToken))
        {
            throw new BusinessRuleException($"Role '{role.Name}' is still assigned to active users. Reassign them first.");
        }

        db.Roles.Remove(role);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed class UserAccountDto
{
    public Guid Id { get; init; }
    public string Username { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public DateTime? LastLoginAtUtc { get; init; }
    public Guid RoleId { get; init; }
    public string RoleName { get; init; } = string.Empty;
    public string RoleCode { get; init; } = string.Empty;
    public Guid? EmployeeId { get; init; }
    public string? EmployeeCode { get; init; }
    public string? EmployeeFullName { get; init; }
    public string? AvatarBlobName { get; init; }
    public DateTime? AvatarUpdatedAtUtc { get; init; }

    public string? AvatarUrl =>
        EmployeeId.HasValue && !string.IsNullOrWhiteSpace(AvatarBlobName)
            ? $"/api/employees/{EmployeeId.Value}/avatar?v={(AvatarUpdatedAtUtc ?? DateTime.UnixEpoch).Ticks}"
            : null;
}

public sealed record GetUsersQuery : IQuery<IReadOnlyList<UserAccountDto>>;

public sealed class GetUsersQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetUsersQuery, IReadOnlyList<UserAccountDto>>
{
    public async Task<IReadOnlyList<UserAccountDto>> HandleAsync(GetUsersQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                u.Id,
                u.Username,
                u.Email,
                u.DisplayName,
                u.IsActive,
                u.LastLoginAtUtc,
                u.RoleId,
                r.Name AS RoleName,
                r.Code AS RoleCode,
                u.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeFullName,
                e.AvatarBlobName,
                e.AvatarUpdatedAtUtc
            FROM UserAccounts u
            INNER JOIN Roles r ON r.Id = u.RoleId
            LEFT JOIN Employees e ON e.Id = u.EmployeeId
            ORDER BY u.DisplayName;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<UserAccountDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateUserCommand(
    string Username,
    string Email,
    string DisplayName,
    string Password,
    Guid RoleId,
    Guid? EmployeeId,
    bool IsActive = true) : ICommand<Guid>;

public sealed class CreateUserCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateUserCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateUserCommand command, CancellationToken cancellationToken = default)
    {
        var username = command.Username.Trim().ToLowerInvariant();
        var email = command.Email.Trim().ToLowerInvariant();
        var displayName = command.DisplayName.Trim();

        if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(displayName))
        {
            throw new BusinessRuleException("Username, email, and display name are required.");
        }

        if (string.IsNullOrWhiteSpace(command.Password) || command.Password.Length < 8)
        {
            throw new BusinessRuleException("Initial password must be at least 8 characters long.");
        }

        if (await db.UserAccounts.AnyAsync(u => u.Username == username || u.Email == email, cancellationToken))
        {
            throw new BusinessRuleException("A user with this username or email already exists.");
        }

        if (!await db.Roles.AnyAsync(r => r.Id == command.RoleId, cancellationToken))
        {
            throw new NotFoundException($"Role '{command.RoleId}' was not found.");
        }

        if (command.EmployeeId.HasValue && !await db.Employees.AnyAsync(e => e.Id == command.EmployeeId.Value, cancellationToken))
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }

        var user = new UserAccount
        {
            Username = username,
            Email = email,
            DisplayName = displayName,
            PasswordHash = PasswordHasher.Hash(command.Password),
            RoleId = command.RoleId,
            EmployeeId = command.EmployeeId,
            IsActive = command.IsActive,
        };

        db.UserAccounts.Add(user);
        await db.SaveChangesAsync(cancellationToken);
        return user.Id;
    }
}

public sealed record UpdateUserCommand(
    Guid Id,
    string Email,
    string DisplayName,
    Guid RoleId,
    Guid? EmployeeId,
    bool IsActive,
    string? NewPassword = null) : ICommand<bool>;

public sealed class UpdateUserCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateUserCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateUserCommand command, CancellationToken cancellationToken = default)
    {
        var user = await db.UserAccounts.FirstOrDefaultAsync(u => u.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"User '{command.Id}' was not found.");

        var email = command.Email.Trim().ToLowerInvariant();
        var displayName = command.DisplayName.Trim();

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(displayName))
        {
            throw new BusinessRuleException("Email and display name are required.");
        }

        if (await db.UserAccounts.AnyAsync(u => u.Id != command.Id && u.Email == email, cancellationToken))
        {
            throw new BusinessRuleException($"Another user already uses '{email}'.");
        }

        if (!await db.Roles.AnyAsync(r => r.Id == command.RoleId, cancellationToken))
        {
            throw new NotFoundException($"Role '{command.RoleId}' was not found.");
        }

        if (command.EmployeeId.HasValue && !await db.Employees.AnyAsync(e => e.Id == command.EmployeeId.Value, cancellationToken))
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }

        if (!string.IsNullOrWhiteSpace(command.NewPassword))
        {
            if (command.NewPassword.Length < 8)
            {
                throw new BusinessRuleException("New password must be at least 8 characters long.");
            }
            user.PasswordHash = PasswordHasher.Hash(command.NewPassword);
        }

        user.Email = email;
        user.DisplayName = displayName;
        user.RoleId = command.RoleId;
        user.EmployeeId = command.EmployeeId;
        user.IsActive = command.IsActive;
        user.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record ToggleUserStatusCommand(Guid Id) : ICommand<bool>;

public sealed class ToggleUserStatusCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ToggleUserStatusCommand, bool>
{
    public async Task<bool> HandleAsync(ToggleUserStatusCommand command, CancellationToken cancellationToken = default)
    {
        var user = await db.UserAccounts.FirstOrDefaultAsync(u => u.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"User '{command.Id}' was not found.");

        user.IsActive = !user.IsActive;
        user.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return user.IsActive;
    }
}

public sealed record DeleteUserCommand(Guid Id) : ICommand<bool>;

public sealed class DeleteUserCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DeleteUserCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteUserCommand command, CancellationToken cancellationToken = default)
    {
        var user = await db.UserAccounts.FirstOrDefaultAsync(u => u.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"User '{command.Id}' was not found.");

        db.UserAccounts.Remove(user);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
