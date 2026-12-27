using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Common;
using Hrms.Application.Features.Platform;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Employees.Commands;

public sealed record CreateEmployeeCommand(
    string EmployeeCode,
    string FirstName,
    string? MiddleName,
    string LastName,
    string Email,
    string Role,
    string Location,
    decimal BaseSalary,
    DateOnly HireDate,
    Guid DepartmentId,
    Guid? ManagerId,
    AttendanceStatus AttendanceStatus = AttendanceStatus.Onboarding) : ICommand<Guid>;

public sealed class CreateEmployeeCommandHandler(
    IHrmsWriteDbContext db,
    ITenantContext? tenantContext = null)
    : ICommandHandler<CreateEmployeeCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateEmployeeCommand command, CancellationToken cancellationToken = default)
    {
        var code = command.EmployeeCode.Trim().ToUpperInvariant();
        var email = command.Email.Trim().ToLowerInvariant();
        var firstName = command.FirstName.Trim();
        var middleName = string.IsNullOrWhiteSpace(command.MiddleName) ? null : command.MiddleName.Trim();
        var lastName = command.LastName.Trim();

        if (string.IsNullOrWhiteSpace(firstName) || string.IsNullOrWhiteSpace(lastName))
        {
            throw new BusinessRuleException("First name and last name are required.");
        }

        await TenantEntitlementHelper.EnsureSeatCapacityAsync(db, tenantContext, 1, cancellationToken);

        if (await db.Employees.AnyAsync(e => e.EmployeeCode == code || e.Email == email, cancellationToken))
        {
            throw new BusinessRuleException("An employee with the same EmployeeCode or Email already exists.");
        }

        var department = await db.Departments.FirstOrDefaultAsync(d => d.Id == command.DepartmentId, cancellationToken)
            ?? throw new NotFoundException($"Department '{command.DepartmentId}' was not found.");

        if (command.ManagerId.HasValue && !await db.Employees.AnyAsync(e => e.Id == command.ManagerId.Value, cancellationToken))
        {
            throw new NotFoundException($"Manager '{command.ManagerId}' was not found.");
        }

        var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
        var tenureYears = Math.Max(0, DateOnly.FromDateTime(DateTime.UtcNow).Year - command.HireDate.Year);
        var onboardingOutcome = await HrmsPolicyRulesService.EvaluateEmployeePolicyAsync(
            policy?.RulesWorkflowJson,
            new EmployeeLifecycleInput(
                command.BaseSalary,
                command.Role.Trim(),
                department.Code,
                command.Location.Trim(),
                tenureYears,
                command.AttendanceStatus.ToString(),
                true));

        if (!onboardingOutcome.Allowed)
        {
            throw new BusinessRuleException(onboardingOutcome.ErrorMessage ?? "Employee onboarding violates organization policy.");
        }

        var entitlements = await HrmsPolicyRulesService.EvaluateLeaveEntitlementsAsync(
            policy?.RulesWorkflowJson,
            new LeaveRuleInput(command.Role.Trim(), department.Code, tenureYears, true, "Annual", 1));

        var employee = new Employee
        {
            EmployeeCode = code,
            FirstName = firstName,
            MiddleName = middleName,
            LastName = lastName,
            FullName = Employee.BuildFullName(firstName, middleName, lastName),
            Email = email,
            Role = command.Role.Trim(),
            Location = command.Location.Trim(),
            BaseSalary = command.BaseSalary,
            HireDate = command.HireDate,
            DepartmentId = command.DepartmentId,
            ManagerId = command.ManagerId,
            AttendanceStatus = command.AttendanceStatus,
            AnnualLeaveBalance = entitlements.AnnualLeaveQuota,
            SickLeaveBalance = entitlements.SickLeaveQuota,
            IsActive = true,
        };

        db.Employees.Add(employee);

        db.SalaryRevisions.Add(new SalaryRevision
        {
            EmployeeId = employee.Id,
            PreviousSalary = 0m,
            NewSalary = command.BaseSalary,
            EffectiveDate = command.HireDate,
            Reason = "Initial Offer Compensation",
            ChangedBy = "HR Operations",
        });

        var onboardingSteps = new (string Title, string Category, int Order)[]
        {
            ("Offer Signed", "HR", 1),
            ("Tax & Compliance Docs", "Payroll", 2),
            ("IT Provisioning", "IT & Security", 3),
            ("Team Orientation", "People Ops", 4),
        };
        foreach (var (title, category, order) in onboardingSteps)
        {
            db.OnboardingTasks.Add(new OnboardingTask
            {
                EmployeeId = employee.Id,
                Title = title,
                Category = category,
                SortOrder = order,
                IsCompleted = order == 1,
                CompletedAtUtc = order == 1 ? DateTime.UtcNow : null,
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        return employee.Id;
    }
}

public sealed record UpdateEmployeeCommand(
    Guid Id,
    string FirstName,
    string? MiddleName,
    string LastName,
    string Role,
    string Location,
    decimal BaseSalary,
    Guid DepartmentId,
    Guid? ManagerId,
    AttendanceStatus AttendanceStatus) : ICommand<bool>;

public sealed class UpdateEmployeeCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateEmployeeCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateEmployeeCommand command, CancellationToken cancellationToken = default)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"Employee '{command.Id}' was not found.");

        var firstName = command.FirstName.Trim();
        var middleName = string.IsNullOrWhiteSpace(command.MiddleName) ? null : command.MiddleName.Trim();
        var lastName = command.LastName.Trim();

        if (string.IsNullOrWhiteSpace(firstName) || string.IsNullOrWhiteSpace(lastName))
        {
            throw new BusinessRuleException("First name and last name are required.");
        }

        if (command.ManagerId == command.Id)
        {
            throw new BusinessRuleException("An employee cannot report to themselves.");
        }

        var department = await db.Departments.FirstOrDefaultAsync(d => d.Id == command.DepartmentId, cancellationToken)
            ?? throw new NotFoundException($"Department '{command.DepartmentId}' was not found.");

        var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
        var tenureYears = Math.Max(0, DateOnly.FromDateTime(DateTime.UtcNow).Year - employee.HireDate.Year);
        var lifecycleOutcome = await HrmsPolicyRulesService.EvaluateEmployeePolicyAsync(
            policy?.RulesWorkflowJson,
            new EmployeeLifecycleInput(
                command.BaseSalary,
                command.Role.Trim(),
                department.Code,
                command.Location.Trim(),
                tenureYears,
                command.AttendanceStatus.ToString(),
                employee.IsActive));

        if (!lifecycleOutcome.Allowed)
        {
            throw new BusinessRuleException(lifecycleOutcome.ErrorMessage ?? "Employee update violates organization policy.");
        }

        var previousSalary = employee.BaseSalary;
        employee.FirstName = firstName;
        employee.MiddleName = middleName;
        employee.LastName = lastName;
        employee.FullName = Employee.BuildFullName(firstName, middleName, lastName);
        employee.Role = command.Role.Trim();
        employee.Location = command.Location.Trim();
        employee.BaseSalary = command.BaseSalary;
        employee.DepartmentId = command.DepartmentId;
        employee.ManagerId = command.ManagerId;
        employee.AttendanceStatus = command.AttendanceStatus;
        employee.UpdatedAtUtc = DateTime.UtcNow;

        if (previousSalary != command.BaseSalary)
        {
            db.SalaryRevisions.Add(new SalaryRevision
            {
                EmployeeId = employee.Id,
                PreviousSalary = previousSalary,
                NewSalary = command.BaseSalary,
                EffectiveDate = DateOnly.FromDateTime(DateTime.UtcNow),
                Reason = command.BaseSalary > previousSalary ? "Salary Adjustment / Promotion" : "Compensation Adjustment",
                ChangedBy = "HR Operations",
            });
        }

        var linkedUsers = await db.UserAccounts
            .Where(u => u.EmployeeId == employee.Id)
            .ToListAsync(cancellationToken);
        foreach (var user in linkedUsers)
        {
            user.DisplayName = employee.FullName;
            user.Email = employee.Email;
            user.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record OffboardEmployeeCommand(Guid Id) : ICommand<bool>;

public sealed class OffboardEmployeeCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<OffboardEmployeeCommand, bool>
{
    public async Task<bool> HandleAsync(OffboardEmployeeCommand command, CancellationToken cancellationToken = default)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"Employee '{command.Id}' was not found.");

        employee.IsActive = false;
        employee.UpdatedAtUtc = DateTime.UtcNow;

        var linkedUsers = await db.UserAccounts
            .Where(u => u.EmployeeId == employee.Id)
            .ToListAsync(cancellationToken);
        foreach (var user in linkedUsers)
        {
            user.IsActive = false;
            user.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
