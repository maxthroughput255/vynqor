using System.Data;
using System.Diagnostics.CodeAnalysis;
using Dapper;
using Hrms.Application;
using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Abstractions.Storage;
using Hrms.Application.Abstractions.Webhooks;
using Hrms.Application.Common;
using Hrms.Application.Features.Analytics;
using Hrms.Application.Features.Assets;
using Hrms.Application.Features.Attendance;
using Hrms.Application.Features.Audit;
using Hrms.Application.Features.Benefits;
using Hrms.Application.Features.Budgets;
using Hrms.Application.Features.Departments;
using Hrms.Application.Features.Employees;
using Hrms.Application.Features.Employees.Commands;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Engagement;
using Hrms.Application.Features.Expenses;
using Hrms.Application.Features.Webhooks;
using Hrms.Application.Features.Helpdesk;
using Hrms.Application.Features.Holidays;
using Hrms.Application.Features.LeaveRequests;
using Hrms.Application.Features.Letters;
using Hrms.Application.Features.Lifecycle;
using Hrms.Application.Features.Notifications;
using Hrms.Application.Features.Organization;
using Hrms.Application.Features.Payroll;
using Hrms.Application.Features.Performance;
using Hrms.Application.Features.Platform;
using Hrms.Application.Features.Projects;
using Hrms.Application.Features.Skills;
using Hrms.Application.Features.Travel;
using Hrms.Application.Features.Recruitment;
using Hrms.Application.Features.Scheduling;
using Hrms.Application.Features.Security;
using Hrms.Application.Features.Training;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Hrms.Infrastructure.Persistence;
using Hrms.Infrastructure.Security;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Primitives;

namespace Hrms.Application.Tests;

public sealed class CqrsHandlerTests
{
    static CqrsHandlerTests()
    {
        SqlMapper.RemoveTypeMap(typeof(Guid));
        SqlMapper.RemoveTypeMap(typeof(Guid?));
        SqlMapper.AddTypeHandler(new GuidTypeHandler());
    }
    private static HrmsWriteDbContext CreateInMemoryWriteDb()
    {
        var options = new DbContextOptionsBuilder<HrmsWriteDbContext>()
            .UseInMemoryDatabase($"hrms-test-{Guid.NewGuid()}")
            .Options;
        return new HrmsWriteDbContext(options);
    }

    [Fact]
    public async Task CreateDepartment_EnforcesUniqueCode_ViaEfCoreWriteHandler()
    {
        await using var db = CreateInMemoryWriteDb();
        var handler = new CreateDepartmentCommandHandler(db);

        var id = await handler.HandleAsync(new CreateDepartmentCommand("Engineering", "eng", "Platform"));
        Assert.NotEqual(Guid.Empty, id);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            handler.HandleAsync(new CreateDepartmentCommand("Engineering 2", "ENG", null)));
    }

    [Fact]
    public async Task SubmitAndApproveLeave_DeductsEmployeeBalance_ViaEfCoreWriteHandlers()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-1001",
            FullName = "Aarav Mehta",
            Email = "aarav@oceanslate.io",
            Role = "Staff Engineer",
            Location = "Bengaluru",
            BaseSalary = 140000m,
            HireDate = new DateOnly(2022, 3, 14),
            DepartmentId = dept.Id,
            AnnualLeaveBalance = 20,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var submitHandler = new SubmitLeaveRequestCommandHandler(db);
        var leaveId = await submitHandler.HandleAsync(new SubmitLeaveRequestCommand(
            emp.Id,
            LeaveType.Annual,
            new DateOnly(2026, 12, 28),
            new DateOnly(2026, 12, 30),
            "Year-end break"));

        var decideHandler = new DecideLeaveRequestCommandHandler(db);
        var approved = await decideHandler.HandleAsync(new DecideLeaveRequestCommand(
            leaveId,
            Approve: true,
            ReviewerName: "Maya Patel",
            DecisionNote: "Approved"));

        Assert.True(approved);

        var updatedEmp = await db.Employees.FirstAsync(e => e.Id == emp.Id);
        Assert.Equal(17, updatedEmp.AnnualLeaveBalance);
    }

    [Fact]
    public async Task SubmitLeave_ThrowsBusinessRule_WhenBalanceInsufficient()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Design", Code = "DES" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-1003",
            FullName = "Liam O'Connor",
            Email = "liam@oceanslate.io",
            Role = "Product Designer",
            Location = "Dublin",
            BaseSalary = 110000m,
            HireDate = new DateOnly(2023, 1, 19),
            DepartmentId = dept.Id,
            AnnualLeaveBalance = 2,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var submitHandler = new SubmitLeaveRequestCommandHandler(db);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            submitHandler.HandleAsync(new SubmitLeaveRequestCommand(
                emp.Id,
                LeaveType.Annual,
                new DateOnly(2026, 12, 28),
                new DateOnly(2026, 12, 31),
                "4 days requested")));
    }

    [Fact]
    public async Task DapperQueries_ReadDepartmentsOrgHierarchyAndDashboard()
    {
        await using var sqlite = new SqliteConnection("Data Source=:memory:");
        await sqlite.OpenAsync();

        await sqlite.ExecuteAsync("""
            CREATE TABLE Departments (
                Id TEXT PRIMARY KEY,
                Name TEXT NOT NULL,
                Code TEXT NOT NULL,
                Description TEXT NULL
            );
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY,
                EmployeeCode TEXT NOT NULL,
                FullName TEXT NOT NULL,
                Email TEXT NOT NULL,
                Role TEXT NOT NULL,
                Location TEXT NOT NULL,
                BaseSalary NUMERIC NOT NULL,
                HireDate TEXT NOT NULL,
                AttendanceStatus TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                DepartmentId TEXT NOT NULL,
                ManagerId TEXT NULL,
                AnnualLeaveBalance INTEGER NOT NULL,
                SickLeaveBalance INTEGER NOT NULL,
                AvatarBlobName TEXT NULL,
                AvatarUpdatedAtUtc TEXT NULL
            );
            CREATE TABLE LeaveRequests (
                Id TEXT PRIMARY KEY,
                EmployeeId TEXT NOT NULL,
                LeaveType TEXT NOT NULL,
                StartDate TEXT NOT NULL,
                EndDate TEXT NOT NULL,
                DaysCount INTEGER NOT NULL,
                Reason TEXT NULL,
                Status TEXT NOT NULL,
                ReviewerName TEXT NULL,
                DecisionNote TEXT NULL,
                CreatedAtUtc TEXT NOT NULL
            );
            """);

        var deptId = Guid.NewGuid();
        var ceoId = Guid.NewGuid();
        var devId = Guid.NewGuid();

        await sqlite.ExecuteAsync(
            "INSERT INTO Departments (Id, Name, Code, Description) VALUES (@Id, 'Engineering', 'ENG', 'Tech')",
            new { Id = deptId.ToString() });

        await sqlite.ExecuteAsync("""
            INSERT INTO Employees (Id, EmployeeCode, FullName, Email, Role, Location, BaseSalary, HireDate, AttendanceStatus, IsActive, DepartmentId, ManagerId, AnnualLeaveBalance, SickLeaveBalance)
            VALUES
              (@CeoId, 'EMP-0001', 'Elena Rostova', 'elena@oceanslate.io', 'CEO', 'NYC', 240000, '2020-01-01', 'Present', 1, @DeptId, NULL, 20, 10),
              (@DevId, 'EMP-1001', 'Aarav Mehta', 'aarav@oceanslate.io', 'Staff Engineer', 'BLR', 120000, '2022-03-14', 'Remote', 1, @DeptId, @CeoId, 20, 10);
            """,
            new { CeoId = ceoId.ToString(), DevId = devId.ToString(), DeptId = deptId.ToString() });

        await sqlite.ExecuteAsync("""
            INSERT INTO LeaveRequests (Id, EmployeeId, LeaveType, StartDate, EndDate, DaysCount, Reason, Status, CreatedAtUtc)
            VALUES (@Id, @EmpId, 'Annual', '2026-12-28', '2026-12-29', 2, 'Break', 'Pending', '2026-12-24T10:00:00Z');
            """,
            new { Id = Guid.NewGuid().ToString(), EmpId = devId.ToString() });

        SqlMapper.AddTypeHandler(new GuidTypeHandler());
        var factory = new SharedSqliteConnectionFactory(sqlite);

        var deptHandler = new GetDepartmentsQueryHandler(factory);
        var departments = await deptHandler.HandleAsync(new GetDepartmentsQuery());
        Assert.Single(departments);
        Assert.Equal(2, departments[0].ActiveEmployees);

        var orgHandler = new GetOrgHierarchyQueryHandler(factory);
        var tree = await orgHandler.HandleAsync(new GetOrgHierarchyQuery());
        Assert.Single(tree);
        Assert.Equal("Elena Rostova", tree[0].Name);
        Assert.Single(tree[0].Children);
        Assert.Equal("Aarav Mehta", tree[0].Children[0].Name);

        var dashHandler = new GetDashboardSummaryQueryHandler(factory);
        var summary = await dashHandler.HandleAsync(new GetDashboardSummaryQuery());
        Assert.Equal(2, summary.ActiveEmployees);
        Assert.Equal(1, summary.PendingLeaveRequests);
        Assert.Equal(30000m, summary.MonthlyPayrollTotal);
        Assert.Equal(2, summary.ByLocation.Count);
    }

    [Fact]
    public async Task WorkspacePolicyAndOnboardingCommands_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        db.Departments.Add(dept);
        await db.SaveChangesAsync();

        var createEmp = new CreateEmployeeCommandHandler(db);
        var empId = await createEmp.HandleAsync(new CreateEmployeeCommand(
            "EMP-3001",
            "Nikhil",
            "K",
            "Verma",
            "nikhil@oceanslate.io",
            "Backend Engineer",
            "Bengaluru",
            125000m,
            new DateOnly(2026, 12, 24),
            dept.Id,
            null));

        var createdEmp = await db.Employees.FirstAsync(e => e.Id == empId);
        Assert.Equal("Nikhil K Verma", createdEmp.FullName);
        Assert.Equal("Nikhil", createdEmp.FirstName);
        Assert.Equal("K", createdEmp.MiddleName);
        Assert.Equal("Verma", createdEmp.LastName);

        var seededTasks = await db.OnboardingTasks
            .Where(t => t.EmployeeId == empId)
            .OrderBy(t => t.SortOrder)
            .ToListAsync();
        Assert.Equal(4, seededTasks.Count);
        Assert.True(seededTasks[0].IsCompleted);
        Assert.False(seededTasks[1].IsCompleted);

        var toggleHandler = new ToggleOnboardingTaskCommandHandler(db);
        var newState = await toggleHandler.HandleAsync(new ToggleOnboardingTaskCommand(empId, seededTasks[1].Id));
        Assert.True(newState);

        var policyHandler = new UpdateOrganizationPolicyCommandHandler(db);
        var saved = await policyHandler.HandleAsync(new UpdateOrganizationPolicyCommand(
            "OceanHR",
            "FY 2027",
            22,
            12,
            15m,
            5m,
            empId));
        Assert.True(saved);

        var policy = await db.OrganizationPolicies.FirstAsync();
        Assert.Equal("FY 2027", policy.FiscalYearLabel);
        Assert.Equal(empId, policy.PrimaryOperatorEmployeeId);

        var updateDept = new UpdateDepartmentCommandHandler(db);
        Assert.True(await updateDept.HandleAsync(new UpdateDepartmentCommand(dept.Id, "Platform Engineering", "ENG", "Core systems")));
        Assert.Equal("Platform Engineering", (await db.Departments.FirstAsync(d => d.Id == dept.Id)).Name);
    }

    [Fact]
    public async Task DapperWorkspaceAndOnboardingQueries_ReturnExpectedProjections()
    {
        await using var sqlite = new SqliteConnection("Data Source=:memory:");
        await sqlite.OpenAsync();

        await sqlite.ExecuteAsync("""
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY,
                EmployeeCode TEXT NOT NULL,
                FullName TEXT NOT NULL,
                Email TEXT NOT NULL,
                Role TEXT NOT NULL,
                Location TEXT NOT NULL,
                BaseSalary NUMERIC NOT NULL,
                HireDate TEXT NOT NULL,
                AttendanceStatus TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                DepartmentId TEXT NOT NULL,
                ManagerId TEXT NULL,
                AnnualLeaveBalance INTEGER NOT NULL,
                SickLeaveBalance INTEGER NOT NULL,
                AvatarBlobName TEXT NULL,
                AvatarUpdatedAtUtc TEXT NULL
            );
            CREATE TABLE OrganizationPolicies (
                Id TEXT PRIMARY KEY,
                OrganizationName TEXT NOT NULL,
                FiscalYearLabel TEXT NOT NULL,
                AnnualLeaveQuota INTEGER NOT NULL,
                SickLeaveQuota INTEGER NOT NULL,
                IncomeTaxRatePercent NUMERIC NOT NULL,
                BenefitRatePercent NUMERIC NOT NULL,
                RulesWorkflowJson TEXT NOT NULL DEFAULT '',
                PrimaryOperatorEmployeeId TEXT NULL
            );
            CREATE TABLE OnboardingTasks (
                Id TEXT PRIMARY KEY,
                EmployeeId TEXT NOT NULL,
                Title TEXT NOT NULL,
                Category TEXT NOT NULL,
                SortOrder INTEGER NOT NULL,
                IsCompleted INTEGER NOT NULL,
                CompletedAtUtc TEXT NULL
            );
            CREATE TABLE LeaveRequests (
                Id TEXT PRIMARY KEY,
                EmployeeId TEXT NOT NULL,
                LeaveType TEXT NOT NULL,
                StartDate TEXT NOT NULL,
                EndDate TEXT NOT NULL,
                DaysCount INTEGER NOT NULL,
                Reason TEXT NULL,
                Status TEXT NOT NULL,
                ReviewerName TEXT NULL,
                DecisionNote TEXT NULL,
                CreatedAtUtc TEXT NOT NULL
            );
            CREATE TABLE PayrollRecords (
                Id TEXT PRIMARY KEY,
                EmployeeId TEXT NOT NULL,
                Year INTEGER NOT NULL,
                Month INTEGER NOT NULL,
                GrossPay NUMERIC NOT NULL,
                TaxDeduction NUMERIC NOT NULL,
                BenefitDeduction NUMERIC NOT NULL,
                LoanDeduction NUMERIC NOT NULL DEFAULT 0,
                NetPay NUMERIC NOT NULL,
                IsDisbursed INTEGER NOT NULL,
                PayDate TEXT NOT NULL
            );
            """);

        var empId = Guid.NewGuid();
        await sqlite.ExecuteAsync("""
            INSERT INTO Employees (Id, EmployeeCode, FullName, Email, Role, Location, BaseSalary, HireDate, AttendanceStatus, IsActive, DepartmentId, ManagerId, AnnualLeaveBalance, SickLeaveBalance)
            VALUES (@EmpId, 'EMP-1002', 'Maya Patel', 'maya@oceanslate.io', 'People Operations Lead', 'Remote (US)', 118000, '2021-08-02', 'Remote', 1, @DeptId, NULL, 20, 10);
            INSERT INTO OrganizationPolicies (Id, OrganizationName, FiscalYearLabel, AnnualLeaveQuota, SickLeaveQuota, IncomeTaxRatePercent, BenefitRatePercent, PrimaryOperatorEmployeeId)
            VALUES (@PolicyId, 'OceanHR', 'FY 2026', 20, 10, 18, 6, @EmpId);
            INSERT INTO OnboardingTasks (Id, EmployeeId, Title, Category, SortOrder, IsCompleted, CompletedAtUtc)
            VALUES (@TaskId, @EmpId, 'Offer Signed', 'HR', 1, 1, '2021-08-01T10:00:00Z');
            INSERT INTO PayrollRecords (Id, EmployeeId, Year, Month, GrossPay, TaxDeduction, BenefitDeduction, NetPay, IsDisbursed, PayDate)
            VALUES (@PayId, @EmpId, 2026, 12, 9833.33, 1770, 590, 7473.33, 1, '2026-12-31');
            """,
            new
            {
                EmpId = empId.ToString(),
                DeptId = Guid.NewGuid().ToString(),
                PolicyId = Guid.NewGuid().ToString(),
                TaskId = Guid.NewGuid().ToString(),
                PayId = Guid.NewGuid().ToString(),
            });

        SqlMapper.AddTypeHandler(new GuidTypeHandler());
        var factory = new SharedSqliteConnectionFactory(sqlite);

        var ctx = await new GetWorkspaceContextQueryHandler(factory).HandleAsync(new GetWorkspaceContextQuery());
        Assert.Equal("Maya Patel", ctx.OperatorName);
        Assert.Equal("FY 2026", ctx.FiscalYearLabel);
        Assert.Single(ctx.AvailablePayrollPeriods);
        Assert.Equal(7, ctx.ActiveRulesPreview.Count);

        var tasks = await new GetEmployeeOnboardingQueryHandler(factory).HandleAsync(new GetEmployeeOnboardingQuery(empId));
        Assert.Single(tasks);
        Assert.True(tasks[0].IsCompleted);

        var timeline = await new GetEmployeeTimelineQueryHandler(factory).HandleAsync(new GetEmployeeTimelineQuery(empId));
        Assert.Equal(3, timeline.Count);
    }

    [Fact]
    public async Task MicrosoftRulesEngine_EvaluatesCustomPayrollLeaveAndSimulationRules()
    {
        // High-earner tier (>= 15,000/mo -> 22% tax) & 4-year tenure (>= 3 yrs -> 25d annual)
        var highRates = await HrmsPolicyRulesService.EvaluatePayrollRatesAsync(
            null,
            new PayrollRuleInput(240000m, 20000m, "ENG", "New York HQ", 4));
        Assert.Equal(22m, highRates.IncomeTaxRatePercent);
        Assert.Equal(6m, highRates.BenefitRatePercent);

        var seniorLeave = await HrmsPolicyRulesService.EvaluateLeaveEntitlementsAsync(
            null,
            new LeaveRuleInput("Principal", "ENG", 4, true, "Annual", 20));
        Assert.Equal(25, seniorLeave.AnnualLeaveQuota);
        Assert.Equal(10, seniorLeave.SickLeaveQuota);
        Assert.False(seniorLeave.RequestAllowed);
        Assert.NotNull(seniorLeave.ValidationError);

        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        db.Departments.Add(dept);
        await db.SaveChangesAsync();

        var customWorkflow = HrmsPolicyRulesService.DefaultWorkflowJson.Replace("TenureYears >= 3 ? 25 : 20", "24");
        var policyHandler = new UpdateOrganizationPolicyCommandHandler(db);
        await policyHandler.HandleAsync(new UpdateOrganizationPolicyCommand(
            "OceanHR",
            "FY 2026",
            20,
            10,
            18m,
            6m,
            null,
            customWorkflow));

        var savedPolicy = await db.OrganizationPolicies.FirstAsync();
        Assert.Equal(24, savedPolicy.AnnualLeaveQuota);

        var evalResults = await new EvaluateWorkspaceRulesQueryHandler(db).HandleAsync(
            new EvaluateWorkspaceRulesQuery(240000m, "ENG", "New York HQ", 2, "Annual", 5));
        Assert.Equal(7, evalResults.Count);
        Assert.All(evalResults, r => Assert.True(r.IsSuccess));
    }

    [Fact]
    public async Task UploadAndDeleteEmployeeAvatar_UpdatesMetadataAndStorage()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Design", Code = "DES" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-4001",
            FirstName = "Tara",
            LastName = "Sen",
            FullName = "Tara Sen",
            Email = "tara@oceanslate.io",
            Role = "Designer",
            Location = "Remote",
            BaseSalary = 110000m,
            HireDate = new DateOnly(2026, 12, 24),
            DepartmentId = dept.Id,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var fakeStorage = new InMemoryAvatarStorage();
        var uploadHandler = new UploadEmployeeAvatarCommandHandler(db, fakeStorage);

        using var ms = new MemoryStream([1, 2, 3, 4]);
        var url = await uploadHandler.HandleAsync(
            new UploadEmployeeAvatarCommand(emp.Id, "avatar.png", "image/png", 4, ms));

        Assert.StartsWith($"/api/employees/{emp.Id}/avatar?v=", url);
        var saved = await db.Employees.FirstAsync(e => e.Id == emp.Id);
        Assert.NotNull(saved.AvatarBlobName);
        Assert.True(fakeStorage.Blobs.ContainsKey(saved.AvatarBlobName!));

        var deleteHandler = new DeleteEmployeeAvatarCommandHandler(db, fakeStorage);
        Assert.True(await deleteHandler.HandleAsync(new DeleteEmployeeAvatarCommand(emp.Id)));

        var cleared = await db.Employees.FirstAsync(e => e.Id == emp.Id);
        Assert.Null(cleared.AvatarBlobName);
        Assert.Empty(fakeStorage.Blobs);
    }

    [Fact]
    public async Task RoleAndUserManagement_EnforcesRulesAndReadsProjections()
    {
        await using var db = CreateInMemoryWriteDb();

        var createRole = new CreateRoleCommandHandler(db);
        var roleId = await createRole.HandleAsync(new CreateRoleCommand(
            "Recruiter",
            "recruiter",
            "Hiring access",
            ["employees.view", "employees.manage"]));

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            createRole.HandleAsync(new CreateRoleCommand("Bad Role", "BAD", null, ["unknown.perm"])));

        var createUser = new CreateUserCommandHandler(db);
        var userId = await createUser.HandleAsync(new CreateUserCommand(
            "Riya.Kapoor",
            "riya@oceanslate.io",
            "Riya Kapoor",
            "SecurePass123",
            roleId,
            null));

        var createdUser = await db.UserAccounts.FirstAsync(u => u.Id == userId);
        Assert.Equal("riya.kapoor", createdUser.Username);
        Assert.StartsWith("PBKDF2-SHA256.", createdUser.PasswordHash);

        var deleteRole = new DeleteRoleCommandHandler(db);
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            deleteRole.HandleAsync(new DeleteRoleCommand(roleId)));

        var toggleUser = new ToggleUserStatusCommandHandler(db);
        Assert.False(await toggleUser.HandleAsync(new ToggleUserStatusCommand(userId)));
        Assert.True(await toggleUser.HandleAsync(new ToggleUserStatusCommand(userId)));

        var updateRole = new UpdateRoleCommandHandler(db);
        Assert.True(await updateRole.HandleAsync(new UpdateRoleCommand(
            roleId,
            "Senior Recruiter",
            "Updated hiring access",
            ["employees.view"])));

        await new DeleteUserCommandHandler(db).HandleAsync(new DeleteUserCommand(userId));
        Assert.True(await deleteRole.HandleAsync(new DeleteRoleCommand(roleId)));

        await using var sqlite = new SqliteConnection("Data Source=:memory:");
        await sqlite.OpenAsync();
        await sqlite.ExecuteAsync("""
            CREATE TABLE Roles (
                Id TEXT PRIMARY KEY,
                Name TEXT NOT NULL,
                Code TEXT NOT NULL,
                Description TEXT NULL,
                PermissionsJson TEXT NOT NULL,
                IsSystem INTEGER NOT NULL
            );
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY,
                EmployeeCode TEXT NOT NULL,
                FullName TEXT NOT NULL,
                AvatarBlobName TEXT NULL,
                AvatarUpdatedAtUtc TEXT NULL
            );
            CREATE TABLE UserAccounts (
                Id TEXT PRIMARY KEY,
                Username TEXT NOT NULL,
                Email TEXT NOT NULL,
                DisplayName TEXT NOT NULL,
                PasswordHash TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                TwoFactorEnabled INTEGER NOT NULL DEFAULT 0,
                SessionVersion INTEGER NOT NULL DEFAULT 1,
                LastLoginAtUtc TEXT NULL,
                RoleId TEXT NOT NULL,
                EmployeeId TEXT NULL
            );
            """);

        var rId = Guid.NewGuid();
        var eId = Guid.NewGuid();
        await sqlite.ExecuteAsync("""
            INSERT INTO Roles (Id, Name, Code, Description, PermissionsJson, IsSystem)
            VALUES (@RoleId, 'HR Director', 'HR_DIRECTOR', 'HR lead', '["employees.view","users.manage"]', 1);
            INSERT INTO Employees (Id, EmployeeCode, FullName, AvatarBlobName, AvatarUpdatedAtUtc)
            VALUES (@EmpId, 'EMP-1002', 'Maya Patel', 'emp/photo.png', '2026-12-24T12:00:00Z');
            INSERT INTO UserAccounts (Id, Username, Email, DisplayName, PasswordHash, IsActive, LastLoginAtUtc, RoleId, EmployeeId)
            VALUES (@UserId, 'maya.patel', 'maya@oceanslate.io', 'Maya Patel', 'hash', 1, NULL, @RoleId, @EmpId);
            """,
            new { RoleId = rId.ToString(), EmpId = eId.ToString(), UserId = Guid.NewGuid().ToString() });

        var factory = new SharedSqliteConnectionFactory(sqlite);
        var roles = await new GetRolesQueryHandler(factory).HandleAsync(new GetRolesQuery());
        Assert.Single(roles);
        Assert.Equal(1, roles[0].AssignedUsers);
        Assert.Equal(2, roles[0].Permissions.Count);

        var users = await new GetUsersQueryHandler(factory).HandleAsync(new GetUsersQuery());
        Assert.Single(users);
        Assert.Equal("HR Director", users[0].RoleName);
        Assert.NotNull(users[0].AvatarUrl);
    }

    private sealed class InMemoryAvatarStorage : IEmployeeAvatarStorage
    {
        public Dictionary<string, (byte[] Data, string ContentType)> Blobs { get; } = [];

        public async Task UploadAsync(string blobName, Stream content, string contentType, CancellationToken cancellationToken = default)
        {
            using var ms = new MemoryStream();
            await content.CopyToAsync(ms, cancellationToken);
            Blobs[blobName] = (ms.ToArray(), contentType);
        }

        public Task<AvatarBlobDownload?> OpenReadAsync(string blobName, CancellationToken cancellationToken = default)
        {
            if (!Blobs.TryGetValue(blobName, out var entry)) return Task.FromResult<AvatarBlobDownload?>(null);
            return Task.FromResult<AvatarBlobDownload?>(new AvatarBlobDownload(new MemoryStream(entry.Data), entry.ContentType));
        }

        public Task DeleteIfExistsAsync(string blobName, CancellationToken cancellationToken = default)
        {
            Blobs.Remove(blobName);
            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task RunMonthlyPayroll_GeneratesOncePerPeriod_ViaEfCoreWriteHandler()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-2001",
            FullName = "Priya Nair",
            Email = "priya@oceanslate.io",
            Role = "UX Researcher",
            Location = "Bengaluru",
            BaseSalary = 120000m,
            HireDate = new DateOnly(2024, 1, 10),
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var handler = new RunMonthlyPayrollCommandHandler(db);
        var firstRun = await handler.HandleAsync(new RunMonthlyPayrollCommand(2026, 12, false));
        var secondRun = await handler.HandleAsync(new RunMonthlyPayrollCommand(2026, 12, false));

        Assert.Equal(1, firstRun);
        Assert.Equal(0, secondRun);

        var record = await db.PayrollRecords.FirstAsync();
        Assert.Equal(10000m, record.GrossPay);
        Assert.Equal(1800m, record.TaxDeduction);
        Assert.Equal(600m, record.BenefitDeduction);
        Assert.Equal(7600m, record.NetPay);
    }

    [Fact]
    public void AddApplication_RegistersSenderAndHandlers()
    {
        var services = new ServiceCollection();
        services.AddScoped<IHrmsWriteDbContext>(_ => CreateInMemoryWriteDb());
        services.AddSingleton<IDbConnectionFactory>(_ => new SqlConnectionFactory("Server=.;Database=Test;"));
        services.AddApplication();

        using var provider = services.BuildServiceProvider();
        Assert.NotNull(provider.GetService<ISender>());
        Assert.NotNull(provider.GetService<ICommandHandler<CreateDepartmentCommand, Guid>>());
        Assert.NotNull(provider.GetService<IQueryHandler<GetOrgHierarchyQuery, IReadOnlyList<OrgNodeDto>>>());
    }

    [Fact]
    public async Task LoginCommand_VerifiesPasswordIssuesTokenAndReadsProfile_ViaEfCoreAndHmac()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "HR & Talent", Code = "HR" };
        var role = new AppRole
        {
            Name = "HR Director",
            Code = "HR_DIRECTOR",
            PermissionsJson = "[\"employees.view\",\"employees.manage\"]",
            IsSystem = true,
        };
        var emp = new Employee
        {
            EmployeeCode = "EMP-1002",
            FirstName = "Maya",
            LastName = "Patel",
            FullName = "Maya Patel",
            Email = "maya.patel@oceanslate.io",
            Role = "People Operations Lead",
            Location = "Remote (US)",
            BaseSalary = 118000m,
            HireDate = new DateOnly(2021, 8, 2),
            DepartmentId = dept.Id,
            AvatarBlobName = "employees/maya.png",
            AvatarUpdatedAtUtc = new DateTime(2026, 12, 24, 0, 0, 0, DateTimeKind.Utc),
        };
        var user = new UserAccount
        {
            Username = "maya.patel",
            Email = "maya.patel@oceanslate.io",
            DisplayName = "Maya Patel",
            PasswordHash = PasswordHasher.Hash("OceanHR!2026"),
            RoleId = role.Id,
            EmployeeId = emp.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Roles.Add(role);
        db.Employees.Add(emp);
        db.UserAccounts.Add(user);
        await db.SaveChangesAsync();

        var tokenService = new HmacAuthTokenService(new TestConfiguration());
        var handler = new LoginCommandHandler(db, tokenService);

        var result = await handler.HandleAsync(new LoginCommand("MAYA.PATEL@oceanslate.io", "OceanHR!2026", RememberMe: true));

        Assert.False(string.IsNullOrWhiteSpace(result.AccessToken));
        var claims = tokenService.ValidateToken(result.AccessToken);
        Assert.NotNull(claims);
        Assert.Equal(user.Id, claims.UserId);
        Assert.Equal("HR_DIRECTOR", claims.RoleCode);

        Assert.NotNull(result.User);
        Assert.Equal("Maya Patel", result.User.DisplayName);
        Assert.Equal("HR Director", result.User.RoleName);
        Assert.Equal("EMP-1002", result.User.EmployeeCode);
        Assert.Equal("People Operations Lead", result.User.JobTitle);
        Assert.Equal("HR & Talent", result.User.DepartmentName);
        Assert.Contains("/api/employees/", result.User.AvatarUrl);

        await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
            handler.HandleAsync(new LoginCommand("maya.patel", "WrongPass!1")));

        user.IsActive = false;
        await db.SaveChangesAsync();

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            handler.HandleAsync(new LoginCommand("maya.patel", "OceanHR!2026")));
    }

    [Fact]
    public async Task GetCurrentUserQuery_ReadsJoinedProfileAndAvatar_ViaDapper()
    {
        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();

        await conn.ExecuteAsync("""
            CREATE TABLE Tenants (Id TEXT PRIMARY KEY, Slug TEXT NOT NULL, Name TEXT NOT NULL, Status TEXT NOT NULL, EnabledModulesJson TEXT NOT NULL DEFAULT '["Core HR"]');
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Roles (Id TEXT PRIMARY KEY, Name TEXT NOT NULL, Code TEXT NOT NULL, PermissionsJson TEXT NOT NULL);
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY,
                EmployeeCode TEXT NOT NULL,
                FullName TEXT NOT NULL,
                Role TEXT NOT NULL,
                DepartmentId TEXT NOT NULL,
                Location TEXT NOT NULL,
                AvatarBlobName TEXT NULL,
                AvatarUpdatedAtUtc TEXT NULL
            );
            CREATE TABLE UserAccounts (
                Id TEXT PRIMARY KEY,
                TenantId TEXT NOT NULL DEFAULT '11111111-1111-1111-1111-111111111111',
                IsPlatformAdmin INTEGER NOT NULL DEFAULT 0,
                Username TEXT NOT NULL,
                Email TEXT NOT NULL,
                DisplayName TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                TwoFactorEnabled INTEGER NOT NULL DEFAULT 0,
                SessionVersion INTEGER NOT NULL DEFAULT 1,
                LastLoginAtUtc TEXT NULL,
                RoleId TEXT NOT NULL,
                EmployeeId TEXT NULL
            );
            INSERT INTO Tenants VALUES ('11111111-1111-1111-1111-111111111111', 'oceanslate', 'OceanSlate Inc.', 'Active', '["Core HR","Payroll"]');
            """);

        var deptId = Guid.NewGuid();
        var roleId = Guid.NewGuid();
        var empId = Guid.NewGuid();
        var userId = Guid.NewGuid();

        await conn.ExecuteAsync("INSERT INTO Departments (Id, Name) VALUES (@Id, @Name);", new { Id = deptId, Name = "Engineering" });
        await conn.ExecuteAsync(
            "INSERT INTO Roles (Id, Name, Code, PermissionsJson) VALUES (@Id, @Name, @Code, @Perms);",
            new { Id = roleId, Name = "Super Admin", Code = "SUPER_ADMIN", Perms = "[\"employees.view\",\"users.manage\"]" });
        await conn.ExecuteAsync(
            """
            INSERT INTO Employees (Id, EmployeeCode, FullName, Role, DepartmentId, Location, AvatarBlobName, AvatarUpdatedAtUtc)
            VALUES (@Id, @Code, @FullName, @Role, @DeptId, @Location, @Blob, @Updated);
            """,
            new
            {
                Id = empId,
                Code = "EMP-0001",
                FullName = "Elena Rostova",
                Role = "Chief Executive Officer",
                DeptId = deptId,
                Location = "New York HQ",
                Blob = "employees/elena.png",
                Updated = "2026-12-24T12:00:00Z",
            });
        await conn.ExecuteAsync(
            """
            INSERT INTO UserAccounts (Id, Username, Email, DisplayName, IsActive, LastLoginAtUtc, RoleId, EmployeeId)
            VALUES (@Id, @Username, @Email, @DisplayName, 1, @LastLogin, @RoleId, @EmpId);
            """,
            new
            {
                Id = userId,
                Username = "elena.rostova",
                Email = "elena@oceanslate.io",
                DisplayName = "Elena Rostova",
                LastLogin = "2026-12-24T12:30:00Z",
                RoleId = roleId,
                EmpId = empId,
            });

        var handler = new GetCurrentUserQueryHandler(new SharedSqliteConnectionFactory(conn));
        var currentUser = await handler.HandleAsync(new GetCurrentUserQuery(userId));

        Assert.NotNull(currentUser);
        Assert.Equal("Elena Rostova", currentUser.DisplayName);
        Assert.Equal("Super Admin", currentUser.RoleName);
        Assert.Equal("EMP-0001", currentUser.EmployeeCode);
        Assert.Equal("Chief Executive Officer", currentUser.JobTitle);
        Assert.Equal("Engineering", currentUser.DepartmentName);
        Assert.Contains("employees.view", currentUser.Permissions);
        Assert.StartsWith($"/api/employees/{empId}/avatar?v=", currentUser.AvatarUrl);
    }

    [Fact]
    public async Task ValidateWorkspaceRules_ChecksVariablesAndCompilesExpressions()
    {
        Assert.Contains(HrmsPolicyRulesService.WorkflowSchemas, s =>
            s.WorkflowName == "PayrollDeductions" &&
            s.Variables.Any(v => v.Name == "MonthlyGross"));
        Assert.Contains(HrmsPolicyRulesService.WorkflowSchemas, s =>
            s.WorkflowName == "LeaveEntitlements" &&
            s.Variables.Any(v => v.Name == "RequestedDays"));

        var handler = new ValidateWorkspaceRulesQueryHandler();

        var defaultResults = await handler.HandleAsync(
            new ValidateWorkspaceRulesQuery(HrmsPolicyRulesService.DefaultWorkflowJson));
        Assert.NotEmpty(defaultResults);
        Assert.All(defaultResults, r => Assert.True(r.IsValid));

        var invalidJson = HrmsPolicyRulesService.DefaultWorkflowJson.Replace(
            "MonthlyGross > 0",
            "UnknownField > 0");
        var invalidResults = await handler.HandleAsync(
            new ValidateWorkspaceRulesQuery(invalidJson));

        Assert.Contains(invalidResults, r =>
            r.WorkflowName == "PayrollDeductions" &&
            !r.IsValid &&
            !string.IsNullOrWhiteSpace(r.ErrorMessage));
    }

    [Fact]
    public async Task CustomPolicyRules_EnforceHooksAcrossEmployeeLeaveAndPayrollActions()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        db.Departments.Add(dept);

        const string customWorkflowJson = """
            [
              {
                "WorkflowName": "PayrollDeductions",
                "Rules": [
                  {
                    "RuleName": "MinimumPayrollFloor",
                    "ErrorMessage": "Monthly gross must be at least $5,000 for payroll processing.",
                    "RuleExpressionType": "LambdaExpression",
                    "Expression": "MonthlyGross >= 5000"
                  }
                ]
              },
              {
                "WorkflowName": "LeaveEntitlements",
                "Rules": [
                  {
                    "RuleName": "ProbationLeaveCap",
                    "ErrorMessage": "First-year staff can submit at most 2 days per leave request.",
                    "RuleExpressionType": "LambdaExpression",
                    "Expression": "TenureYears >= 1 || RequestedDays <= 2"
                  }
                ]
              },
              {
                "WorkflowName": "EmployeeOnboarding",
                "Rules": [
                  {
                    "RuleName": "MinimumEngSalary",
                    "ErrorMessage": "Engineering base salary must be at least $60,000.",
                    "RuleExpressionType": "LambdaExpression",
                    "Expression": "DepartmentCode != \"ENG\" || BaseSalary >= 60000"
                  }
                ]
              },
              {
                "WorkflowName": "LeaveApproval",
                "Rules": [
                  {
                    "RuleName": "ApprovalRequiresDecisionNote",
                    "ErrorMessage": "Approvals must include a reviewer decision note.",
                    "RuleExpressionType": "LambdaExpression",
                    "Expression": "Approve == false || HasDecisionNote == true"
                  }
                ]
              }
            ]
            """;

        db.OrganizationPolicies.Add(new OrganizationPolicy
        {
            OrganizationName = "OceanHR",
            FiscalYearLabel = "FY 2026",
            RulesWorkflowJson = customWorkflowJson,
        });
        await db.SaveChangesAsync();

        var createEmpHandler = new CreateEmployeeCommandHandler(db);
        var blockedEmpEx = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            createEmpHandler.HandleAsync(new CreateEmployeeCommand(
                "EMP-9001", "Riya", null, "Sen", "riya@oceanslate.io",
                "Engineer", "Remote", 45000m, DateOnly.FromDateTime(DateTime.UtcNow), dept.Id, null)));
        Assert.Contains("60,000", blockedEmpEx.Message);

        var empId = await createEmpHandler.HandleAsync(new CreateEmployeeCommand(
            "EMP-9001", "Riya", null, "Sen", "riya@oceanslate.io",
            "Engineer", "Remote", 72000m, DateOnly.FromDateTime(DateTime.UtcNow), dept.Id, null));

        var submitLeaveHandler = new SubmitLeaveRequestCommandHandler(db);
        var blockedLeaveEx = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            submitLeaveHandler.HandleAsync(new SubmitLeaveRequestCommand(
                empId, LeaveType.Annual, new DateOnly(2026, 12, 26), new DateOnly(2026, 12, 29), "Break")));
        Assert.Contains("at most 2 days", blockedLeaveEx.Message);

        var leaveId = await submitLeaveHandler.HandleAsync(new SubmitLeaveRequestCommand(
            empId, LeaveType.Annual, new DateOnly(2026, 12, 26), new DateOnly(2026, 12, 27), "Short break"));

        var decideHandler = new DecideLeaveRequestCommandHandler(db);
        var blockedApproveEx = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            decideHandler.HandleAsync(new DecideLeaveRequestCommand(leaveId, Approve: true, "Maya Patel", null)));
        Assert.Contains("decision note", blockedApproveEx.Message);

        var approved = await decideHandler.HandleAsync(
            new DecideLeaveRequestCommand(leaveId, Approve: true, "Maya Patel", "Verified"));
        Assert.True(approved);

        // Gross is 72000 / 12 = 6000 (>= 5000), passes; lower salary blocks payroll run:
        var lowPaid = new Employee
        {
            EmployeeCode = "EMP-9002",
            FirstName = "Tom",
            LastName = "Lee",
            FullName = "Tom Lee",
            Email = "tom@oceanslate.io",
            Role = "Intern",
            Location = "Remote",
            BaseSalary = 36000m,
            HireDate = new DateOnly(2025, 1, 1),
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Employees.Add(lowPaid);
        await db.SaveChangesAsync();

        var payrollHandler = new RunMonthlyPayrollCommandHandler(db);
        var blockedPayrollEx = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            payrollHandler.HandleAsync(new RunMonthlyPayrollCommand(2026, 11, false)));
        Assert.Contains("$5,000", blockedPayrollEx.Message);
    }

    [Fact]
    public async Task RequirePermissionAttribute_EnforcesRolesAndSelfServiceAccess()
    {
        var employeeId = Guid.NewGuid();
        var otherEmployeeId = Guid.NewGuid();
        var userId = Guid.NewGuid();

        var tokenService = new HmacAuthTokenService(new TestConfiguration());
        var token = tokenService.IssueToken(userId, "aarav.mehta", "EMPLOYEE", DateTime.UtcNow.AddHours(1));

        var currentUser = new AuthUserDto
        {
            Id = userId,
            Username = "aarav.mehta",
            Email = "aarav@oceanslate.io",
            DisplayName = "Aarav Mehta",
            IsActive = true,
            RoleName = "Employee",
            RoleCode = "EMPLOYEE",
            PermissionsJson = "[\"employees.view\",\"leaves.submit\"]",
            EmployeeId = employeeId,
        };

        var services = new ServiceCollection();
        services.AddSingleton<IAuthTokenService>(tokenService);
        services.AddScoped<ISender>(_ => new StubCurrentUserSender(currentUser));
        using var provider = services.BuildServiceProvider();

        ActionExecutingContext BuildContext(string? bearerToken, IDictionary<string, object?>? args = null)
        {
            var httpContext = new DefaultHttpContext { RequestServices = provider };
            if (!string.IsNullOrEmpty(bearerToken))
            {
                httpContext.Request.Headers.Authorization = $"Bearer {bearerToken}";
            }
            var actionContext = new ActionContext(httpContext, new RouteData(), new ActionDescriptor());
            return new ActionExecutingContext(
                actionContext,
                [],
                args ?? new Dictionary<string, object?>(),
                new object());
        }

        // 1. Missing token -> 401 AuthenticationFailedException
        var unauthFilter = new RequirePermissionAttribute("employees.view");
        await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
            unauthFilter.OnActionExecutionAsync(BuildContext(null), () => throw new InvalidOperationException()));

        // 2. Missing admin permission -> 403 ForbiddenException
        var adminFilter = new RequirePermissionAttribute("payroll.run");
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            adminFilter.OnActionExecutionAsync(BuildContext(token), () => throw new InvalidOperationException()));

        // 3. Matching permission -> allowed
        var executed = false;
        await new RequirePermissionAttribute("leaves.submit").OnActionExecutionAsync(
            BuildContext(token),
            () =>
            {
                executed = true;
                return Task.FromResult(new ActionExecutedContext(
                    new ActionContext(new DefaultHttpContext(), new RouteData(), new ActionDescriptor()),
                    [],
                    new object()));
            });
        Assert.True(executed);

        // 4. Self-service route match allowed even without employees.manage; mismatch blocked
        var selfFilter = new RequirePermissionAttribute("employees.manage") { AllowSelfRouteParam = "id" };
        var selfExecuted = false;
        await selfFilter.OnActionExecutionAsync(
            BuildContext(token, new Dictionary<string, object?> { ["id"] = employeeId }),
            () =>
            {
                selfExecuted = true;
                return Task.FromResult(new ActionExecutedContext(
                    new ActionContext(new DefaultHttpContext(), new RouteData(), new ActionDescriptor()),
                    [],
                    new object()));
            });
        Assert.True(selfExecuted);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            selfFilter.OnActionExecutionAsync(
                BuildContext(token, new Dictionary<string, object?> { ["id"] = otherEmployeeId }),
                () => throw new InvalidOperationException()));
    }

    [Fact]
    public async Task AttendanceAndTimesheetCommands_ComputeOvertimeAndUpdateEmployeeStatus()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-7001",
            FirstName = "Vikram",
            LastName = "Rao",
            FullName = "Vikram Rao",
            Email = "vikram@oceanslate.io",
            Role = "Engineer",
            Location = "Remote",
            BaseSalary = 120000m,
            HireDate = new DateOnly(2024, 1, 1),
            DepartmentId = dept.Id,
            AttendanceStatus = AttendanceStatus.Onboarding,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var logId = await new ClockInCommandHandler(db).HandleAsync(new ClockInCommand(emp.Id, "Remote", "Morning standup"));
        Assert.NotEqual(Guid.Empty, logId);
        Assert.Equal(AttendanceStatus.Remote, (await db.Employees.FirstAsync(e => e.Id == emp.Id)).AttendanceStatus);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new ClockInCommandHandler(db).HandleAsync(new ClockInCommand(emp.Id, "Office")));

        var hours = await new ClockOutCommandHandler(db).HandleAsync(new ClockOutCommand(emp.Id, "Done"));
        Assert.True(hours >= 0.25m);

        var loggedDay = new DateOnly(2026, 12, 20);
        await new LogTimesheetCommandHandler(db).HandleAsync(new LogTimesheetCommand(emp.Id, loggedDay, 9.5m, "Office", "Release day"));
        var savedShift = await db.AttendanceLogs.FirstAsync(a => a.EmployeeId == emp.Id && a.WorkDate == loggedDay);
        Assert.Equal(9.5m, savedShift.TotalHours);
        Assert.Equal(1.5m, savedShift.OvertimeHours);
    }

    [Fact]
    public async Task CompanyHolidayAndSalaryRevision_PersistAndQueryViaDapperAndEfCore()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Finance", Code = "FIN" };
        db.Departments.Add(dept);
        await db.SaveChangesAsync();

        var empId = await new CreateEmployeeCommandHandler(db).HandleAsync(new CreateEmployeeCommand(
            "EMP-8001", "Neha", null, "Kapoor", "neha@oceanslate.io",
            "Analyst", "Mumbai", 90000m, new DateOnly(2025, 2, 1), dept.Id, null));

        await new UpdateEmployeeCommandHandler(db).HandleAsync(new UpdateEmployeeCommand(
            empId, "Neha", null, "Kapoor", "Senior Analyst", "Mumbai", 105000m, dept.Id, null, AttendanceStatus.Present));

        var revisions = await db.SalaryRevisions
            .Where(r => r.EmployeeId == empId)
            .OrderBy(r => r.NewSalary)
            .ToListAsync();
        Assert.Equal(2, revisions.Count);
        Assert.Equal(90000m, revisions[0].NewSalary);
        Assert.Equal(90000m, revisions[1].PreviousSalary);
        Assert.Equal(105000m, revisions[1].NewSalary);

        var holidayId = await new CreateCompanyHolidayCommandHandler(db).HandleAsync(
            new CreateCompanyHolidayCommand("Foundation Day", new DateOnly(2026, 12, 31), "Global", false));
        Assert.NotEqual(Guid.Empty, holidayId);
        Assert.True(await new DeleteCompanyHolidayCommandHandler(db).HandleAsync(new DeleteCompanyHolidayCommand(holidayId)));

        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("CREATE TABLE CompanyHolidays (Id TEXT PRIMARY KEY, Name TEXT NOT NULL, HolidayDate TEXT NOT NULL, Region TEXT NOT NULL, IsOptional INTEGER NOT NULL);");
        await conn.ExecuteAsync("INSERT INTO CompanyHolidays (Id, Name, HolidayDate, Region, IsOptional) VALUES (@Id, @Name, @HolidayDate, @Region, 0);",
            new { Id = Guid.NewGuid(), Name = "Christmas Day", HolidayDate = "2026-12-25", Region = "Global" });
        var holidays = await new GetCompanyHolidaysQueryHandler(new SharedSqliteConnectionFactory(conn)).HandleAsync(new GetCompanyHolidaysQuery());
        Assert.Single(holidays);
        Assert.Equal("Christmas Day", holidays[0].Name);
    }

    [Fact]
    public async Task EmployeeDocumentVault_UploadsDownloadsAndDeletesSafely()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "HR", Code = "HR" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-8100",
            FirstName = "Zara",
            LastName = "Khan",
            FullName = "Zara Khan",
            Email = "zara@oceanslate.io",
            Role = "Specialist",
            Location = "Remote",
            BaseSalary = 88000m,
            HireDate = new DateOnly(2024, 5, 1),
            DepartmentId = dept.Id,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var stubStorage = new InMemoryDocumentStorage();
        using var stream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes("Offer Letter PDF bytes"));
        var expiry = new DateOnly(2027, 6, 30);
        var docId = await new UploadEmployeeDocumentCommandHandler(db, stubStorage).HandleAsync(
            new UploadEmployeeDocumentCommand(
                emp.Id, "Signed Offer Letter", "Offer Letter", "offer.pdf", "application/pdf", stream.Length, stream, "Maya Patel", expiry, "Initial onboarding contract"));

        var stored = await db.EmployeeDocuments.FirstAsync(d => d.Id == docId);
        Assert.Equal(DocumentVerificationStatus.Pending, stored.Status);
        Assert.Equal(expiry, stored.ExpiresOn);
        Assert.Equal("Initial onboarding contract", stored.Notes);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new ReviewEmployeeDocumentCommandHandler(db).HandleAsync(
                new ReviewEmployeeDocumentCommand(docId, DocumentVerificationStatus.Rejected, "Elena Rostova", null, null)));

        Assert.True(await new ReviewEmployeeDocumentCommandHandler(db).HandleAsync(
            new ReviewEmployeeDocumentCommand(docId, DocumentVerificationStatus.Rejected, "Elena Rostova", null, "Missing counter-signature")));
        Assert.Equal(DocumentVerificationStatus.Rejected, stored.Status);
        Assert.Equal("Missing counter-signature", stored.RejectionReason);

        Assert.True(await new ReviewEmployeeDocumentCommandHandler(db).HandleAsync(
            new ReviewEmployeeDocumentCommand(docId, DocumentVerificationStatus.Verified, "Maya Patel", "Verified clean copy")));
        Assert.Equal(DocumentVerificationStatus.Verified, stored.Status);
        Assert.Null(stored.RejectionReason);
        Assert.Equal("Maya Patel", stored.ReviewedBy);

        var downloaded = await new DownloadEmployeeDocumentQueryHandler(db, stubStorage).HandleAsync(
            new DownloadEmployeeDocumentQuery(emp.Id, docId));
        Assert.NotNull(downloaded);
        Assert.Equal("offer.pdf", downloaded.FileName);

        Assert.True(await new DeleteEmployeeDocumentCommandHandler(db, stubStorage).HandleAsync(
            new DeleteEmployeeDocumentCommand(emp.Id, docId)));
        Assert.Empty(db.EmployeeDocuments);
    }

    [Fact]
    public async Task GetDocumentVaultQuery_FiltersByCategoryStatusSearchAndExpiry_ViaDapper()
    {
        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY,
                EmployeeCode TEXT NOT NULL,
                FullName TEXT NOT NULL,
                Role TEXT NOT NULL,
                DepartmentId TEXT NOT NULL
            );
            CREATE TABLE EmployeeDocuments (
                Id TEXT PRIMARY KEY,
                EmployeeId TEXT NOT NULL,
                Title TEXT NOT NULL,
                Category TEXT NOT NULL,
                FileName TEXT NOT NULL,
                ContentType TEXT NOT NULL,
                SizeBytes INTEGER NOT NULL,
                BlobName TEXT NOT NULL,
                Status INTEGER NOT NULL,
                ExpiresOn TEXT NULL,
                Notes TEXT NULL,
                UploadedBy TEXT NOT NULL,
                ReviewedBy TEXT NULL,
                ReviewedAtUtc TEXT NULL,
                RejectionReason TEXT NULL,
                CreatedAtUtc TEXT NOT NULL
            );
            """);

        var deptId = Guid.NewGuid();
        var empId = Guid.NewGuid();
        var docVerifiedId = Guid.NewGuid();
        var docExpiredId = Guid.NewGuid();

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var pastDate = today.AddDays(-5).ToString("yyyy-MM-dd");
        var soonDate = today.AddDays(10).ToString("yyyy-MM-dd");

        await conn.ExecuteAsync("INSERT INTO Departments (Id, Name) VALUES (@Id, @Name);", new { Id = deptId, Name = "Engineering" });
        await conn.ExecuteAsync(
            "INSERT INTO Employees (Id, EmployeeCode, FullName, Role, DepartmentId) VALUES (@Id, @Code, @FullName, @Role, @DeptId);",
            new { Id = empId, Code = "EMP-9001", FullName = "Vikram Rao", Role = "Staff Engineer", DeptId = deptId });

        await conn.ExecuteAsync(
            """
            INSERT INTO EmployeeDocuments (Id, EmployeeId, Title, Category, FileName, ContentType, SizeBytes, BlobName, Status, ExpiresOn, Notes, UploadedBy, ReviewedBy, ReviewedAtUtc, CreatedAtUtc)
            VALUES (@Id, @EmpId, @Title, @Cat, @FileName, @Type, @Size, @Blob, @Status, @Exp, @Notes, @UpBy, @RevBy, @RevAt, @Created);
            """,
            new
            {
                Id = docVerifiedId,
                EmpId = empId,
                Title = "Work Authorization Permit",
                Cat = "Identity & Compliance",
                FileName = "work-permit.pdf",
                Type = "application/pdf",
                Size = 20480L,
                Blob = "employees/1/permit.pdf",
                Status = (int)DocumentVerificationStatus.Verified,
                Exp = soonDate,
                Notes = "Expiring renewal",
                UpBy = "Vikram Rao",
                RevBy = "Maya Patel",
                RevAt = "2026-12-20T09:00:00Z",
                Created = "2026-12-19T09:00:00Z",
            });

        await conn.ExecuteAsync(
            """
            INSERT INTO EmployeeDocuments (Id, EmployeeId, Title, Category, FileName, ContentType, SizeBytes, BlobName, Status, ExpiresOn, UploadedBy, CreatedAtUtc)
            VALUES (@Id, @EmpId, @Title, @Cat, @FileName, @Type, @Size, @Blob, @Status, @Exp, @UpBy, @Created);
            """,
            new
            {
                Id = docExpiredId,
                EmpId = empId,
                Title = "Security Training Certificate",
                Cat = "Certifications",
                FileName = "security-2025.pdf",
                Type = "application/pdf",
                Size = 10240L,
                Blob = "employees/1/sec.pdf",
                Status = (int)DocumentVerificationStatus.Pending,
                Exp = pastDate,
                UpBy = "Maya Patel",
                Created = "2026-12-10T09:00:00Z",
            });

        var factory = new SharedSqliteConnectionFactory(conn);
        var handler = new GetDocumentVaultQueryHandler(factory);

        var allDocs = await handler.HandleAsync(new GetDocumentVaultQuery());
        Assert.Equal(2, allDocs.Count);

        var expiring = await handler.HandleAsync(new GetDocumentVaultQuery(ExpiryFilter: "expiring"));
        Assert.Single(expiring);
        Assert.Equal(docVerifiedId, expiring[0].Id);
        Assert.Equal("Verified", expiring[0].Status);

        var expired = await handler.HandleAsync(new GetDocumentVaultQuery(ExpiryFilter: "expired"));
        Assert.Single(expired);
        Assert.Equal(docExpiredId, expired[0].Id);
        Assert.Equal("Pending", expired[0].Status);

        var searched = await handler.HandleAsync(new GetDocumentVaultQuery(Status: "Verified", Search: "Vikram"));
        Assert.Single(searched);
        Assert.Equal("Engineering", searched[0].DepartmentName);

        var meta = await new GetDocumentMetaQueryHandler(factory).HandleAsync(new GetDocumentMetaQuery(docVerifiedId));
        Assert.NotNull(meta);
        Assert.Equal("work-permit.pdf", meta.FileName);
    }

    [Fact]
    public async Task ChangePasswordAndLoginLockout_EnforceComplexityAuditLogsAndLockout()
    {
        await using var db = CreateInMemoryWriteDb();
        var role = new AppRole
        {
            Name = "Employee",
            Code = "EMPLOYEE",
            PermissionsJson = "[\"employees.view\",\"leaves.submit\"]",
            IsSystem = true,
        };
        var user = new UserAccount
        {
            Username = "security.tester",
            Email = "sec@oceanslate.io",
            DisplayName = "Security Tester",
            PasswordHash = PasswordHasher.Hash("InitialPass!1"),
            RoleId = role.Id,
            IsActive = true,
        };
        db.Roles.Add(role);
        db.UserAccounts.Add(user);
        await db.SaveChangesAsync();

        var tokenService = new HmacAuthTokenService(new TestConfiguration());
        var loginHandler = new LoginCommandHandler(db, tokenService);
        var changePwdHandler = new ChangePasswordCommandHandler(db);

        // Weak password must be rejected
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            changePwdHandler.HandleAsync(new ChangePasswordCommand(user.Id, "InitialPass!1", "weak")));

        // Valid password change updates hash & records Security audit entry
        Assert.True(await changePwdHandler.HandleAsync(
            new ChangePasswordCommand(user.Id, "InitialPass!1", "StrongPass!2026")));
        Assert.True(PasswordHasher.Verify("StrongPass!2026", user.PasswordHash));
        Assert.Contains(db.AuditLogs, a => a.Action == "PasswordChanged" && a.ActorUserId == user.Id);

        // 5 consecutive invalid logins trigger temporary lockout
        for (var i = 0; i < 5; i++)
        {
            await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
                loginHandler.HandleAsync(new LoginCommand("security.tester", "Wrong!999")));
        }

        Assert.Equal(5, user.FailedLoginAttempts);
        Assert.NotNull(user.LockoutUntilUtc);
        Assert.Contains(db.AuditLogs, a => a.Action == "AccountLocked" && a.Severity == "Critical");

        // Even with correct password while locked out, sign-in is blocked
        await Assert.ThrowsAsync<AuthenticationFailedException>(() =>
            loginHandler.HandleAsync(new LoginCommand("security.tester", "StrongPass!2026")));
        Assert.Contains(db.AuditLogs, a => a.Action == "LoginBlocked");
    }

    [Fact]
    public async Task RecordAuditLogAndGetSubordinates_WorkAcrossEfCoreAndDapper()
    {
        await using var db = CreateInMemoryWriteDb();
        var logId = await new RecordAuditLogCommandHandler(db).HandleAsync(
            new RecordAuditLogCommand(
                Guid.NewGuid(),
                "Elena Rostova",
                "Super Admin",
                "Policy",
                "WorkspacePolicyUpdated",
                "OrganizationPolicy",
                "OceanHR",
                "OceanHR",
                "Updated payroll rule threshold",
                "Critical",
                new { tax = 18 },
                new { tax = 20 }));
        Assert.NotEqual(Guid.Empty, logId);
        Assert.Single(db.AuditLogs);

        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE AuditLogs (
                Id TEXT PRIMARY KEY,
                ActorUserId TEXT NULL,
                ActorName TEXT NOT NULL,
                ActorRole TEXT NOT NULL,
                Category TEXT NOT NULL,
                Action TEXT NOT NULL,
                TargetType TEXT NOT NULL,
                TargetId TEXT NULL,
                TargetLabel TEXT NULL,
                Summary TEXT NOT NULL,
                Severity TEXT NOT NULL,
                BeforeJson TEXT NULL,
                AfterJson TEXT NULL,
                CreatedAtUtc TEXT NOT NULL
            );
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY,
                ManagerId TEXT NULL,
                IsActive INTEGER NOT NULL
            );
            """);

        var ceoId = Guid.NewGuid();
        var vpId = Guid.NewGuid();
        var engId = Guid.NewGuid();
        var otherId = Guid.NewGuid();

        await conn.ExecuteAsync("INSERT INTO Employees (Id, ManagerId, IsActive) VALUES (@Id, @Mgr, 1);",
            new { Id = ceoId, Mgr = (Guid?)null });
        await conn.ExecuteAsync("INSERT INTO Employees (Id, ManagerId, IsActive) VALUES (@Id, @Mgr, 1);",
            new { Id = vpId, Mgr = (Guid?)ceoId });
        await conn.ExecuteAsync("INSERT INTO Employees (Id, ManagerId, IsActive) VALUES (@Id, @Mgr, 1);",
            new { Id = engId, Mgr = (Guid?)vpId });
        await conn.ExecuteAsync("INSERT INTO Employees (Id, ManagerId, IsActive) VALUES (@Id, @Mgr, 0);",
            new { Id = otherId, Mgr = (Guid?)vpId });

        var factory = new SharedSqliteConnectionFactory(conn);
        var reports = await new GetSubordinateEmployeeIdsQueryHandler(factory).HandleAsync(
            new GetSubordinateEmployeeIdsQuery(ceoId));
        Assert.Equal(2, reports.Count);
        Assert.Contains(vpId, reports);
        Assert.Contains(engId, reports);
        Assert.DoesNotContain(otherId, reports);

        await conn.ExecuteAsync(
            """
            INSERT INTO AuditLogs (Id, ActorName, ActorRole, Category, Action, TargetType, TargetLabel, Summary, Severity, CreatedAtUtc)
            VALUES (@Id, @Actor, @Role, @Cat, @Act, @TType, @TLabel, @Summary, @Sev, @Created);
            """,
            new
            {
                Id = Guid.NewGuid(),
                Actor = "Maya Patel",
                Role = "HR Director",
                Cat = "Compensation",
                Act = "SalaryAndProfileUpdated",
                TType = "Employee",
                TLabel = "Aarav Mehta",
                Summary = "Updated base salary",
                Sev = "Warning",
                Created = "2026-12-25T10:00:00Z",
            });

        var auditRows = await new GetAuditLogsQueryHandler(factory).HandleAsync(
            new GetAuditLogsQuery(Category: "Compensation", Severity: "Warning", Search: "salary"));
        Assert.Single(auditRows);
        Assert.Equal("Maya Patel", auditRows[0].ActorName);
    }

    [Fact]
    public async Task ComplianceSweepAndNotifications_DetectAlertsDeduplicateAndQueryFeed()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var hrRole = new AppRole
        {
            Name = "HR Director",
            Code = "HR_DIRECTOR",
            PermissionsJson = "[\"employees.manage\",\"leaves.approve\"]",
        };
        var empRole = new AppRole
        {
            Name = "Employee",
            Code = "EMPLOYEE",
            PermissionsJson = "[\"employees.view\",\"leaves.submit\"]",
        };
        var hrEmp = new Employee
        {
            EmployeeCode = "EMP-7001",
            FirstName = "Maya",
            LastName = "Patel",
            FullName = "Maya Patel",
            Email = "maya.sweep@oceanslate.io",
            Role = "HR Director",
            Location = "Remote",
            BaseSalary = 120000m,
            HireDate = DateOnly.FromDateTime(DateTime.UtcNow).AddYears(-2),
            DepartmentId = dept.Id,
        };
        var staffEmp = new Employee
        {
            EmployeeCode = "EMP-7002",
            FirstName = "Rohan",
            LastName = "Verma",
            FullName = "Rohan Verma",
            Email = "rohan.sweep@oceanslate.io",
            Role = "Engineer",
            Location = "Bengaluru",
            BaseSalary = 100000m,
            HireDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-20),
            DepartmentId = dept.Id,
            ManagerId = hrEmp.Id,
        };
        var hrUser = new UserAccount
        {
            Username = "maya.sweep",
            Email = "maya.sweep@oceanslate.io",
            DisplayName = "Maya Patel",
            PasswordHash = PasswordHasher.Hash("OceanHR!2026"),
            RoleId = hrRole.Id,
            EmployeeId = hrEmp.Id,
            IsActive = true,
        };
        var staffUser = new UserAccount
        {
            Username = "rohan.sweep",
            Email = "rohan.sweep@oceanslate.io",
            DisplayName = "Rohan Verma",
            PasswordHash = PasswordHasher.Hash("OceanHR!2026"),
            RoleId = empRole.Id,
            EmployeeId = staffEmp.Id,
            IsActive = true,
        };

        db.Departments.Add(dept);
        db.Roles.AddRange(hrRole, empRole);
        db.Employees.AddRange(hrEmp, staffEmp);
        db.UserAccounts.AddRange(hrUser, staffUser);
        db.EmployeeDocuments.Add(new EmployeeDocument
        {
            EmployeeId = staffEmp.Id,
            Title = "Work Permit",
            Category = "Identity & Compliance",
            FileName = "permit.pdf",
            ContentType = "application/pdf",
            SizeBytes = 1024,
            BlobName = "employees/rohan/permit.pdf",
            UploadedBy = "Rohan Verma",
            Status = DocumentVerificationStatus.Pending,
            ExpiresOn = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(5),
        });
        db.LeaveRequests.Add(new LeaveRequest
        {
            EmployeeId = staffEmp.Id,
            LeaveType = LeaveType.Annual,
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(2),
            DaysCount = 2,
            Status = LeaveStatus.Pending,
        });
        db.OnboardingTasks.Add(new OnboardingTask
        {
            EmployeeId = staffEmp.Id,
            Title = "Security Training",
            Category = "IT",
            SortOrder = 1,
            IsCompleted = false,
        });
        await db.SaveChangesAsync();

        var sweepHandler = new RunComplianceSweepCommandHandler(db);
        var firstSweep = await sweepHandler.HandleAsync(new RunComplianceSweepCommand());
        Assert.True(firstSweep.AlertsGenerated >= 4);
        Assert.Contains(db.AuditLogs, a => a.Action == "ComplianceSweepExecuted");

        // Second sweep within same cycle must not duplicate deduped notifications
        var secondSweep = await sweepHandler.HandleAsync(new RunComplianceSweepCommand());
        Assert.Equal(0, secondSweep.AlertsGenerated);

        var rohanFirst = await db.Notifications.FirstAsync(n => n.RecipientUserId == staffUser.Id);
        Assert.True(await new MarkNotificationReadCommandHandler(db).HandleAsync(
            new MarkNotificationReadCommand(staffUser.Id, rohanFirst.Id)));
        Assert.True(rohanFirst.IsRead);

        await new MarkAllNotificationsReadCommandHandler(db).HandleAsync(
            new MarkAllNotificationsReadCommand(hrUser.Id));
        Assert.All(db.Notifications.Where(n => n.RecipientUserId == hrUser.Id), n => Assert.True(n.IsRead));

        await new DismissNotificationCommandHandler(db).HandleAsync(
            new DismissNotificationCommand(staffUser.Id, rohanFirst.Id));
        Assert.DoesNotContain(db.Notifications, n => n.Id == rohanFirst.Id);

        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Notifications (
                Id TEXT PRIMARY KEY,
                RecipientUserId TEXT NOT NULL,
                Title TEXT NOT NULL,
                Message TEXT NOT NULL,
                Category TEXT NOT NULL,
                Severity TEXT NOT NULL,
                TargetSection TEXT NULL,
                TargetEntityId TEXT NULL,
                IsRead INTEGER NOT NULL,
                ReadAtUtc TEXT NULL,
                CreatedAtUtc TEXT NOT NULL
            );
            """);

        await conn.ExecuteAsync(
            """
            INSERT INTO Notifications (Id, RecipientUserId, Title, Message, Category, Severity, TargetSection, IsRead, CreatedAtUtc)
            VALUES (@Id, @UserId, @Title, @Msg, @Cat, @Sev, @Sec, @Read, @Created);
            """,
            new
            {
                Id = Guid.NewGuid(),
                UserId = staffUser.Id,
                Title = "Document Expiring Soon",
                Msg = "Renew work permit.",
                Cat = "Compliance",
                Sev = "Warning",
                Sec = "documents",
                Read = 0,
                Created = "2026-12-25T10:00:00Z",
            });

        var feed = await new GetMyNotificationsQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetMyNotificationsQuery(staffUser.Id, UnreadOnly: true));
        Assert.Equal(1, feed.UnreadCount);
        Assert.Single(feed.Items);
        Assert.Equal("documents", feed.Items[0].TargetSection);
    }

    [Fact]
    public async Task ExpenseClaimsAndAdvancedPayroll_ApproveReimburseAndComputeOvertime()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-7501",
            FirstName = "Tara",
            LastName = "Sen",
            FullName = "Tara Sen",
            Email = "tara@oceanslate.io",
            Role = "Staff Engineer",
            Location = "Remote",
            BaseSalary = 124800m, // $60/hr exact
            HireDate = new DateOnly(2023, 1, 1),
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        db.AttendanceLogs.Add(new AttendanceLog
        {
            EmployeeId = emp.Id,
            WorkDate = new DateOnly(2026, 12, 10),
            CheckInUtc = new DateTime(2026, 12, 10, 9, 0, 0, DateTimeKind.Utc),
            CheckOutUtc = new DateTime(2026, 12, 10, 19, 0, 0, DateTimeKind.Utc),
            TotalHours = 10m,
            OvertimeHours = 2m,
            WorkMode = "Remote",
        });
        await db.SaveChangesAsync();

        var storage = new InMemoryDocumentStorage();
        using var receiptStream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes("Receipt PDF"));
        var claimId = await new SubmitExpenseClaimCommandHandler(db, storage).HandleAsync(
            new SubmitExpenseClaimCommand(
                emp.Id, "Summit Flight", "Travel", 500m, "USD", new DateOnly(2026, 12, 12),
                "Delta", "Flight ticket", "flight.pdf", "application/pdf", receiptStream.Length, receiptStream));

        await new DecideExpenseClaimCommandHandler(db).HandleAsync(
            new DecideExpenseClaimCommand(claimId, true, "Maya Patel", "Approved"));

        var generated = await new RunMonthlyPayrollCommandHandler(db).HandleAsync(
            new RunMonthlyPayrollCommand(2026, 12, true));
        Assert.Equal(1, generated);

        var pay = await db.PayrollRecords.FirstAsync(p => p.EmployeeId == emp.Id);
        // Base monthly = 10400, Overtime = 2 * 60 * 1.5 = 180 => Gross = 10580, Reimbursement = 500
        Assert.Equal(180m, pay.OvertimePay);
        Assert.Equal(500m, pay.ReimbursementPay);
        Assert.Equal(10580m, pay.GrossPay);
        var updatedClaim = await db.ExpenseClaims.FirstAsync(c => c.Id == claimId);
        Assert.Equal(ExpenseStatus.Reimbursed, updatedClaim.Status);
        Assert.Equal(pay.Id, updatedClaim.ReimbursedPayrollRecordId);
    }

    [Fact]
    public async Task RecruitmentConversionAndPerformanceCalibration_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        db.Departments.Add(dept);
        await db.SaveChangesAsync();

        var reqId = await new CreateJobRequisitionCommandHandler(db).HandleAsync(
            new CreateJobRequisitionCommand("Staff SRE", dept.Id, "Remote", "Full-Time", 1, 130000m, 160000m, "Reliability lead"));

        var candId = await new CreateCandidateCommandHandler(db, new InMemoryDocumentStorage()).HandleAsync(
            new CreateCandidateCommand(reqId, "Elena", null, "Vance", "elena.vance@example.com", null, 5, "Great SRE"));

        await new MoveCandidateStageCommandHandler(db).HandleAsync(
            new MoveCandidateStageCommand(candId, CandidateStage.Hired, 5, "Accepted"));

        var hiredEmpId = await new ConvertCandidateToEmployeeCommandHandler(db).HandleAsync(
            new ConvertCandidateToEmployeeCommand(candId, 140000m, new DateOnly(2026, 12, 15)));

        var emp = await db.Employees.FirstAsync(e => e.Id == hiredEmpId);
        Assert.Equal("Elena Vance", emp.FullName);
        Assert.Equal(140000m, emp.BaseSalary);
        Assert.Equal(4, await db.OnboardingTasks.CountAsync(t => t.EmployeeId == hiredEmpId));

        var goalId = await new CreatePerformanceGoalCommandHandler(db).HandleAsync(
            new CreatePerformanceGoalCommand(hiredEmpId, "Zero-Downtime Deploys", "FY 2026 Q4", "99.99% uptime"));
        await new UpdatePerformanceGoalCommandHandler(db).HandleAsync(
            new UpdatePerformanceGoalCommand(goalId, 100, GoalStatus.OnTrack, "Achieved"));
        Assert.Equal(GoalStatus.Completed, (await db.PerformanceGoals.FirstAsync(g => g.Id == goalId)).Status);

        var revId = await new CreatePerformanceReviewCommandHandler(db).HandleAsync(
            new CreatePerformanceReviewCommand(hiredEmpId, "FY 2026 Annual"));
        await new SubmitSelfReviewCommandHandler(db).HandleAsync(
            new SubmitSelfReviewCommand(revId, 5, "Exceeded reliability targets"));
        await new CompleteManagerReviewCommandHandler(db).HandleAsync(
            new CompleteManagerReviewCommand(revId, 5, "Outstanding impact", 10m, true, "Maya Patel"));

        Assert.Equal(154000m, (await db.Employees.FirstAsync(e => e.Id == hiredEmpId)).BaseSalary);
        Assert.Contains(db.SalaryRevisions, r => r.EmployeeId == hiredEmpId && r.NewSalary == 154000m);
    }

    [Fact]
    public async Task BulkImportEmployeesCsv_ValidatesDryRunErrorsAndCommitsBatch()
    {
        await using var db = CreateInMemoryWriteDb();
        db.Departments.Add(new Department { Name = "Engineering", Code = "ENG" });
        await db.SaveChangesAsync();

        var handler = new ImportEmployeesCsvCommandHandler(db);

        const string invalidCsv =
            "EmployeeCode,FirstName,MiddleName,LastName,Email,Role,Location,BaseSalary,HireDate,DepartmentCode\n" +
            "EMP-9101,Nikhil,,Bose,nikhil@oceanslate.io,Backend Engineer,Bengaluru,110000,2026-12-28,ENG\n" +
            "EMP-9102,Sara,,Lee,sara@oceanslate.io,Ops Lead,Remote,95000,2026-12-28,UNKNOWN\n";

        using var badStream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(invalidCsv));
        var dryRunRes = await handler.HandleAsync(new ImportEmployeesCsvCommand(badStream, DryRun: true, "Maya Patel"));
        Assert.Equal(2, dryRunRes.TotalRows);
        Assert.Equal(1, dryRunRes.ValidRows);
        Assert.Single(dryRunRes.Errors);
        Assert.Equal(0, dryRunRes.ImportedCount);
        Assert.Empty(db.Employees);

        const string validCsv =
            "EmployeeCode,FirstName,MiddleName,LastName,Email,Role,Location,BaseSalary,HireDate,DepartmentCode\n" +
            "EMP-9101,Nikhil,,Bose,nikhil@oceanslate.io,Backend Engineer,Bengaluru,110000,2026-12-28,ENG\n" +
            "EMP-9102,Sara,M,Lee,sara@oceanslate.io,Frontend Engineer,Remote,105000,2026-12-28,ENG\n";

        using var okStream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(validCsv));
        var commitRes = await handler.HandleAsync(new ImportEmployeesCsvCommand(okStream, DryRun: false, "Maya Patel"));
        Assert.Empty(commitRes.Errors);
        Assert.Equal(2, commitRes.ImportedCount);
        Assert.Equal(2, await db.Employees.CountAsync());
        Assert.Equal(8, await db.OnboardingTasks.CountAsync());
        Assert.Contains(db.AuditLogs, a => a.Action == "BulkEmployeesImported");
    }

    private sealed class InMemoryDocumentStorage : IEmployeeDocumentStorage
    {
        private readonly Dictionary<string, (byte[] Bytes, string ContentType)> _blobs = [];

        public Task UploadAsync(string blobName, Stream content, string contentType, CancellationToken cancellationToken = default)
        {
            using var ms = new MemoryStream();
            content.CopyTo(ms);
            _blobs[blobName] = (ms.ToArray(), contentType);
            return Task.CompletedTask;
        }

        public Task<DocumentBlobDownload?> OpenReadAsync(string blobName, CancellationToken cancellationToken = default)
        {
            if (!_blobs.TryGetValue(blobName, out var entry))
                return Task.FromResult<DocumentBlobDownload?>(null);
            return Task.FromResult<DocumentBlobDownload?>(new DocumentBlobDownload(new MemoryStream(entry.Bytes), entry.ContentType));
        }

        public Task DeleteIfExistsAsync(string blobName, CancellationToken cancellationToken = default)
        {
            _blobs.Remove(blobName);
            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task Assets_Lifecycle_CreateAssignReturn_AndDapperQuery()
    {
        await using var db = CreateInMemoryWriteDb();

        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-701",
            FirstName = "Maya",
            LastName = "Lin",
            FullName = "Maya Lin",
            Email = "maya.lin@oceanslate.io",
            Role = "Engineer",
            Location = "Austin",
            BaseSalary = 125000m,
            HireDate = new DateOnly(2025, 1, 10),
            DepartmentId = dept.Id,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var createHandler = new CreateAssetCommandHandler(db);
        var assetId = await createHandler.HandleAsync(new CreateAssetCommand(
            "ast-701", "ThinkPad X1", "Laptop", "SN-X1-701", new DateOnly(2025, 12, 1), new DateOnly(2028, 12, 1), null));

        var assignHandler = new AssignAssetCommandHandler(db);
        await assignHandler.HandleAsync(new AssignAssetCommand(assetId, emp.Id, "Elena Rostova", "Super Admin"));

        var afterAssign = await db.CompanyAssets.FirstAsync(a => a.Id == assetId);
        Assert.Equal("AST-701", afterAssign.AssetTag);
        Assert.Equal(AssetStatus.Assigned, afterAssign.Status);
        Assert.Equal(emp.Id, afterAssign.AssignedToEmployeeId);

        var returnHandler = new ReturnAssetCommandHandler(db);
        await returnHandler.HandleAsync(new ReturnAssetCommand(assetId, NeedsMaintenance: true, "Elena Rostova", "Super Admin"));
        var afterReturn = await db.CompanyAssets.FirstAsync(a => a.Id == assetId);
        Assert.Equal(AssetStatus.Maintenance, afterReturn.Status);
        Assert.Null(afterReturn.AssignedToEmployeeId);

        await using var sqlite = new SqliteConnection("Data Source=:memory:");
        await sqlite.OpenAsync();
        await sqlite.ExecuteAsync("""
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, FullName TEXT NOT NULL, EmployeeCode TEXT NOT NULL);
            CREATE TABLE CompanyAssets (
                Id TEXT PRIMARY KEY, AssetTag TEXT NOT NULL, Name TEXT NOT NULL, Category TEXT NOT NULL,
                SerialNumber TEXT NOT NULL, Status INTEGER NOT NULL, AssignedToEmployeeId TEXT NULL,
                AssignedAtUtc TEXT NULL, PurchaseDate TEXT NOT NULL, WarrantyExpiryDate TEXT NULL, Notes TEXT NULL
            );
            INSERT INTO Employees VALUES (@EmpId, 'Maya Lin', 'EMP-701');
            INSERT INTO CompanyAssets VALUES (@AssetId, 'AST-701', 'ThinkPad X1', 'Laptop', 'SN-X1-701', 1, @EmpId, '2026-01-01', '2025-12-01', '2028-12-01', NULL);
            """, new { EmpId = emp.Id.ToString(), AssetId = assetId.ToString() });

        var queryHandler = new GetAssetsQueryHandler(new SharedSqliteConnectionFactory(sqlite));
        var rows = await queryHandler.HandleAsync(new GetAssetsQuery(emp.Id));
        var assigned = Assert.Single(rows);
        Assert.Equal("AST-701", assigned.AssetTag);
        Assert.Equal("Assigned", assigned.Status);
        Assert.Equal("Maya Lin", assigned.AssignedToName);
    }

    [Fact]
    public async Task Helpdesk_Benefits_AndLifecycleChecklists_EndToEndHandlers()
    {
        await using var db = CreateInMemoryWriteDb();

        var dept = new Department { Name = "People", Code = "PPL" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-702",
            FirstName = "Noah",
            LastName = "Kim",
            FullName = "Noah Kim",
            Email = "noah@oceanslate.io",
            Role = "Specialist",
            Location = "Remote",
            BaseSalary = 95000m,
            HireDate = new DateOnly(2025, 6, 1),
            DepartmentId = dept.Id,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        var role = new AppRole { Name = "Employee", Code = "EMP_TEST", PermissionsJson = "[]" };
        db.Roles.Add(role);
        db.UserAccounts.Add(new UserAccount
        {
            Username = "noah.kim",
            Email = emp.Email,
            DisplayName = emp.FullName,
            PasswordHash = "hash",
            RoleId = role.Id,
            EmployeeId = emp.Id,
            IsActive = true,
        });
        await db.SaveChangesAsync();

        // Offboarding checklist generation (idempotent)
        var offboardHandler = new GenerateOffboardingChecklistCommandHandler(db);
        var addedFirst = await offboardHandler.HandleAsync(new GenerateOffboardingChecklistCommand(emp.Id));
        var addedSecond = await offboardHandler.HandleAsync(new GenerateOffboardingChecklistCommand(emp.Id));
        Assert.Equal(5, addedFirst);
        Assert.Equal(0, addedSecond);

        // Helpdesk ticket & update creates notification
        var ticketId = await new CreateHrTicketCommandHandler(db).HandleAsync(
            new CreateHrTicketCommand(emp.Id, "Tax Form Inquiry", "Payroll", TicketPriority.High, "Need W2 copy"));
        await new UpdateHrTicketCommandHandler(db).HandleAsync(
            new UpdateHrTicketCommand(ticketId, TicketStatus.Resolved, "Uploaded to Document Vault."));
        Assert.True(await db.Notifications.AnyAsync(n => n.Category == "Helpdesk"));

        // Benefits plan creation & enrollment upsert
        var planId = await new CreateBenefitPlanCommandHandler(db).HandleAsync(
            new CreateBenefitPlanCommand("vis-01", "Vision Clear", "Vision", "VSP", "Annual eye exams", 35m, 10m));
        await new EnrollBenefitCommandHandler(db).HandleAsync(
            new EnrollBenefitCommand(emp.Id, planId, CoverageTier.Family, BenefitEnrollmentStatus.Active));
        Assert.Equal(1, await db.BenefitEnrollments.CountAsync(e => e.BenefitPlanId == planId && e.Status == BenefitEnrollmentStatus.Active));

        // Dapper read queries
        await using var sqlite = new SqliteConnection("Data Source=:memory:");
        await sqlite.OpenAsync();
        await sqlite.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, FullName TEXT NOT NULL, EmployeeCode TEXT NOT NULL, DepartmentId TEXT NOT NULL);
            CREATE TABLE OnboardingTasks (
                Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, Title TEXT NOT NULL, Category TEXT NOT NULL,
                SortOrder INTEGER NOT NULL, IsCompleted INTEGER NOT NULL, CompletedAtUtc TEXT NULL, CreatedAtUtc TEXT NOT NULL
            );
            CREATE TABLE HrTickets (
                Id TEXT PRIMARY KEY, TicketNumber TEXT NOT NULL, EmployeeId TEXT NOT NULL, Title TEXT NOT NULL,
                Category TEXT NOT NULL, Priority INTEGER NOT NULL, Status INTEGER NOT NULL, Description TEXT NOT NULL,
                ResolutionNote TEXT NULL, ResolvedAtUtc TEXT NULL, CreatedAtUtc TEXT NOT NULL
            );
            CREATE TABLE BenefitPlans (
                Id TEXT PRIMARY KEY, Code TEXT NOT NULL, Name TEXT NOT NULL, Category TEXT NOT NULL,
                Provider TEXT NOT NULL, Description TEXT NOT NULL,
                EmployerMonthlyContribution REAL NOT NULL, EmployeeMonthlyContribution REAL NOT NULL, IsActive INTEGER NOT NULL
            );
            CREATE TABLE BenefitEnrollments (
                Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, BenefitPlanId TEXT NOT NULL,
                CoverageTier INTEGER NOT NULL, Status INTEGER NOT NULL, EnrolledAtUtc TEXT NOT NULL
            );
            INSERT INTO Departments VALUES (@DeptId, 'People');
            INSERT INTO Employees VALUES (@EmpId, 'Noah Kim', 'EMP-702', @DeptId);
            INSERT INTO OnboardingTasks VALUES (@TaskId, @EmpId, 'Collect company laptop', 'Offboarding', 1, 0, NULL, '2026-01-01');
            INSERT INTO HrTickets VALUES (@TicketId, 'TKT-1001', @EmpId, 'Tax Form Inquiry', 'Payroll', 2, 2, 'Need W2', 'Done', '2026-01-02', '2026-01-01');
            INSERT INTO BenefitPlans VALUES (@PlanId, 'VIS-01', 'Vision Clear', 'Vision', 'VSP', 'Eye exams', 35, 10, 1);
            INSERT INTO BenefitEnrollments VALUES (@EnrollId, @EmpId, @PlanId, 2, 0, '2026-01-01');
            """, new
        {
            DeptId = dept.Id.ToString(),
            EmpId = emp.Id.ToString(),
            TaskId = Guid.NewGuid().ToString(),
            TicketId = ticketId.ToString(),
            PlanId = planId.ToString(),
            EnrollId = Guid.NewGuid().ToString(),
        });

        var factory = new SharedSqliteConnectionFactory(sqlite);
        var lifecycleRows = await new GetLifecycleTasksQueryHandler(factory).HandleAsync(new GetLifecycleTasksQuery(emp.Id, Category: "Offboarding"));
        Assert.Single(lifecycleRows);
        var tickets = await new GetHrTicketsQueryHandler(factory).HandleAsync(new GetHrTicketsQuery(emp.Id));
        Assert.Equal("Resolved", Assert.Single(tickets).Status);
        var plans = await new GetBenefitPlansQueryHandler(factory).HandleAsync(new GetBenefitPlansQuery());
        Assert.Equal(1, Assert.Single(plans).EnrolledCount);
    }

    [Fact]
    public async Task ExecutiveAnalytics_And_OffboardingImpact_ProjectMetricsViaDapper()
    {
        await using var sqlite = new SqliteConnection("Data Source=:memory:");
        await sqlite.OpenAsync();
        var empId = Guid.NewGuid();
        var deptId = Guid.NewGuid();

        await sqlite.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY, FullName TEXT NOT NULL, DepartmentId TEXT NOT NULL,
                BaseSalary REAL NOT NULL, AttendanceStatus TEXT NOT NULL, HireDate TEXT NOT NULL, IsActive INTEGER NOT NULL
            );
            CREATE TABLE PayrollRecords (
                Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, Year INTEGER NOT NULL, Month INTEGER NOT NULL,
                GrossPay REAL NOT NULL, OvertimePay REAL NOT NULL, NetPay REAL NOT NULL
            );
            CREATE TABLE AttendanceLogs (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, TotalHours REAL NOT NULL);
            CREATE TABLE CandidateApplications (Id TEXT PRIMARY KEY, Stage INTEGER NOT NULL);
            CREATE TABLE CompanyAssets (Id TEXT PRIMARY KEY, AssignedToEmployeeId TEXT NULL, Status INTEGER NOT NULL);
            CREATE TABLE HrTickets (Id TEXT PRIMARY KEY, Status INTEGER NOT NULL);
            CREATE TABLE OnboardingTasks (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, IsCompleted INTEGER NOT NULL);
            CREATE TABLE LeaveRequests (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, Status TEXT NOT NULL);
            CREATE TABLE ExpenseClaims (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, Status INTEGER NOT NULL);

            INSERT INTO Departments VALUES (@DeptId, 'Engineering');
            INSERT INTO Employees VALUES (@EmpId, 'Aarav Mehta', @DeptId, 120000, 'Present', '2025-01-01', 1);
            INSERT INTO PayrollRecords VALUES ('p1', @EmpId, 2026, 11, 10000, 500, 7600);
            INSERT INTO PayrollRecords VALUES ('p2', @EmpId, 2026, 12, 10500, 750, 7950);
            INSERT INTO AttendanceLogs VALUES ('a1', @EmpId, 8.5);
            INSERT INTO CandidateApplications VALUES ('c1', 0), ('c2', 2);
            INSERT INTO CompanyAssets VALUES ('ast1', @EmpId, 1);
            INSERT INTO HrTickets VALUES ('t1', 0);
            INSERT INTO OnboardingTasks VALUES ('o1', @EmpId, 0);
            INSERT INTO LeaveRequests VALUES ('l1', @EmpId, 'Pending');
            INSERT INTO ExpenseClaims VALUES ('ex1', @EmpId, 0);
            """, new { DeptId = deptId.ToString(), EmpId = empId.ToString() });

        var factory = new SharedSqliteConnectionFactory(sqlite);
        var analytics = await new GetExecutiveAnalyticsQueryHandler(factory).HandleAsync(new GetExecutiveAnalyticsQuery());

        Assert.Equal(120000m, analytics.AverageBaseSalary);
        Assert.Equal(1, analytics.OpenAssetsAssigned);
        Assert.Equal(1, analytics.OpenTicketsCount);
        Assert.Equal(2, analytics.PayrollTrend.Count);
        Assert.Single(analytics.DepartmentHeatmap);
        Assert.Equal(2, analytics.HiringFunnel.Count);
        Assert.Equal(6, analytics.HeadcountSparkline.Count);

        var impact = await new GetOffboardingImpactQueryHandler(factory)
            .HandleAsync(new GetOffboardingImpactQuery([empId]));
        var item = Assert.Single(impact);
        Assert.Equal(1, item.AssignedAssetsCount);
        Assert.Equal(1, item.PendingTasksCount);
        Assert.Equal(1, item.PendingLeavesCount);
        Assert.Equal(1, item.PendingExpensesCount);
    }

    [Fact]
    public async Task Shifts_And_Training_EndToEndHandlers()
    {
        await using var db = CreateInMemoryWriteDb();

        var dept = new Department { Name = "Ops", Code = "OPS" };
        var empA = new Employee
        {
            EmployeeCode = "EMP-801",
            FirstName = "Ari",
            LastName = "Vance",
            FullName = "Ari Vance",
            Email = "ari@oceanslate.io",
            Role = "SRE",
            Location = "HQ",
            BaseSalary = 110000m,
            HireDate = new DateOnly(2025, 2, 1),
            DepartmentId = dept.Id,
        };
        var empB = new Employee
        {
            EmployeeCode = "EMP-802",
            FirstName = "Sam",
            LastName = "Lee",
            FullName = "Sam Lee",
            Email = "sam@oceanslate.io",
            Role = "SRE",
            Location = "HQ",
            BaseSalary = 110000m,
            HireDate = new DateOnly(2025, 3, 1),
            DepartmentId = dept.Id,
        };
        db.Departments.Add(dept);
        db.Employees.AddRange(empA, empB);
        await db.SaveChangesAsync();

        var shiftId = await new CreateShiftAssignmentCommandHandler(db).HandleAsync(
            new CreateShiftAssignmentCommand(empA.Id, new DateOnly(2026, 12, 28), "OnCall", "12:00", "20:00", "Remote", null));
        var swapId = await new RequestShiftSwapCommandHandler(db).HandleAsync(
            new RequestShiftSwapCommand(shiftId, empA.Id, empB.Id, "Family commitment"));
        await new DecideShiftSwapCommandHandler(db).HandleAsync(new DecideShiftSwapCommand(swapId, true, "Approved"));

        var reassigned = await db.WorkShiftAssignments.FirstAsync(s => s.Id == shiftId);
        Assert.Equal(empB.Id, reassigned.EmployeeId);

        var courseId = await new CreateTrainingCourseCommandHandler(db).HandleAsync(
            new CreateTrainingCourseCommand("sec-99", "Cloud Security", "Security", "Annual refresher", 2, true, 12));
        var enrollmentId = await new EnrollTrainingCourseCommandHandler(db).HandleAsync(
            new EnrollTrainingCourseCommand(courseId, empA.Id));
        await new CompleteTrainingEnrollmentCommandHandler(db).HandleAsync(
            new CompleteTrainingEnrollmentCommand(enrollmentId));

        var completed = await db.TrainingEnrollments.FirstAsync(e => e.Id == enrollmentId);
        Assert.Equal(TrainingStatus.Completed, completed.Status);
        Assert.Equal(100, completed.ProgressPercent);
        Assert.NotNull(completed.ExpiresOn);
    }

    [Fact]
    public async Task Letters_ProjectVerificationAndOfferData_ViaDapper()
    {
        await using var sqlite = new SqliteConnection("Data Source=:memory:");
        await sqlite.OpenAsync();
        var deptId = Guid.NewGuid();
        var empId = Guid.NewGuid();
        var reqId = Guid.NewGuid();
        var candId = Guid.NewGuid();

        await sqlite.ExecuteAsync("""
            CREATE TABLE OrganizationPolicies (Id TEXT PRIMARY KEY, OrganizationName TEXT NOT NULL);
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY, EmployeeCode TEXT NOT NULL, FullName TEXT NOT NULL, Role TEXT NOT NULL,
                DepartmentId TEXT NOT NULL, Location TEXT NOT NULL, HireDate TEXT NOT NULL, BaseSalary REAL NOT NULL, IsActive INTEGER NOT NULL
            );
            CREATE TABLE JobRequisitions (
                Id TEXT PRIMARY KEY, Title TEXT NOT NULL, DepartmentId TEXT NOT NULL,
                Location TEXT NOT NULL, EmploymentType TEXT NOT NULL, TargetSalaryMin REAL NOT NULL, TargetSalaryMax REAL NOT NULL
            );
            CREATE TABLE CandidateApplications (Id TEXT PRIMARY KEY, JobRequisitionId TEXT NOT NULL, FullName TEXT NOT NULL, Email TEXT NOT NULL);

            INSERT INTO OrganizationPolicies VALUES ('pol1', 'OceanSlate Corp');
            INSERT INTO Departments VALUES (@DeptId, 'Engineering');
            INSERT INTO Employees VALUES (@EmpId, 'EMP-900', 'Leila Gomez', 'Staff Engineer', @DeptId, 'NYC', '2024-05-01', 150000, 1);
            INSERT INTO JobRequisitions VALUES (@ReqId, 'Senior Platform Engineer', @DeptId, 'Remote', 'Full-Time', 140000, 165000);
            INSERT INTO CandidateApplications VALUES (@CandId, @ReqId, 'Devon Brooks', 'devon@example.com');
            """, new { DeptId = deptId.ToString(), EmpId = empId.ToString(), ReqId = reqId.ToString(), CandId = candId.ToString() });

        var factory = new SharedSqliteConnectionFactory(sqlite);
        var ver = await new GetEmploymentVerificationLetterQueryHandler(factory)
            .HandleAsync(new GetEmploymentVerificationLetterQuery(empId));
        Assert.Equal("OceanSlate Corp", ver.OrganizationName);
        Assert.Equal("Leila Gomez", ver.EmployeeName);
        Assert.Equal(150000m, ver.BaseSalary);

        var offer = await new GetCandidateOfferLetterQueryHandler(factory)
            .HandleAsync(new GetCandidateOfferLetterQuery(candId));
        Assert.Equal("Devon Brooks", offer.CandidateName);
        Assert.Equal("Senior Platform Engineer", offer.JobTitle);
    }

    [Fact]
    public async Task TwoFactorSetupVerifyChallenge_And_RevokeAllSessions()
    {
        await using var db = CreateInMemoryWriteDb();
        var role = new AppRole { Name = "Admin", Code = "ADMIN", PermissionsJson = "[]" };
        db.Roles.Add(role);
        var user = new UserAccount
        {
            Username = "sec.admin",
            Email = "sec.admin@oceanslate.io",
            DisplayName = "Security Admin",
            PasswordHash = PasswordHasher.Hash("StrongPass!1"),
            RoleId = role.Id,
            IsActive = true,
        };
        db.UserAccounts.Add(user);
        await db.SaveChangesAsync();

        var tokenService = new HmacAuthTokenService(new TestConfiguration());
        var setup = await new BeginTwoFactorSetupCommandHandler(db).HandleAsync(new BeginTwoFactorSetupCommand(user.Id));
        Assert.False(string.IsNullOrWhiteSpace(setup.Secret));
        Assert.Contains("otpauth://totp/", setup.OtpAuthUri);

        var validCode = TotpHelper.ComputeCode(setup.Secret);
        var recoveryCodes = await new VerifyTwoFactorSetupCommandHandler(db)
            .HandleAsync(new VerifyTwoFactorSetupCommand(user.Id, validCode));
        Assert.Equal(8, recoveryCodes.Count);

        var loginHandler = new LoginCommandHandler(db, tokenService);
        var challenge = await loginHandler.HandleAsync(new LoginCommand("sec.admin", "StrongPass!1"));
        Assert.True(challenge.RequiresTwoFactor);
        Assert.Equal(string.Empty, challenge.AccessToken);

        var completed = await loginHandler.HandleAsync(
            new LoginCommand("sec.admin", "StrongPass!1", TwoFactorCode: recoveryCodes[0], DeviceLabel: "Chrome", IpAddress: "10.0.0.1"));
        Assert.False(completed.RequiresTwoFactor);
        Assert.False(string.IsNullOrWhiteSpace(completed.AccessToken));
        Assert.NotNull(completed.SessionId);

        var claims = tokenService.ValidateToken(completed.AccessToken);
        Assert.NotNull(claims);
        Assert.Equal(completed.SessionId, claims.SessionId);

        var revokedCount = await new RevokeAllSessionsCommandHandler(db).HandleAsync(new RevokeAllSessionsCommand(user.Id));
        Assert.Equal(1, revokedCount);

        var updatedUser = await db.UserAccounts.FirstAsync(u => u.Id == user.Id);
        Assert.Equal(2, updatedUser.SessionVersion);
    }

    [Fact]
    public async Task Engagement_SurveysAndKudos_EndToEndHandlers()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Product", Code = "PRD" };
        var emp1 = new Employee
        {
            EmployeeCode = "EMP-921",
            FirstName = "Zoe",
            LastName = "Hart",
            FullName = "Zoe Hart",
            Email = "zoe@oceanslate.io",
            Role = "PM",
            Location = "NYC",
            BaseSalary = 130000m,
            HireDate = new DateOnly(2025, 1, 1),
            DepartmentId = dept.Id,
        };
        var emp2 = new Employee
        {
            EmployeeCode = "EMP-922",
            FirstName = "Leo",
            LastName = "Cruz",
            FullName = "Leo Cruz",
            Email = "leo@oceanslate.io",
            Role = "Designer",
            Location = "NYC",
            BaseSalary = 120000m,
            HireDate = new DateOnly(2025, 2, 1),
            DepartmentId = dept.Id,
        };
        db.Departments.Add(dept);
        db.Employees.AddRange(emp1, emp2);
        await db.SaveChangesAsync();

        var surveyId = await new CreatePulseSurveyCommandHandler(db).HandleAsync(
            new CreatePulseSurveyCommand("Monthly Pulse", "How was this sprint?", "Maya Patel"));
        await new SubmitPulseResponseCommandHandler(db).HandleAsync(
            new SubmitPulseResponseCommand(surveyId, emp1.Id, 5, "Smooth release!"));
        Assert.Equal(1, await db.PulseSurveyResponses.CountAsync(r => r.SurveyId == surveyId && r.Score == 5));

        var kudoId = await new SendPeerKudoCommandHandler(db).HandleAsync(
            new SendPeerKudoCommand(emp1.Id, emp2.Id, "Craftsmanship", "Clean Figma tokens!"));
        Assert.NotEqual(Guid.Empty, kudoId);
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new SendPeerKudoCommandHandler(db).HandleAsync(
                new SendPeerKudoCommand(emp1.Id, emp1.Id, "Mentor", "Self kudo")));
    }

    [Fact]
    public async Task Budgets_UpsertAndQueryDapperOverview()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Id = Guid.Parse("99999999-9999-9999-9999-999999999901"), Name = "Platform", Code = "PLT" };
        db.Departments.Add(dept);
        await db.SaveChangesAsync();

        var budgetId = await new UpsertDepartmentBudgetCommandHandler(db).HandleAsync(
            new UpsertDepartmentBudgetCommand(dept.Id, 2026, 4, 500000m, "Annual engineering envelope"));
        Assert.NotEqual(Guid.Empty, budgetId);

        var updatedId = await new UpsertDepartmentBudgetCommandHandler(db).HandleAsync(
            new UpsertDepartmentBudgetCommand(dept.Id, 2026, 5, 620000m, "Expanded Q3"));
        Assert.Equal(budgetId, updatedId);
        Assert.Equal(1, await db.DepartmentBudgets.CountAsync());

        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL, Code TEXT NOT NULL);
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, DepartmentId TEXT NOT NULL, BaseSalary REAL NOT NULL, IsActive INTEGER NOT NULL);
            CREATE TABLE JobRequisitions (Id TEXT PRIMARY KEY, DepartmentId TEXT NOT NULL, Openings INTEGER NOT NULL, Status INTEGER NOT NULL);
            CREATE TABLE PayrollRecords (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, Year INTEGER NOT NULL, GrossPay REAL NOT NULL);
            CREATE TABLE DepartmentBudgets (Id TEXT PRIMARY KEY, DepartmentId TEXT NOT NULL, FiscalYear INTEGER NOT NULL, HeadcountCap INTEGER NOT NULL, AnnualCompensationBudget REAL NOT NULL, Notes TEXT NULL);
            """);

        var deptId = dept.Id.ToString();
        var empId = Guid.NewGuid().ToString();
        await conn.ExecuteAsync("INSERT INTO Departments (Id, Name, Code) VALUES (@Id, 'Platform', 'PLT');", new { Id = deptId });
        await conn.ExecuteAsync("INSERT INTO Employees (Id, DepartmentId, BaseSalary, IsActive) VALUES (@Id, @Dept, 150000, 1);", new { Id = empId, Dept = deptId });
        await conn.ExecuteAsync("INSERT INTO JobRequisitions (Id, DepartmentId, Openings, Status) VALUES (@Id, @Dept, 2, 0);", new { Id = Guid.NewGuid().ToString(), Dept = deptId });
        await conn.ExecuteAsync("INSERT INTO PayrollRecords (Id, EmployeeId, Year, GrossPay) VALUES (@Id, @Emp, 2026, 12500);", new { Id = Guid.NewGuid().ToString(), Emp = empId });
        await conn.ExecuteAsync("INSERT INTO DepartmentBudgets (Id, DepartmentId, FiscalYear, HeadcountCap, AnnualCompensationBudget, Notes) VALUES (@Id, @Dept, 2026, 5, 600000, 'FY26');", new { Id = Guid.NewGuid().ToString(), Dept = deptId });

        var rows = await new GetDepartmentBudgetsQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetDepartmentBudgetsQuery(2026));

        var plt = Assert.Single(rows);
        Assert.Equal(5, plt.HeadcountCap);
        Assert.Equal(1, plt.ActiveHeadcount);
        Assert.Equal(2, plt.OpenRequisitions);
        Assert.Equal(150000m, plt.CommittedAnnualPayroll);
        Assert.Equal(12500m, plt.FiscalYearActualPayroll);
        Assert.Equal(450000m, plt.VarianceAmount);
        Assert.Equal(25.0m, plt.UtilizationPercent);
        Assert.Equal("On Track", plt.StatusFlag);
    }

    [Fact]
    public async Task Webhooks_CreateToggleAndDispatchTest_WritesDeliveryLog()
    {
        await using var db = CreateInMemoryWriteDb();
        var created = await new CreateWebhookSubscriptionCommandHandler(db).HandleAsync(
            new CreateWebhookSubscriptionCommand("Finance Sync", "https://example.com/webhooks/hr", "payroll.disbursed", null));
        Assert.StartsWith("whsec_", created.SecretKey);

        var log = await new SendTestWebhookCommandHandler(db, new StubWebhookDispatcher())
            .HandleAsync(new SendTestWebhookCommand(created.Id, null));
        Assert.True(log.IsSuccess);
        Assert.Equal(200, log.ResponseStatusCode);
        Assert.Equal(1, await db.WebhookDeliveryLogs.CountAsync(l => l.SubscriptionId == created.Id));

        var isActiveAfterToggle = await new ToggleWebhookSubscriptionCommandHandler(db)
            .HandleAsync(new ToggleWebhookSubscriptionCommand(created.Id, false));
        Assert.False(isActiveAfterToggle);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new SendTestWebhookCommandHandler(db, new StubWebhookDispatcher())
                .HandleAsync(new SendTestWebhookCommand(created.Id, null)));
    }

    private sealed class StubWebhookDispatcher : IWebhookDispatcher
    {
        public Task<WebhookDispatchOutcome> DispatchAsync(
            string targetUrl, string secretKey, string eventType, string payloadJson, CancellationToken cancellationToken = default)
            => Task.FromResult(new WebhookDispatchOutcome(true, 200, "OK", "deadbeef"));
    }

    [Fact]
    public async Task Projects_ResourcePool_CapacityChecksAndRelease()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Id = Guid.Parse("77777777-7777-7777-7777-777777777701"), Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            Id = Guid.Parse("77777777-7777-7777-7777-777777777702"),
            EmployeeCode = "EMP-950",
            FirstName = "Nadia",
            LastName = "Khan",
            FullName = "Nadia Khan",
            Email = "nadia@oceanslate.io",
            Role = "Backend Engineer",
            Location = "Remote",
            BaseSalary = 140000m,
            HireDate = new DateOnly(2025, 4, 1),
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var p1 = await new CreateProjectCommandHandler(db).HandleAsync(new CreateProjectCommand(
            "PRJ-501", "Payments Core", "FinCo", dept.Id, emp.Id, "Critical",
            new DateOnly(2026, 12, 1), null, 300000m, "Core ledger"));

        var alloc1 = await new AssignResourceCommandHandler(db).HandleAsync(new AssignResourceCommand(
            p1, emp.Id, "Lead Engineer", 60, "Billable", 150m, new DateOnly(2026, 12, 1), null, null));
        Assert.NotEqual(Guid.Empty, alloc1);

        // Assigning 50% on top of 60% exceeds 100% capacity
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new AssignResourceCommandHandler(db).HandleAsync(new AssignResourceCommand(
                p1, emp.Id, "Support", 50, "Billable", null, new DateOnly(2026, 12, 1), null, null)));

        // Assigning remaining 40% succeeds
        var alloc2 = await new AssignResourceCommandHandler(db).HandleAsync(new AssignResourceCommand(
            p1, emp.Id, "Architect", 40, "Internal R&D", null, new DateOnly(2026, 12, 1), null, null));
        Assert.NotEqual(Guid.Empty, alloc2);

        // Releasing frees capacity back into pool
        await new ReleaseAllocationCommandHandler(db).HandleAsync(new ReleaseAllocationCommand(alloc1));
        var remainingActive = await db.ProjectAllocations
            .Where(a => a.EmployeeId == emp.Id && a.IsActive)
            .SumAsync(a => a.AllocationPercent);
        Assert.Equal(40, remainingActive);

        // Dapper resource pool query test on SQLite
        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL, Code TEXT NOT NULL);
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, EmployeeCode TEXT NOT NULL, FullName TEXT NOT NULL, Role TEXT NOT NULL, DepartmentId TEXT NOT NULL, Location TEXT NOT NULL, AvatarBlobName TEXT NULL, IsActive INTEGER NOT NULL);
            CREATE TABLE Projects (Id TEXT PRIMARY KEY, Code TEXT NOT NULL, Name TEXT NOT NULL, ClientName TEXT NOT NULL, DepartmentId TEXT NOT NULL, LeadEmployeeId TEXT NULL, Status TEXT NOT NULL, Priority TEXT NOT NULL, StartDate TEXT NOT NULL, EndDate TEXT NULL, AllocatedBudget REAL NOT NULL, Description TEXT NOT NULL, CreatedAtUtc TEXT NOT NULL);
            CREATE TABLE ProjectAllocations (Id TEXT PRIMARY KEY, ProjectId TEXT NOT NULL, EmployeeId TEXT NOT NULL, RoleOnProject TEXT NOT NULL, AllocationPercent INTEGER NOT NULL, BillableType TEXT NOT NULL, HourlyRate REAL NULL, StartDate TEXT NOT NULL, EndDate TEXT NULL, IsActive INTEGER NOT NULL, Notes TEXT NOT NULL);
            """);

        var dId = dept.Id.ToString();
        var eId = emp.Id.ToString();
        var prjId = p1.ToString();
        await conn.ExecuteAsync("INSERT INTO Departments VALUES (@Id, 'Engineering', 'ENG');", new { Id = dId });
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-950', 'Nadia Khan', 'Backend Engineer', @D, 'Remote', NULL, 1);", new { Id = eId, D = dId });
        await conn.ExecuteAsync("INSERT INTO Projects VALUES (@Id, 'PRJ-501', 'Payments Core', 'FinCo', @D, @E, 'Active', 'Critical', '2026-12-01', NULL, 300000, 'Desc', '2026-12-01T00:00:00Z');", new { Id = prjId, D = dId, E = eId });
        await conn.ExecuteAsync("INSERT INTO ProjectAllocations VALUES (@Id, @P, @E, 'Architect', 40, 'Billable', 150, '2026-12-01', NULL, 1, '');", new { Id = Guid.NewGuid().ToString(), P = prjId, E = eId });

        var pool = await new GetResourcePoolQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetResourcePoolQuery());
        var member = Assert.Single(pool);
        Assert.Equal(40, member.AllocatedPercent);
        Assert.Equal(60, member.AvailablePercent);
        Assert.Equal("Partially Allocated", member.PoolStatus);
        Assert.Single(member.Assignments);
    }

    [Fact]
    public async Task Projects_Timesheets_SubmitApproveAndUtilizationDapper()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Delivery", Code = "DEL" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-960",
            FirstName = "Maya",
            LastName = "Rao",
            FullName = "Maya Rao",
            Email = "maya.rao@test.local",
            Role = "Principal Consultant",
            Location = "Remote",
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var projectId = await new CreateProjectCommandHandler(db).HandleAsync(new CreateProjectCommand(
            "PRJ-601", "Cloud FinOps", "GlobalBank", dept.Id, emp.Id, "High", new DateOnly(2026, 12, 1), null, 50000m, "Billing test"));

        await new AssignResourceCommandHandler(db).HandleAsync(new AssignResourceCommand(
            projectId, emp.Id, "Lead Consultant", 80, "Billable", 150m, new DateOnly(2026, 12, 1), null, null));

        // Invalid zero hours rejected
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new SubmitProjectTimesheetCommandHandler(db).HandleAsync(new SubmitProjectTimesheetCommand(
                projectId, emp.Id, new DateOnly(2026, 12, 21), 0m, 0m, null, "Empty")));

        // Submit uses active allocation rate (150/hr * 30h = 4500)
        var entryId = await new SubmitProjectTimesheetCommandHandler(db).HandleAsync(new SubmitProjectTimesheetCommand(
            projectId, emp.Id, new DateOnly(2026, 12, 21), 30m, 5m, null, "Architecture Sprint"));
        var saved = await db.ProjectTimeEntries.FirstAsync(t => t.Id == entryId);
        Assert.Equal(4500m, saved.BillableAmount);
        Assert.Equal("Submitted", saved.Status);

        var decision = await new DecideProjectTimesheetCommandHandler(db).HandleAsync(
            new DecideProjectTimesheetCommand(entryId, "Approved", emp.Id, "Ready for invoice"));
        Assert.Equal("Approved", decision);

        // Dapper utilization + timesheets queries
        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, EmployeeCode TEXT NOT NULL, FullName TEXT NOT NULL, Role TEXT NOT NULL);
            CREATE TABLE Projects (Id TEXT PRIMARY KEY, Code TEXT NOT NULL, Name TEXT NOT NULL, ClientName TEXT NOT NULL, AllocatedBudget REAL NOT NULL);
            CREATE TABLE ProjectAllocations (Id TEXT PRIMARY KEY, ProjectId TEXT NOT NULL, EmployeeId TEXT NOT NULL, RoleOnProject TEXT NOT NULL);
            CREATE TABLE ProjectTimeEntries (Id TEXT PRIMARY KEY, ProjectId TEXT NOT NULL, EmployeeId TEXT NOT NULL, WeekStartDate TEXT NOT NULL, BillableHours REAL NOT NULL, InternalHours REAL NOT NULL, HourlyRate REAL NULL, BillableAmount REAL NOT NULL, Status TEXT NOT NULL, ReviewerNotes TEXT NOT NULL, Notes TEXT NOT NULL, CreatedAtUtc TEXT NOT NULL);
            """);

        var eStr = emp.Id.ToString();
        var pStr = projectId.ToString();
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-960', 'Maya Rao', 'Principal Consultant');", new { Id = eStr });
        await conn.ExecuteAsync("INSERT INTO Projects VALUES (@Id, 'PRJ-601', 'Cloud FinOps', 'GlobalBank', 50000);", new { Id = pStr });
        await conn.ExecuteAsync("INSERT INTO ProjectAllocations VALUES (@Id, @P, @E, 'Lead Consultant');", new { Id = Guid.NewGuid().ToString(), P = pStr, E = eStr });
        await conn.ExecuteAsync("INSERT INTO ProjectTimeEntries VALUES (@Id, @P, @E, '2026-12-21', 30, 5, 150, 4500, 'Approved', 'OK', 'Sprint 1', '2026-12-22T00:00:00Z');", new { Id = entryId.ToString(), P = pStr, E = eStr });

        var factory = new SharedSqliteConnectionFactory(conn);
        var util = await new GetProjectUtilizationQueryHandler(factory).HandleAsync(new GetProjectUtilizationQuery());
        var prjUtil = Assert.Single(util);
        Assert.Equal(4500m, prjUtil.ApprovedBillingAmount);
        Assert.Equal(9.0m, prjUtil.BudgetBurnPercent);
        Assert.Equal(86, prjUtil.UtilizationPercent);

        var sheets = await new GetProjectTimesheetsQueryHandler(factory).HandleAsync(new GetProjectTimesheetsQuery());
        Assert.Single(sheets);
        Assert.Equal("Lead Consultant", sheets[0].RoleOnProject);
    }

    [Fact]
    public async Task Skills_UpsertVerifyAndBenchSmartMatchingDapper()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-970",
            FirstName = "Devon",
            LastName = "Cole",
            FullName = "Devon Cole",
            Email = "devon.cole@test.local",
            Role = "Cloud Engineer",
            Location = "Remote",
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var skillId = await new UpsertEmployeeSkillCommandHandler(db).HandleAsync(
            new UpsertEmployeeSkillCommand(emp.Id, "Kubernetes", "Cloud & DevOps", 4, 5.0m, "CKA"));
        var verified = await new VerifyEmployeeSkillCommandHandler(db).HandleAsync(
            new VerifyEmployeeSkillCommand(skillId, true, "VP Engineering"));
        Assert.True(verified);

        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, EmployeeCode TEXT NOT NULL, FullName TEXT NOT NULL, Role TEXT NOT NULL, DepartmentId TEXT NOT NULL, Location TEXT NOT NULL, IsActive INTEGER NOT NULL);
            CREATE TABLE ProjectAllocations (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, AllocationPercent INTEGER NOT NULL, IsActive INTEGER NOT NULL);
            CREATE TABLE EmployeeSkills (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, SkillName TEXT NOT NULL, Category TEXT NOT NULL, ProficiencyLevel INTEGER NOT NULL, YearsExperience REAL NOT NULL, IsVerified INTEGER NOT NULL, VerifiedBy TEXT NOT NULL, CertificationName TEXT NOT NULL);
            """);

        var dStr = dept.Id.ToString();
        var eStr = emp.Id.ToString();
        await conn.ExecuteAsync("INSERT INTO Departments VALUES (@Id, 'Engineering');", new { Id = dStr });
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-970', 'Devon Cole', 'Cloud Engineer', @D, 'Remote', 1);", new { Id = eStr, D = dStr });
        await conn.ExecuteAsync("INSERT INTO ProjectAllocations VALUES (@Id, @E, 25, 1);", new { Id = Guid.NewGuid().ToString(), E = eStr });
        await conn.ExecuteAsync("INSERT INTO EmployeeSkills VALUES (@Id, @E, 'Kubernetes', 'Cloud & DevOps', 4, 5.0, 1, 'VP Engineering', 'CKA');", new { Id = skillId.ToString(), E = eStr });

        var matches = await new GetBenchSkillMatchesQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetBenchSkillMatchesQuery("Kubernetes, React 19", 3, null, true));
        var candidate = Assert.Single(matches);
        Assert.Equal(75, candidate.AvailablePercent);
        Assert.Equal(50, candidate.MatchPercent);
        Assert.Contains("Kubernetes", candidate.MatchedSkills);
        Assert.Contains("React 19", candidate.MissingSkills);
    }

    [Fact]
    public async Task Analytics_GlobalFootprintDapper_ComputesCountryHubsAndUtcOffsets()
    {
        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Employees (
                Id TEXT PRIMARY KEY,
                Location TEXT NOT NULL,
                AttendanceStatus TEXT NOT NULL,
                IsActive INTEGER NOT NULL
            );
            """);
        await conn.ExecuteAsync("INSERT INTO Employees VALUES ('1', 'New York', 'Present', 1);");
        await conn.ExecuteAsync("INSERT INTO Employees VALUES ('2', 'London', 'Remote', 1);");
        await conn.ExecuteAsync("INSERT INTO Employees VALUES ('3', 'Bengaluru', 'Remote', 1);");

        var footprint = await new GetGlobalFootprintQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetGlobalFootprintQuery());

        Assert.Equal(3, footprint.TotalActiveEmployees);
        Assert.Equal(3, footprint.HubCount);
        Assert.Equal(3, footprint.CountryCount);
        Assert.Contains(footprint.Hubs, h => h.CountryShort == "IN" && h.UtcOffset == 5.5 && h.RemotePercent == 100);
        Assert.Contains(footprint.Hubs, h => h.CountryShort == "UK" && h.UtcOffset == 0);
        Assert.True(footprint.RecommendedOverlapHubs >= 2);
    }

    [Fact]
    public async Task Travel_PerDiemCurrencyAndAdvanceApproval_WorkAcrossEfCoreAndDapper()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Design", Code = "DES" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-980",
            FirstName = "Tara",
            LastName = "Singh",
            FullName = "Tara Singh",
            Email = "tara.singh@test.local",
            Role = "Design Lead",
            Location = "London",
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        // Exceeding 1.5x daily ceiling rejected
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new SubmitTravelRequestCommandHandler(db).HandleAsync(new SubmitTravelRequestCommand(
                emp.Id, "Too Costly", "London", new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 3), "GBP", 300m, 100m, "PRJ-101", null)));

        var travelId = await new SubmitTravelRequestCommandHandler(db).HandleAsync(new SubmitTravelRequestCommand(
            emp.Id, "Client Summit", "London", new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 4), "GBP", null, 200m, "PRJ-101", "UK workshop"));
        var saved = await db.TravelRequests.FirstAsync(t => t.Id == travelId);
        Assert.Equal(4, saved.TravelDays);
        Assert.Equal(380m, saved.PerDiemTotalLocal); // 95 GBP * 4 days

        var statusApproved = await new DecideTravelRequestCommandHandler(db).HandleAsync(
            new DecideTravelRequestCommand(travelId, "Approved", "Advance wired"));
        Assert.Equal("Approved", statusApproved);
        var updated = await db.TravelRequests.FirstAsync(t => t.Id == travelId);
        Assert.Equal(254.00m, updated.ApprovedAdvanceUsd); // 200 GBP * 1.27 USD/GBP

        var statusSettled = await new DecideTravelRequestCommandHandler(db).HandleAsync(
            new DecideTravelRequestCommand(travelId, "Settled", "Receipts reconciled"));
        Assert.Equal("Settled", statusSettled);

        // Dapper read check
        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, EmployeeCode TEXT NOT NULL, FullName TEXT NOT NULL, DepartmentId TEXT NOT NULL);
            CREATE TABLE TravelRequests (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, TripTitle TEXT NOT NULL, Destination TEXT NOT NULL, StartDate TEXT NOT NULL, EndDate TEXT NOT NULL, TravelDays INTEGER NOT NULL, Currency TEXT NOT NULL, PerDiemDailyRate REAL NOT NULL, PerDiemTotalLocal REAL NOT NULL, AdvanceRequestedLocal REAL NOT NULL, ExchangeRateToUsd REAL NOT NULL, ApprovedAdvanceUsd REAL NOT NULL, EstimatedTotalUsd REAL NOT NULL, ProjectCode TEXT NOT NULL, Status TEXT NOT NULL, Notes TEXT NOT NULL, ReviewerNotes TEXT NOT NULL, CreatedAtUtc TEXT NOT NULL);
            """);

        await conn.ExecuteAsync("INSERT INTO Departments VALUES (@Id, 'Design');", new { Id = dept.Id.ToString() });
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-980', 'Tara Singh', @D);", new { Id = emp.Id.ToString(), D = dept.Id.ToString() });
        await conn.ExecuteAsync(
            "INSERT INTO TravelRequests VALUES (@Id, @E, 'Client Summit', 'London', '2027-02-01', '2027-02-04', 4, 'GBP', 95, 380, 200, 1.27, 254, 736.60, 'PRJ-101', 'Settled', 'UK workshop', 'Reconciled', '2026-12-27T00:00:00Z');",
            new { Id = travelId.ToString(), E = emp.Id.ToString() });

        var list = await new GetTravelRequestsQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetTravelRequestsQuery(emp.Id, null, "GBP"));
        var row = Assert.Single(list);
        Assert.Equal("Settled", row.Status);
        Assert.Equal(254m, row.ApprovedAdvanceUsd);
    }

    [Fact]
    public async Task Succession_NineBoxCalibrationAndBackupGuardrail_WorkAcrossEfCoreAndDapper()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-990",
            FirstName = "Nolan",
            LastName = "Reed",
            FullName = "Nolan Reed",
            Email = "nolan.reed@test.local",
            Role = "Staff Engineer",
            Location = "San Francisco",
            DepartmentId = dept.Id,
            IsActive = true,
        };
        var backup = new Employee
        {
            EmployeeCode = "EMP-991",
            FirstName = "Sara",
            LastName = "Lin",
            FullName = "Sara Lin",
            Email = "sara.lin@test.local",
            Role = "Principal Engineer",
            Location = "New York",
            DepartmentId = dept.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.AddRange(emp, backup);
        await db.SaveChangesAsync();

        // Self-backup must be rejected
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new UpsertSuccessionPlanCommandHandler(db).HandleAsync(new UpsertSuccessionPlanCommand(
                emp.Id, "VP Engineering", 3, 3, "Ready Now", "Low", emp.Id, "Exec")));

        var planId = await new UpsertSuccessionPlanCommandHandler(db).HandleAsync(new UpsertSuccessionPlanCommand(
            emp.Id, "VP Engineering", 3, 3, "Ready Now", "Medium", backup.Id, "Board leadership"));
        Assert.NotEqual(Guid.Empty, planId);

        // Dapper read check
        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, EmployeeCode TEXT NOT NULL, FullName TEXT NOT NULL, Role TEXT NOT NULL, DepartmentId TEXT NOT NULL, IsActive INTEGER NOT NULL);
            CREATE TABLE SuccessionPlans (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, TargetRoleTitle TEXT NOT NULL, PerformanceTier INTEGER NOT NULL, PotentialTier INTEGER NOT NULL, ReadinessHorizon TEXT NOT NULL, RetentionRisk TEXT NOT NULL, BackupEmployeeId TEXT NULL, DevelopmentFocus TEXT NOT NULL);
            """);

        var dStr = dept.Id.ToString();
        await conn.ExecuteAsync("INSERT INTO Departments VALUES (@Id, 'Engineering');", new { Id = dStr });
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-990', 'Nolan Reed', 'Staff Engineer', @D, 1);", new { Id = emp.Id.ToString(), D = dStr });
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-991', 'Sara Lin', 'Principal Engineer', @D, 1);", new { Id = backup.Id.ToString(), D = dStr });
        await conn.ExecuteAsync(
            "INSERT INTO SuccessionPlans VALUES (@Id, @E, 'VP Engineering', 3, 3, 'Ready Now', 'Medium', @B, 'Board leadership');",
            new { Id = planId.ToString(), E = emp.Id.ToString(), B = backup.Id.ToString() });

        var list = await new GetSuccessionPlansQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetSuccessionPlansQuery());
        var item = Assert.Single(list);
        Assert.Equal("Consistent Star", item.BoxLabel);
        Assert.Equal("Sara Lin", item.BackupEmployeeName);
        Assert.Equal("Ready Now", item.ReadinessHorizon);
    }

    [Fact]
    public async Task Attendance_RegularizationAndCompOffCredits_UpdateLogsAndLeaveBalance()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-992",
            FirstName = "Omar",
            LastName = "Farooq",
            FullName = "Omar Farooq",
            Email = "omar.farooq@test.local",
            Role = "SRE Lead",
            Location = "Remote",
            DepartmentId = dept.Id,
            AnnualLeaveBalance = 18,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var regDate = new DateOnly(2026, 12, 22);
        var regId = await new SubmitRegularizationCommandHandler(db).HandleAsync(
            new SubmitRegularizationCommand(emp.Id, regDate, "MissedPunch", "09:00", "18:30", 9.5m, "HQ Office", "Missed out swipe"));

        var regStatus = await new DecideRegularizationCommandHandler(db).HandleAsync(
            new DecideRegularizationCommand(regId, true, "Confirmed by lead"));
        Assert.Equal("Approved", regStatus);

        var createdLog = await db.AttendanceLogs.FirstOrDefaultAsync(a => a.EmployeeId == emp.Id && a.WorkDate == regDate);
        Assert.NotNull(createdLog);
        Assert.Equal(9.5m, createdLog!.TotalHours);
        Assert.Equal(1.5m, createdLog.OvertimeHours);

        // Under 4 hours fails Comp-Off eligibility
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new SubmitCompOffCommandHandler(db).HandleAsync(new SubmitCompOffCommand(emp.Id, new DateOnly(2026, 12, 20), 2.5m, "Short check")));

        var compId = await new SubmitCompOffCommandHandler(db).HandleAsync(
            new SubmitCompOffCommand(emp.Id, new DateOnly(2026, 12, 20), 7.5m, "Weekend DB migration"));
        var compStatus = await new DecideCompOffCommandHandler(db).HandleAsync(
            new DecideCompOffCommand(compId, true, "Holiday credit approved"));
        Assert.Equal("Approved", compStatus);

        var refreshedEmp = await db.Employees.FirstAsync(e => e.Id == emp.Id);
        Assert.Equal(19, refreshedEmp.AnnualLeaveBalance);
    }

    [Fact]
    public async Task PayrollOps_TaxDeclarationsLoansEmiAndFnfSettlement()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Finance", Code = "FIN" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-993",
            FirstName = "Leah",
            LastName = "Vance",
            FullName = "Leah Vance",
            Email = "leah.vance@test.local",
            Role = "FP&A Lead",
            Location = "New York",
            DepartmentId = dept.Id,
            BaseSalary = 120000m,
            AnnualLeaveBalance = 13,
            HireDate = new DateOnly(2023, 1, 15),
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        // 1. Submit & Verify Tax Declaration
        var taxId = await new SubmitTaxDeclarationCommandHandler(db).HandleAsync(
            new SubmitTaxDeclarationCommand(emp.Id, 2026, "Old Regime (Exemptions)", 1800m, 4200m, 600m, 600m, "Tax2026.pdf"));
        Assert.Equal("Verified", await new VerifyTaxDeclarationCommandHandler(db).HandleAsync(
            new VerifyTaxDeclarationCommand(taxId, true, "OK")));

        // 2. Request & Approve Loan ($6000 / 6 mos = $1000/mo EMI)
        var loanId = await new RequestSalaryLoanCommandHandler(db).HandleAsync(
            new RequestSalaryLoanCommand(emp.Id, "Relocation Loan", 6000m, 6, "NYC relocation"));
        Assert.Equal("Active", await new DecideSalaryLoanCommandHandler(db).HandleAsync(
            new DecideSalaryLoanCommand(loanId, true, "Approved")));

        // 3. Monthly payroll automatically deducts $1000 EMI and shields verified exemptions
        var generated = await new RunMonthlyPayrollCommandHandler(db).HandleAsync(new RunMonthlyPayrollCommand(2026, 12, true));
        Assert.Equal(1, generated);

        var rec = await db.PayrollRecords.FirstAsync(p => p.EmployeeId == emp.Id && p.Year == 2026 && p.Month == 12);
        Assert.Equal(1000m, rec.LoanDeduction);
        var updatedLoan = await db.SalaryLoans.FirstAsync(l => l.Id == loanId);
        Assert.Equal(5000m, updatedLoan.RemainingBalance);
        Assert.Equal(1, updatedLoan.PaidInstallments);

        // 4. Generate & Settle Full and Final (closes remaining $5000 loan recovery)
        var fnfId = await new GenerateFinalSettlementCommandHandler(db).HandleAsync(
            new GenerateFinalSettlementCommand(emp.Id, new DateOnly(2027, 1, 15), "Voluntary Resignation", 2000m, 0m, "Smooth transition"));
        var fnf = await db.FinalSettlements.FirstAsync(f => f.Id == fnfId);
        Assert.Equal(5000m, fnf.PendingLoanRecovery);
        Assert.Equal(13, fnf.EncashedLeaveDays);

        Assert.Equal("Settled", await new UpdateFinalSettlementStatusCommandHandler(db).HandleAsync(
            new UpdateFinalSettlementStatusCommand(fnfId, "Settled")));
        var closedLoan = await db.SalaryLoans.FirstAsync(l => l.Id == loanId);
        Assert.Equal("Completed", closedLoan.Status);
        Assert.Equal(0m, closedLoan.RemainingBalance);
    }

    [Fact]
    public async Task CoachingFeedbackAndDelegation_WorkAcrossEfCoreAndDapper()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Product", Code = "PRD" };
        var mgr = new Employee
        {
            EmployeeCode = "EMP-995",
            FirstName = "Helen",
            LastName = "Yu",
            FullName = "Helen Yu",
            Email = "helen.yu@test.local",
            Role = "VP Product",
            Location = "NYC",
            DepartmentId = dept.Id,
            IsActive = true,
        };
        var emp = new Employee
        {
            EmployeeCode = "EMP-996",
            FirstName = "Rohan",
            LastName = "Dev",
            FullName = "Rohan Dev",
            Email = "rohan.dev@test.local",
            Role = "Senior PM",
            Location = "Remote",
            DepartmentId = dept.Id,
            ManagerId = mgr.Id,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.AddRange(mgr, emp);
        await db.SaveChangesAsync();

        var meetingId = await new CreateOneOnOneCommandHandler(db).HandleAsync(
            new CreateOneOnOneCommand(emp.Id, mgr.Id, new DateOnly(2026, 12, 29), "Q1 PM Growth", "Review PRD specs", 4));
        Assert.Equal("Completed", await new CompleteOneOnOneCommandHandler(db).HandleAsync(
            new CompleteOneOnOneCommand(meetingId, "Done with Q1 plan", 5)));

        // Self-360 must fail
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new SubmitFeedback360CommandHandler(db).HandleAsync(
                new SubmitFeedback360Command(emp.Id, emp.Id, "Peer", "FY26 Q4", 5, "Great", null, false)));

        var fbId = await new SubmitFeedback360CommandHandler(db).HandleAsync(
            new SubmitFeedback360Command(emp.Id, mgr.Id, "Manager", "FY26 Q4", 5, "Strong execution", "Scale mentoring", true));
        Assert.NotEqual(Guid.Empty, fbId);

        var delId = await new CreateApprovalDelegationCommandHandler(db).HandleAsync(
            new CreateApprovalDelegationCommand(mgr.Id, emp.Id, "Leave & Attendance", new DateOnly(2026, 12, 20), new DateOnly(2027, 1, 5), "Annual holiday"));
        Assert.NotEqual(Guid.Empty, delId);

        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, FullName TEXT NOT NULL);
            CREATE TABLE Feedback360Entries (Id TEXT PRIMARY KEY, SubjectEmployeeId TEXT NOT NULL, ReviewerEmployeeId TEXT NOT NULL, RelationshipType TEXT NOT NULL, CycleLabel TEXT NOT NULL, Rating INTEGER NOT NULL, Strengths TEXT NOT NULL, GrowthAreas TEXT NOT NULL, IsAnonymous INTEGER NOT NULL, CreatedAtUtc TEXT NOT NULL);
            CREATE TABLE ApprovalDelegations (Id TEXT PRIMARY KEY, DelegatorEmployeeId TEXT NOT NULL, DelegateEmployeeId TEXT NOT NULL, Scope TEXT NOT NULL, StartDate TEXT NOT NULL, EndDate TEXT NOT NULL, Reason TEXT NOT NULL, IsActive INTEGER NOT NULL);
            """);
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@M, 'Helen Yu'), (@E, 'Rohan Dev');", new { M = mgr.Id.ToString(), E = emp.Id.ToString() });
        await conn.ExecuteAsync("INSERT INTO Feedback360Entries VALUES (@Id, @S, @R, 'Manager', 'FY26 Q4', 5, 'Strong execution', 'Scale mentoring', 1, '2026-12-27T00:00:00Z');", new { Id = fbId.ToString(), S = emp.Id.ToString(), R = mgr.Id.ToString() });
        await conn.ExecuteAsync("INSERT INTO ApprovalDelegations VALUES (@Id, @D1, @D2, 'All Approvals', '2026-12-20', '2027-01-05', 'Holiday', 1);", new { Id = delId.ToString(), D1 = mgr.Id.ToString(), D2 = emp.Id.ToString() });

        var factory = new SharedSqliteConnectionFactory(conn);
        var fbList = await new GetFeedback360QueryHandler(factory).HandleAsync(new GetFeedback360Query(emp.Id));
        var fbRow = Assert.Single(fbList);
        Assert.Equal("Confidential Peer", fbRow.ReviewerEmployeeName);

        var activeDelegators = await new GetActiveDelegatorsForDelegateQueryHandler(factory)
            .HandleAsync(new GetActiveDelegatorsForDelegateQuery(emp.Id, new DateOnly(2026, 12, 27)));
        Assert.Equal(mgr.Id, Assert.Single(activeDelegators));
    }

    [Fact]
    public async Task PunchesGeoFenceShiftAllowanceAndLeaveRollover_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Operations", Code = "OPS" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-998",
            FirstName = "Kira",
            LastName = "Nox",
            FullName = "Kira Nox",
            Email = "kira.nox@test.local",
            Role = "Night Ops Lead",
            Location = "New York",
            DepartmentId = dept.Id,
            BaseSalary = 104000m,
            AnnualLeaveBalance = 16,
            HireDate = new DateOnly(2024, 1, 10),
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        db.OfficeGeoZones.Add(new OfficeGeoZone
        {
            Name = "NYC HQ Campus",
            City = "New York",
            Latitude = 40.7128,
            Longitude = -74.0060,
            RadiusMeters = 500,
        });
        db.WorkShiftAssignments.AddRange(
            new WorkShiftAssignment { EmployeeId = emp.Id, ShiftDate = new DateOnly(2026, 12, 10), ShiftType = "Night", StartTime = "22:00", EndTime = "06:00", WorkLocation = "HQ" },
            new WorkShiftAssignment { EmployeeId = emp.Id, ShiftDate = new DateOnly(2026, 12, 11), ShiftType = "OnCall", StartTime = "09:00", EndTime = "17:00", WorkLocation = "Remote" }
        );
        await db.SaveChangesAsync();

        // Inside HQ geofence succeeds
        var punchId = await new RecordAttendancePunchCommandHandler(db).HandleAsync(
            new RecordAttendancePunchCommand(emp.Id, "IN", 40.7130, -74.0058, null, "10.0.0.5", "MobileGeo"));
        var punch = await db.AttendancePunches.FirstAsync(p => p.Id == punchId);
        Assert.True(punch.IsWithinGeofence);
        Assert.Equal("NYC HQ Campus", punch.GeoZoneName);

        // Payroll includes Night ($45) + OnCall ($35) = $80 shift allowance
        await new RunMonthlyPayrollCommandHandler(db).HandleAsync(new RunMonthlyPayrollCommand(2026, 12, true));
        var payRec = await db.PayrollRecords.FirstAsync(p => p.EmployeeId == emp.Id && p.Year == 2026 && p.Month == 12);
        Assert.Equal(80m, payRec.AllowancesPay);

        // Year-end rollover caps 16 days to 10 carried + 6 encashed + 20 fresh = 30
        var rollover = await new RunLeaveYearEndRolloverCommandHandler(db).HandleAsync(
            new RunLeaveYearEndRolloverCommand(10, 20, true));
        Assert.Equal(10, rollover.TotalCarriedForwardDays);
        Assert.Equal(6, rollover.TotalEncashedDays);
        var updatedEmp = await db.Employees.FirstAsync(e => e.Id == emp.Id);
        Assert.Equal(30, updatedEmp.AnnualLeaveBalance);
    }

    [Fact]
    public async Task Recruitment_ScorecardsOffersAndBgv_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Design", Code = "DES" };
        var req = new JobRequisition { Title = "Principal Designer", DepartmentId = dept.Id, TargetSalaryMin = 130000m, TargetSalaryMax = 170000m };
        var cand = new CandidateApplication
        {
            JobRequisitionId = req.Id,
            FirstName = "Nadia",
            LastName = "Vance",
            FullName = "Nadia Vance",
            Email = "nadia.vance@test.local",
            Stage = CandidateStage.Interview,
            Rating = 3,
        };
        db.Departments.Add(dept);
        db.JobRequisitions.Add(req);
        db.CandidateApplications.Add(cand);
        await db.SaveChangesAsync();

        var scorecardId = await new CreateInterviewScorecardCommandHandler(db).HandleAsync(
            new CreateInterviewScorecardCommand(cand.Id, "Systems Deep Dive", "Priya Nair", 5, 5, 4, "Strong Hire", "Great execution"));
        Assert.NotEqual(Guid.Empty, scorecardId);
        Assert.Equal(5, (await db.CandidateApplications.FirstAsync(c => c.Id == cand.Id)).Rating);

        var offerId = await new UpsertCandidateOfferCommandHandler(db).HandleAsync(
            new UpsertCandidateOfferCommand(cand.Id, 145000m, 15000m, 10000m, new DateOnly(2027, 1, 15), true, 40, "Kit ordered"));
        var offer = await db.CandidateOfferPackages.FirstAsync(o => o.Id == offerId);
        Assert.Equal(170000m, offer.AnnualCtc);
        Assert.Equal("Sent", offer.Status);

        var status = await new RespondToCandidateOfferCommandHandler(db).HandleAsync(
            new RespondToCandidateOfferCommand(offerId, true, "Nadia Vance", "Excited to join!", 85));
        Assert.Equal("Accepted", status);
        Assert.Equal(CandidateStage.Hired, (await db.CandidateApplications.FirstAsync(c => c.Id == cand.Id)).Stage);

        var addedBgv = await new InitiateBgvPackageCommandHandler(db).HandleAsync(
            new InitiateBgvPackageCommand(cand.Id, "Checkr Enterprise"));
        Assert.Equal(4, addedBgv);

        var firstCheck = await db.CandidateBgvChecks.FirstAsync(b => b.CandidateId == cand.Id);
        Assert.Equal("Cleared", await new UpdateBgvCheckCommandHandler(db).HandleAsync(
            new UpdateBgvCheckCommand(firstCheck.Id, "Cleared", "Verified cleanly")));
    }

    [Fact]
    public async Task Performance_MeritCalibrationAndPip_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "Engineering", Code = "ENG" };
        var coach = new Employee
        {
            EmployeeCode = "EMP-991",
            FirstName = "Helen",
            LastName = "Yu",
            FullName = "Helen Yu",
            Email = "helen@test.local",
            Role = "Director",
            Location = "NYC",
            DepartmentId = dept.Id,
            BaseSalary = 180000m,
            IsActive = true,
        };
        var emp = new Employee
        {
            EmployeeCode = "EMP-992",
            FirstName = "Sam",
            LastName = "Rao",
            FullName = "Sam Rao",
            Email = "sam.rao@test.local",
            Role = "Senior Engineer",
            Location = "Remote",
            DepartmentId = dept.Id,
            BaseSalary = 100000m,
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.AddRange(coach, emp);
        await db.SaveChangesAsync();

        var meritId = await new CreateMeritNominationCommandHandler(db).HandleAsync(
            new CreateMeritNominationCommand(emp.Id, "FY 2026 Merit", 10m, 5000m, 96m, 5, "Top performer"));
        var meritStatus = await new ApplyMeritNominationCommandHandler(db).HandleAsync(
            new ApplyMeritNominationCommand(meritId, true, "Maya Patel"));
        Assert.Equal("Applied", meritStatus);
        Assert.Equal(110000m, (await db.Employees.FirstAsync(e => e.Id == emp.Id)).BaseSalary);
        Assert.Contains(db.SalaryRevisions, r => r.EmployeeId == emp.Id && r.NewSalary == 110000m);

        var pipId = await new CreatePipPlanCommandHandler(db).HandleAsync(
            new CreatePipPlanCommand(emp.Id, coach.Id, "Reliability SLA Plan", 60, new DateOnly(2026, 12, 1), "Hit 99.9% SLO"));
        var pipStatus = await new UpdatePipPlanCommandHandler(db).HandleAsync(
            new UpdatePipPlanCommand(pipId, 100, "Completed", "All SLO milestones exceeded"));
        Assert.Equal("Completed", pipStatus);
        Assert.NotNull((await db.PerformanceImprovementPlans.FirstAsync(p => p.Id == pipId)).CompletedAtUtc);
    }

    [Fact]
    public async Task Organization_LegalEntitiesJobHistoryAndContractors_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var eng = new Department { Name = "Engineering", Code = "ENG" };
        var plat = new Department { Name = "Platform", Code = "PLT" };
        db.Departments.AddRange(eng, plat);
        var emp = new Employee
        {
            EmployeeCode = "EMP-993",
            FirstName = "Devon",
            LastName = "Cole",
            FullName = "Devon Cole",
            Email = "devon.cole@test.local",
            Role = "Software Engineer",
            Location = "Austin",
            DepartmentId = eng.Id,
            BaseSalary = 120000m,
            IsActive = true,
        };
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var entityId = await new CreateLegalEntityCommandHandler(db).HandleAsync(
            new CreateLegalEntityCommand("ENT-CA", "OceanSlate Canada Inc.", "Canada", "CAD", "CC-320", "CA-BN-99201"));
        Assert.NotEqual(Guid.Empty, entityId);

        var jobChangeId = await new RecordEmployeeJobChangeCommandHandler(db).HandleAsync(
            new RecordEmployeeJobChangeCommand(
                emp.Id, "Promotion", "Staff Platform Engineer", plat.Id, "Toronto", "CC-320",
                new DateOnly(2026, 12, 27), "Platform expansion promotion", "Maya Patel"));
        Assert.NotEqual(Guid.Empty, jobChangeId);
        var promoted = await db.Employees.FirstAsync(e => e.Id == emp.Id);
        Assert.Equal("Staff Platform Engineer", promoted.Role);
        Assert.Equal(plat.Id, promoted.DepartmentId);

        var contractorId = await new CreateContingentContractorCommandHandler(db).HandleAsync(
            new CreateContingentContractorCommand(
                "CTR-501", "Alex Vance", "GuildOps", "alex@vendor.io", "SRE Consultant",
                plat.Id, 160m, "Hourly", new DateOnly(2026, 12, 1), new DateOnly(2027, 1, 10)));
        var extStatus = await new UpdateContractorStatusCommandHandler(db).HandleAsync(
            new UpdateContractorStatusCommand(contractorId, "Active", ExtendDays: 90));
        Assert.Equal("Active", extStatus);
    }

    [Fact]
    public async Task Intranet_SocialFeedWikiAndESign_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Name = "People", Code = "PPL" };
        var emp = new Employee
        {
            EmployeeCode = "EMP-994",
            FirstName = "Tara",
            LastName = "Sen",
            FullName = "Tara Sen",
            Email = "tara.sen@test.local",
            Role = "HRBP",
            Location = "NYC",
            DepartmentId = dept.Id,
            HireDate = new DateOnly(2023, 6, 1),
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();

        var reactId = await new AddSocialReactionCommandHandler(db).HandleAsync(
            new AddSocialReactionCommand(emp.Id, "Milestone", $"milestone:{emp.Id}", "Celebrate", "Happy workiversary!"));
        Assert.NotEqual(Guid.Empty, reactId);

        var articleId = await new CreateHrWikiArticleCommandHandler(db).HandleAsync(
            new CreateHrWikiArticleCommand("Parental Leave Guide", "Leave & Time Off", "16 weeks paid leave", "Full coverage details.", "Maya Patel"));
        Assert.Equal(1, await new VoteWikiHelpfulCommandHandler(db).HandleAsync(new VoteWikiHelpfulCommand(articleId)));

        var packetId = await new CreateDocumentESignPacketCommandHandler(db).HandleAsync(
            new CreateDocumentESignPacketCommand(emp.Id, "2027 Security Policy", "Policy Agreement", "Due Q1"));
        var signStatus = await new SignDocumentPacketCommandHandler(db).HandleAsync(
            new SignDocumentPacketCommand(packetId, true, "Tara Sen"));
        Assert.Equal("Signed", signStatus);
    }

    [Fact]
    public async Task FlightRisk_PredictiveScoringAndRetentionInterventions_WorkEndToEnd()
    {
        await using var db = CreateInMemoryWriteDb();
        var dept = new Department { Id = Guid.Parse("88888888-8888-8888-8888-888888888801"), Name = "Engineering", Code = "ENG" };
        var empRisk = new Employee
        {
            Id = Guid.Parse("88888888-8888-8888-8888-888888888802"),
            EmployeeCode = "EMP-995",
            FirstName = "Vikram",
            LastName = "Rao",
            FullName = "Vikram Rao",
            Email = "vikram@test.local",
            Role = "Principal Engineer",
            Location = "NYC",
            DepartmentId = dept.Id,
            BaseSalary = 120000m,
            HireDate = DateOnly.FromDateTime(DateTime.UtcNow).AddMonths(-26),
            IsActive = true,
        };
        db.Departments.Add(dept);
        db.Employees.Add(empRisk);
        await db.SaveChangesAsync();

        var intId = await new CreateAttritionInterventionCommandHandler(db).HandleAsync(
            new CreateAttritionInterventionCommand(
                empRisk.Id, 76, "Critical", "Stay Interview", "Maya Patel",
                DateOnly.FromDateTime(DateTime.UtcNow).AddDays(5), "Discuss career mobility"));
        Assert.NotEqual(Guid.Empty, intId);

        var updatedStatus = await new UpdateAttritionInterventionStatusCommandHandler(db).HandleAsync(
            new UpdateAttritionInterventionStatusCommand(intId, "Retained", "Agreed on Staff track & raise"));
        Assert.Equal("Retained", updatedStatus);

        await using var conn = new SqliteConnection("Data Source=:memory:");
        await conn.OpenAsync();
        await conn.ExecuteAsync("""
            CREATE TABLE Departments (Id TEXT PRIMARY KEY, Name TEXT NOT NULL);
            CREATE TABLE Employees (Id TEXT PRIMARY KEY, EmployeeCode TEXT NOT NULL, FullName TEXT NOT NULL, Role TEXT NOT NULL, DepartmentId TEXT NOT NULL, BaseSalary REAL NOT NULL, HireDate TEXT NOT NULL, IsActive INTEGER NOT NULL);
            CREATE TABLE SalaryRevisions (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, EffectiveDate TEXT NOT NULL, PreviousSalary REAL NOT NULL, NewSalary REAL NOT NULL);
            CREATE TABLE AttendanceLogs (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, WorkDate TEXT NOT NULL, OvertimeHours REAL NOT NULL);
            CREATE TABLE SuccessionPlans (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, RetentionRisk TEXT NOT NULL);
            CREATE TABLE PerformanceReviews (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, ManagerRating INTEGER NULL, SelfRating INTEGER NULL);
            CREATE TABLE PerformanceImprovementPlans (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, Status TEXT NOT NULL);
            CREATE TABLE OneOnOneMeetings (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, MeetingDate TEXT NOT NULL, MoodRating INTEGER NOT NULL);
            CREATE TABLE ProjectAllocations (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, AllocationPercent INTEGER NOT NULL, IsActive INTEGER NOT NULL);
            CREATE TABLE AttritionInterventions (Id TEXT PRIMARY KEY, EmployeeId TEXT NOT NULL, ActionType TEXT NOT NULL, Notes TEXT NOT NULL, Status TEXT NOT NULL, CreatedAtUtc TEXT NOT NULL);
            """);

        var empRiskIdStr = empRisk.Id.ToString();
        var empHealthyIdStr = Guid.NewGuid().ToString();
        var deptIdStr = dept.Id.ToString();
        var oldHire = DateTime.UtcNow.AddMonths(-26).ToString("yyyy-MM-dd");
        var recentHire = DateTime.UtcNow.AddMonths(-4).ToString("yyyy-MM-dd");
        var recentWork = DateTime.UtcNow.AddDays(-5).ToString("yyyy-MM-dd");
        var recentRev = DateTime.UtcNow.AddMonths(-2).ToString("yyyy-MM-dd");

        await conn.ExecuteAsync("INSERT INTO Departments VALUES (@Id, 'Engineering');", new { Id = deptIdStr });
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-995', 'Vikram Rao', 'Principal Engineer', @D, 120000, @H, 1);", new { Id = empRiskIdStr, D = deptIdStr, H = oldHire });
        await conn.ExecuteAsync("INSERT INTO Employees VALUES (@Id, 'EMP-996', 'Lina Cho', 'Product Engineer', @D, 150000, @H, 1);", new { Id = empHealthyIdStr, D = deptIdStr, H = recentHire });
        await conn.ExecuteAsync("INSERT INTO AttendanceLogs VALUES ('a1', @Id, @W, 24);", new { Id = empRiskIdStr, W = recentWork });
        await conn.ExecuteAsync("INSERT INTO SuccessionPlans VALUES ('s1', @Id, 'High');", new { Id = empRiskIdStr });
        await conn.ExecuteAsync("INSERT INTO SalaryRevisions VALUES ('r1', @Id, @D, 130000, 150000);", new { Id = empHealthyIdStr, D = recentRev });
        await conn.ExecuteAsync("INSERT INTO OneOnOneMeetings VALUES ('m1', @Id, @W, 5);", new { Id = empHealthyIdStr, W = recentWork });

        var report = await new GetFlightRiskReportQueryHandler(new SharedSqliteConnectionFactory(conn))
            .HandleAsync(new GetFlightRiskReportQuery());

        Assert.Equal(2, report.TotalEvaluated);
        var highest = report.Employees[0];
        var lowest = report.Employees[1];
        Assert.Equal("Vikram Rao", highest.EmployeeName);
        Assert.True(highest.RiskScore >= 70);
        Assert.Equal("Critical", highest.RiskTier);
        Assert.True(lowest.RiskScore < highest.RiskScore);
    }

    [Fact]
    public async Task MultiTenancy_IsolationProvisioningAndSwitch_WorkEndToEnd()
    {
        var dbName = $"hrms-mt-{Guid.NewGuid()}";
        var dbOptions = new DbContextOptionsBuilder<HrmsWriteDbContext>().UseInMemoryDatabase(dbName).Options;
        var tenantCtx = new TenantContext();
        await using var sysDb = new HrmsWriteDbContext(dbOptions, tenantCtx);

        var acmeId = await new ProvisionTenantCommandHandler(sysDb, tenantCtx).HandleAsync(
            new ProvisionTenantCommand(
                "Acme Corp", "acme", "acme.io", "Enterprise", 150,
                ["Core HR", "Payroll"], "Jane Doe", "jane.doe", "jane@acme.io", "AcmePass!1"));

        var globexId = await new ProvisionTenantCommandHandler(sysDb, tenantCtx).HandleAsync(
            new ProvisionTenantCommand(
                "Globex Inc", "globex", "globex.io", "Growth", 50,
                ["Core HR"], "Hank Scorpio", "hank.s", "hank@globex.io", "Globex!12"));

        Assert.NotEqual(acmeId, globexId);

        // Tenant-scoped DbContext for "acme" sees ONLY "acme" rows
        var acmeCtx = new TenantContext();
        acmeCtx.SetTenant(acmeId, "acme");
        await using var acmeDb = new HrmsWriteDbContext(dbOptions, acmeCtx);
        var acmeEmployees = await acmeDb.Employees.ToListAsync();
        var acmeSingle = Assert.Single(acmeEmployees);
        Assert.Equal("Jane Doe", acmeSingle.FullName);

        // Token & login issued for "acme" includes TenantId and IsPlatformAdmin = false
        var tokenService = new HmacAuthTokenService(new TestConfiguration());
        var loginRes = await new LoginCommandHandler(sysDb, tokenService, new TenantContext())
            .HandleAsync(new LoginCommand("jane.doe", "AcmePass!1", WorkspaceSlug: "acme"));
        Assert.NotNull(loginRes.User);
        Assert.Equal("acme", loginRes.User.TenantSlug);
        Assert.False(loginRes.User.IsPlatformAdmin);
        var claims = tokenService.ValidateToken(loginRes.AccessToken);
        Assert.NotNull(claims);
        Assert.Equal(acmeId, claims.TenantId);

        // Suspending "acme" blocks subsequent sign-ins
        await new UpdateTenantCommandHandler(sysDb, new TenantContext())
            .HandleAsync(new UpdateTenantCommand(acmeId, Status: "Suspended"));
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new LoginCommandHandler(sysDb, tokenService, new TenantContext())
                .HandleAsync(new LoginCommand("jane.doe", "AcmePass!1", WorkspaceSlug: "acme")));

        // Platform impersonation on active "globex" issues valid scoped session + audit trail + EnabledModules
        var imp = await new ImpersonateTenantCommandHandler(sysDb, tokenService, new TenantContext())
            .HandleAsync(new ImpersonateTenantCommand(globexId, "Nadia Vance"));
        Assert.Equal("globex", imp.User?.TenantSlug);
        Assert.Equal("Hank Scorpio", imp.User?.DisplayName);
        Assert.Equal(["Core HR"], imp.User?.EnabledModules);
        Assert.Contains(sysDb.AuditLogs.IgnoreQueryFilters(), a => a.TenantId == globexId && a.Action == "PlatformImpersonationStarted");

        // Seat limit enforcement prevents onboarding beyond Tenant.MaxEmployees
        await new UpdateTenantCommandHandler(sysDb, new TenantContext())
            .HandleAsync(new UpdateTenantCommand(globexId, MaxEmployees: 1));
        var globexCtx = new TenantContext();
        globexCtx.SetTenant(globexId, "globex");
        await using var globexDb = new HrmsWriteDbContext(dbOptions, globexCtx);
        var globexDept = await globexDb.Departments.FirstAsync();
        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            new CreateEmployeeCommandHandler(globexDb, globexCtx).HandleAsync(
                new CreateEmployeeCommand(
                    "GLX-999", "Over", null, "Quota", "over@globex.io",
                    "Engineer", "Lair", 90000m, new DateOnly(2026, 2, 1), globexDept.Id, null)));
    }

    private sealed class StubCurrentUserSender(AuthUserDto user) : ISender
    {
        public Task<TResult> SendAsync<TResult>(ICommand<TResult> command, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();

        public Task<TResult> QueryAsync<TResult>(IQuery<TResult> query, CancellationToken cancellationToken = default)
        {
            if (query is GetCurrentUserQuery)
            {
                return Task.FromResult((TResult)(object)user);
            }
            if (query is ValidateSessionQuery)
            {
                return Task.FromResult((TResult)(object)true);
            }
            throw new NotSupportedException();
        }
    }

    private sealed class TestConfiguration : IConfiguration
    {
        public string? this[string key]
        {
            get => key == "Auth:SigningKey" ? "TestSigningKey-OceanHR-UnitTests-2026" : null;
            set { }
        }
        public IEnumerable<IConfigurationSection> GetChildren() => [];
        public IChangeToken GetReloadToken() => new CancellationChangeToken(CancellationToken.None);
        public IConfigurationSection GetSection(string key) => throw new NotSupportedException();
    }

    private sealed class SharedSqliteConnectionFactory(SqliteConnection shared) : IDbConnectionFactory
    {
        public IDbConnection CreateConnection() => new NonDisposingConnection(shared);
    }

    private sealed class GuidTypeHandler : SqlMapper.TypeHandler<Guid>
    {
        public override void SetValue(IDbDataParameter parameter, Guid value)
        {
            parameter.DbType = DbType.String;
            parameter.Value = value.ToString();
        }

        public override Guid Parse(object value) => Guid.Parse(value.ToString()!);
    }

    private sealed class NonDisposingConnection(IDbConnection inner) : IDbConnection
    {
        [AllowNull]
        public string ConnectionString { get => inner.ConnectionString; set => inner.ConnectionString = value!; }
        public int ConnectionTimeout => inner.ConnectionTimeout;
        public string Database => inner.Database;
        public ConnectionState State => inner.State;
        public IDbTransaction BeginTransaction() => inner.BeginTransaction();
        public IDbTransaction BeginTransaction(IsolationLevel il) => inner.BeginTransaction(il);
        public void ChangeDatabase(string databaseName) => inner.ChangeDatabase(databaseName);
        public void Close() { }
        public IDbCommand CreateCommand() => inner.CreateCommand();
        public void Open() { if (inner.State != ConnectionState.Open) inner.Open(); }
        public void Dispose() { }
    }
}
