using System.Text.Json;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Features.Security;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Infrastructure.Persistence;

public static class DatabaseInitializer
{
    public static async Task EnsureSeededAsync(HrmsWriteDbContext db, CancellationToken ct = default)
    {
        await db.Database.EnsureCreatedAsync(ct);

        if (db.Database.IsSqlServer())
        {
            await db.Database.ExecuteSqlRawAsync("""
                EXEC sys.sp_set_session_context @key = N'BypassRls', @value = 1;

                IF OBJECT_ID(N'sec.TenantIsolationPolicy', N'SP') IS NOT NULL
                BEGIN
                    DROP SECURITY POLICY sec.TenantIsolationPolicy;
                END;

                IF OBJECT_ID(N'dbo.Tenants', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.Tenants (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Slug nvarchar(64) NOT NULL,
                        Name nvarchar(160) NOT NULL,
                        PrimaryDomain nvarchar(120) NULL,
                        PlanTier nvarchar(40) NOT NULL,
                        MaxEmployees int NOT NULL,
                        Status nvarchar(32) NOT NULL,
                        EnabledModulesJson nvarchar(max) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                    CREATE UNIQUE INDEX IX_Tenants_Slug ON dbo.Tenants(Slug);
                END;

                IF OBJECT_ID(N'dbo.OrganizationPolicies', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.OrganizationPolicies (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        OrganizationName nvarchar(120) NOT NULL,
                        FiscalYearLabel nvarchar(32) NOT NULL,
                        AnnualLeaveQuota int NOT NULL,
                        SickLeaveQuota int NOT NULL,
                        IncomeTaxRatePercent decimal(5,2) NOT NULL,
                        BenefitRatePercent decimal(5,2) NOT NULL,
                        PrimaryOperatorEmployeeId uniqueidentifier NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_OrganizationPolicies_Employees_PrimaryOperatorEmployeeId
                            FOREIGN KEY (PrimaryOperatorEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE SET NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.OnboardingTasks', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.OnboardingTasks (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        Title nvarchar(160) NOT NULL,
                        Category nvarchar(64) NOT NULL,
                        SortOrder int NOT NULL,
                        IsCompleted bit NOT NULL,
                        CompletedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_OnboardingTasks_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF COL_LENGTH(N'dbo.Employees', N'FirstName') IS NULL
                BEGIN
                    ALTER TABLE dbo.Employees
                    ADD FirstName nvarchar(80) NOT NULL CONSTRAINT DF_Employees_FirstName DEFAULT N'',
                        MiddleName nvarchar(80) NULL,
                        LastName nvarchar(80) NOT NULL CONSTRAINT DF_Employees_LastName DEFAULT N'';
                END;

                IF COL_LENGTH(N'dbo.OrganizationPolicies', N'RulesWorkflowJson') IS NULL
                BEGIN
                    ALTER TABLE dbo.OrganizationPolicies
                    ADD RulesWorkflowJson nvarchar(max) NOT NULL CONSTRAINT DF_OrganizationPolicies_RulesWorkflowJson DEFAULT N'';
                END;

                IF COL_LENGTH(N'dbo.Employees', N'AvatarBlobName') IS NULL
                BEGIN
                    ALTER TABLE dbo.Employees
                    ADD AvatarBlobName nvarchar(260) NULL,
                        AvatarContentType nvarchar(100) NULL,
                        AvatarUpdatedAtUtc datetime2 NULL;
                END;

                IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.Roles (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Name nvarchar(100) NOT NULL,
                        Code nvarchar(64) NOT NULL,
                        Description nvarchar(400) NULL,
                        PermissionsJson nvarchar(max) NOT NULL,
                        IsSystem bit NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                    CREATE UNIQUE INDEX IX_Roles_Code ON dbo.Roles(Code);
                END;

                IF OBJECT_ID(N'dbo.UserAccounts', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.UserAccounts (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Username nvarchar(80) NOT NULL,
                        Email nvarchar(200) NOT NULL,
                        DisplayName nvarchar(160) NOT NULL,
                        PasswordHash nvarchar(512) NOT NULL,
                        IsActive bit NOT NULL,
                        LastLoginAtUtc datetime2 NULL,
                        RoleId uniqueidentifier NOT NULL,
                        EmployeeId uniqueidentifier NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_UserAccounts_Roles_RoleId
                            FOREIGN KEY (RoleId) REFERENCES dbo.Roles(Id) ON DELETE NO ACTION,
                        CONSTRAINT FK_UserAccounts_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE SET NULL
                    );
                    CREATE UNIQUE INDEX IX_UserAccounts_Username ON dbo.UserAccounts(Username);
                    CREATE UNIQUE INDEX IX_UserAccounts_Email ON dbo.UserAccounts(Email);
                END;

                IF OBJECT_ID(N'dbo.AttendanceLogs', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.AttendanceLogs (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        WorkDate date NOT NULL,
                        CheckInUtc datetime2 NOT NULL,
                        CheckOutUtc datetime2 NULL,
                        TotalHours decimal(5,2) NOT NULL,
                        OvertimeHours decimal(5,2) NOT NULL,
                        WorkMode nvarchar(32) NOT NULL,
                        Notes nvarchar(400) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_AttendanceLogs_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                    CREATE UNIQUE INDEX IX_AttendanceLogs_EmployeeId_WorkDate ON dbo.AttendanceLogs(EmployeeId, WorkDate);
                END;

                IF OBJECT_ID(N'dbo.CompanyHolidays', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.CompanyHolidays (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Name nvarchar(140) NOT NULL,
                        HolidayDate date NOT NULL,
                        Region nvarchar(80) NOT NULL,
                        IsOptional bit NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.EmployeeDocuments', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.EmployeeDocuments (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        Title nvarchar(160) NOT NULL,
                        Category nvarchar(64) NOT NULL,
                        FileName nvarchar(260) NOT NULL,
                        ContentType nvarchar(120) NOT NULL,
                        SizeBytes bigint NOT NULL,
                        BlobName nvarchar(260) NOT NULL,
                        UploadedBy nvarchar(160) NOT NULL,
                        Status int NOT NULL CONSTRAINT DF_EmployeeDocuments_Status DEFAULT 0,
                        ExpiresOn date NULL,
                        Notes nvarchar(500) NULL,
                        ReviewedBy nvarchar(160) NULL,
                        ReviewedAtUtc datetime2 NULL,
                        RejectionReason nvarchar(500) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_EmployeeDocuments_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF COL_LENGTH(N'dbo.EmployeeDocuments', N'Status') IS NULL
                BEGIN
                    ALTER TABLE dbo.EmployeeDocuments
                    ADD Status int NOT NULL CONSTRAINT DF_EmployeeDocuments_Status DEFAULT 0,
                        ExpiresOn date NULL,
                        Notes nvarchar(500) NULL,
                        ReviewedBy nvarchar(160) NULL,
                        ReviewedAtUtc datetime2 NULL,
                        RejectionReason nvarchar(500) NULL;
                END;

                IF OBJECT_ID(N'dbo.SalaryRevisions', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.SalaryRevisions (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        PreviousSalary decimal(18,2) NOT NULL,
                        NewSalary decimal(18,2) NOT NULL,
                        EffectiveDate date NOT NULL,
                        Reason nvarchar(300) NOT NULL,
                        ChangedBy nvarchar(160) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_SalaryRevisions_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.AuditLogs', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.AuditLogs (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        ActorUserId uniqueidentifier NULL,
                        ActorName nvarchar(160) NOT NULL,
                        ActorRole nvarchar(100) NOT NULL,
                        Category nvarchar(64) NOT NULL,
                        Action nvarchar(80) NOT NULL,
                        TargetType nvarchar(80) NOT NULL,
                        TargetId nvarchar(120) NULL,
                        TargetLabel nvarchar(200) NULL,
                        Summary nvarchar(500) NOT NULL,
                        Severity nvarchar(24) NOT NULL,
                        BeforeJson nvarchar(max) NULL,
                        AfterJson nvarchar(max) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                    CREATE INDEX IX_AuditLogs_CreatedAtUtc ON dbo.AuditLogs(CreatedAtUtc DESC);
                    CREATE INDEX IX_AuditLogs_Category ON dbo.AuditLogs(Category);
                END;

                IF OBJECT_ID(N'dbo.Notifications', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.Notifications (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        RecipientUserId uniqueidentifier NOT NULL,
                        Title nvarchar(160) NOT NULL,
                        Message nvarchar(500) NOT NULL,
                        Category nvarchar(48) NOT NULL,
                        Severity nvarchar(24) NOT NULL,
                        TargetSection nvarchar(48) NULL,
                        TargetEntityId nvarchar(120) NULL,
                        DedupeKey nvarchar(160) NULL,
                        IsRead bit NOT NULL,
                        ReadAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                    CREATE INDEX IX_Notifications_Recipient_Read_Created
                        ON dbo.Notifications(RecipientUserId, IsRead, CreatedAtUtc DESC);
                END;

                IF OBJECT_ID(N'dbo.ExpenseClaims', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ExpenseClaims (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        Title nvarchar(160) NOT NULL,
                        Category nvarchar(64) NOT NULL,
                        Amount decimal(18,2) NOT NULL,
                        Currency nvarchar(12) NOT NULL,
                        ExpenseDate date NOT NULL,
                        Merchant nvarchar(160) NULL,
                        Notes nvarchar(500) NULL,
                        ReceiptBlobName nvarchar(260) NULL,
                        ReceiptFileName nvarchar(260) NULL,
                        ReceiptContentType nvarchar(120) NULL,
                        Status int NOT NULL CONSTRAINT DF_ExpenseClaims_Status DEFAULT 0,
                        ReviewedBy nvarchar(160) NULL,
                        ReviewedAtUtc datetime2 NULL,
                        DecisionNote nvarchar(500) NULL,
                        ReimbursedPayrollRecordId uniqueidentifier NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_ExpenseClaims_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF COL_LENGTH(N'dbo.PayrollRecords', N'OvertimePay') IS NULL
                BEGIN
                    ALTER TABLE dbo.PayrollRecords
                    ADD OvertimePay decimal(18,2) NOT NULL CONSTRAINT DF_PayrollRecords_OvertimePay DEFAULT 0,
                        ReimbursementPay decimal(18,2) NOT NULL CONSTRAINT DF_PayrollRecords_ReimbursementPay DEFAULT 0,
                        AllowancesPay decimal(18,2) NOT NULL CONSTRAINT DF_PayrollRecords_AllowancesPay DEFAULT 0;
                END;

                IF OBJECT_ID(N'dbo.JobRequisitions', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.JobRequisitions (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Title nvarchar(160) NOT NULL,
                        DepartmentId uniqueidentifier NOT NULL,
                        Location nvarchar(100) NOT NULL,
                        EmploymentType nvarchar(48) NOT NULL,
                        Openings int NOT NULL,
                        TargetSalaryMin decimal(18,2) NOT NULL,
                        TargetSalaryMax decimal(18,2) NOT NULL,
                        Status int NOT NULL CONSTRAINT DF_JobRequisitions_Status DEFAULT 0,
                        Description nvarchar(600) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_JobRequisitions_Departments_DepartmentId
                            FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(Id)
                    );
                END;

                IF OBJECT_ID(N'dbo.CandidateApplications', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.CandidateApplications (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        JobRequisitionId uniqueidentifier NOT NULL,
                        FirstName nvarchar(80) NOT NULL,
                        MiddleName nvarchar(80) NULL,
                        LastName nvarchar(80) NOT NULL,
                        FullName nvarchar(200) NOT NULL,
                        Email nvarchar(200) NOT NULL,
                        Phone nvarchar(48) NULL,
                        Stage int NOT NULL CONSTRAINT DF_CandidateApplications_Stage DEFAULT 0,
                        Rating int NOT NULL CONSTRAINT DF_CandidateApplications_Rating DEFAULT 4,
                        Notes nvarchar(500) NULL,
                        ResumeBlobName nvarchar(260) NULL,
                        ResumeFileName nvarchar(260) NULL,
                        ResumeContentType nvarchar(120) NULL,
                        ConvertedEmployeeId uniqueidentifier NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_CandidateApplications_JobRequisitions_JobRequisitionId
                            FOREIGN KEY (JobRequisitionId) REFERENCES dbo.JobRequisitions(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.PerformanceGoals', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.PerformanceGoals (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        Title nvarchar(180) NOT NULL,
                        CycleLabel nvarchar(48) NOT NULL,
                        MetricTarget nvarchar(240) NOT NULL,
                        ProgressPercent int NOT NULL,
                        Status int NOT NULL CONSTRAINT DF_PerformanceGoals_Status DEFAULT 0,
                        OwnerNote nvarchar(500) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_PerformanceGoals_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.PerformanceReviews', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.PerformanceReviews (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        ReviewerEmployeeId uniqueidentifier NULL,
                        CycleLabel nvarchar(48) NOT NULL,
                        SelfRating int NULL,
                        ManagerRating int NULL,
                        SelfSummary nvarchar(1000) NULL,
                        ManagerFeedback nvarchar(1000) NULL,
                        Status int NOT NULL CONSTRAINT DF_PerformanceReviews_Status DEFAULT 0,
                        ProposedSalaryIncreasePercent decimal(5,2) NULL,
                        SubmittedAtUtc datetime2 NULL,
                        CompletedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_PerformanceReviews_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF COL_LENGTH(N'dbo.UserAccounts', N'FailedLoginAttempts') IS NULL
                BEGIN
                    ALTER TABLE dbo.UserAccounts
                    ADD FailedLoginAttempts int NOT NULL CONSTRAINT DF_UserAccounts_FailedLoginAttempts DEFAULT 0,
                        LockoutUntilUtc datetime2 NULL;
                END;

                IF OBJECT_ID(N'dbo.CompanyAssets', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.CompanyAssets (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        AssetTag nvarchar(40) NOT NULL UNIQUE,
                        Name nvarchar(160) NOT NULL,
                        Category nvarchar(48) NOT NULL,
                        SerialNumber nvarchar(100) NOT NULL,
                        Status int NOT NULL CONSTRAINT DF_CompanyAssets_Status DEFAULT 0,
                        AssignedToEmployeeId uniqueidentifier NULL,
                        AssignedAtUtc datetime2 NULL,
                        PurchaseDate date NOT NULL,
                        WarrantyExpiryDate date NULL,
                        Notes nvarchar(500) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_CompanyAssets_Employees_AssignedToEmployeeId
                            FOREIGN KEY (AssignedToEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE SET NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.HrTickets', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.HrTickets (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        TicketNumber nvarchar(32) NOT NULL UNIQUE,
                        EmployeeId uniqueidentifier NOT NULL,
                        Title nvarchar(180) NOT NULL,
                        Category nvarchar(64) NOT NULL,
                        Priority int NOT NULL CONSTRAINT DF_HrTickets_Priority DEFAULT 1,
                        Status int NOT NULL CONSTRAINT DF_HrTickets_Status DEFAULT 0,
                        Description nvarchar(1500) NOT NULL,
                        ResolutionNote nvarchar(1000) NULL,
                        ResolvedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_HrTickets_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.CompanyAnnouncements', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.CompanyAnnouncements (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Title nvarchar(180) NOT NULL,
                        Body nvarchar(2000) NOT NULL,
                        Category nvarchar(48) NOT NULL,
                        IsPinned bit NOT NULL CONSTRAINT DF_CompanyAnnouncements_IsPinned DEFAULT 0,
                        PublishedByName nvarchar(160) NOT NULL,
                        PublishedAtUtc datetime2 NOT NULL,
                        ExpiresOn date NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.BenefitPlans', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.BenefitPlans (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Code nvarchar(32) NOT NULL UNIQUE,
                        Name nvarchar(160) NOT NULL,
                        Category nvarchar(48) NOT NULL,
                        Provider nvarchar(120) NOT NULL,
                        Description nvarchar(600) NOT NULL,
                        EmployerMonthlyContribution decimal(18,2) NOT NULL,
                        EmployeeMonthlyContribution decimal(18,2) NOT NULL,
                        IsActive bit NOT NULL CONSTRAINT DF_BenefitPlans_IsActive DEFAULT 1,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.BenefitEnrollments', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.BenefitEnrollments (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        BenefitPlanId uniqueidentifier NOT NULL,
                        CoverageTier int NOT NULL CONSTRAINT DF_BenefitEnrollments_CoverageTier DEFAULT 0,
                        Status int NOT NULL CONSTRAINT DF_BenefitEnrollments_Status DEFAULT 0,
                        EnrolledAtUtc datetime2 NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_BenefitEnrollments_Employee_Plan UNIQUE (EmployeeId, BenefitPlanId),
                        CONSTRAINT FK_BenefitEnrollments_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_BenefitEnrollments_BenefitPlans_BenefitPlanId
                            FOREIGN KEY (BenefitPlanId) REFERENCES dbo.BenefitPlans(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.WorkShiftAssignments', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.WorkShiftAssignments (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        ShiftDate date NOT NULL,
                        ShiftType nvarchar(32) NOT NULL,
                        StartTime nvarchar(12) NOT NULL,
                        EndTime nvarchar(12) NOT NULL,
                        WorkLocation nvarchar(120) NOT NULL,
                        Notes nvarchar(400) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_WorkShiftAssignments_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.ShiftSwapRequests', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ShiftSwapRequests (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        ShiftAssignmentId uniqueidentifier NOT NULL,
                        RequestedByEmployeeId uniqueidentifier NOT NULL,
                        TargetEmployeeId uniqueidentifier NOT NULL,
                        Reason nvarchar(500) NOT NULL,
                        Status int NOT NULL CONSTRAINT DF_ShiftSwapRequests_Status DEFAULT 0,
                        DecisionNote nvarchar(500) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_ShiftSwapRequests_ShiftAssignment
                            FOREIGN KEY (ShiftAssignmentId) REFERENCES dbo.WorkShiftAssignments(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_ShiftSwapRequests_ReqEmp
                            FOREIGN KEY (RequestedByEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION,
                        CONSTRAINT FK_ShiftSwapRequests_TargetEmp
                            FOREIGN KEY (TargetEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.TrainingCourses', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.TrainingCourses (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Code nvarchar(32) NOT NULL UNIQUE,
                        Title nvarchar(180) NOT NULL,
                        Category nvarchar(48) NOT NULL,
                        Description nvarchar(600) NOT NULL,
                        DurationHours int NOT NULL,
                        IsMandatory bit NOT NULL CONSTRAINT DF_TrainingCourses_IsMandatory DEFAULT 0,
                        ValidityMonths int NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.TrainingEnrollments', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.TrainingEnrollments (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        CourseId uniqueidentifier NOT NULL,
                        EmployeeId uniqueidentifier NOT NULL,
                        Status int NOT NULL CONSTRAINT DF_TrainingEnrollments_Status DEFAULT 0,
                        ProgressPercent int NOT NULL CONSTRAINT DF_TrainingEnrollments_Progress DEFAULT 0,
                        CompletedAtUtc datetime2 NULL,
                        ExpiresOn date NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_TrainingEnrollments_Course_Employee UNIQUE (CourseId, EmployeeId),
                        CONSTRAINT FK_TrainingEnrollments_Courses_CourseId
                            FOREIGN KEY (CourseId) REFERENCES dbo.TrainingCourses(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_TrainingEnrollments_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF COL_LENGTH(N'dbo.UserAccounts', N'TwoFactorEnabled') IS NULL
                BEGIN
                    ALTER TABLE dbo.UserAccounts
                    ADD TwoFactorEnabled bit NOT NULL CONSTRAINT DF_UserAccounts_TwoFactorEnabled DEFAULT 0,
                        TwoFactorSecret nvarchar(128) NULL,
                        TwoFactorRecoveryCodesJson nvarchar(max) NULL,
                        SessionVersion int NOT NULL CONSTRAINT DF_UserAccounts_SessionVersion DEFAULT 1;
                END;

                IF OBJECT_ID(N'dbo.UserSessions', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.UserSessions (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        UserAccountId uniqueidentifier NOT NULL,
                        DeviceLabel nvarchar(160) NOT NULL,
                        IpAddress nvarchar(64) NOT NULL,
                        ExpiresAtUtc datetime2 NOT NULL,
                        LastSeenAtUtc datetime2 NOT NULL,
                        IsRevoked bit NOT NULL CONSTRAINT DF_UserSessions_IsRevoked DEFAULT 0,
                        RevokedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_UserSessions_UserAccounts_UserAccountId
                            FOREIGN KEY (UserAccountId) REFERENCES dbo.UserAccounts(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.PulseSurveys', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.PulseSurveys (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Title nvarchar(160) NOT NULL,
                        Question nvarchar(500) NOT NULL,
                        IsActive bit NOT NULL CONSTRAINT DF_PulseSurveys_IsActive DEFAULT 1,
                        CreatedByName nvarchar(160) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.PulseSurveyResponses', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.PulseSurveyResponses (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        SurveyId uniqueidentifier NOT NULL,
                        EmployeeId uniqueidentifier NOT NULL,
                        Score int NOT NULL,
                        Comment nvarchar(800) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_PulseSurveyResponses_Survey_Emp UNIQUE (SurveyId, EmployeeId),
                        CONSTRAINT FK_PulseSurveyResponses_Surveys_SurveyId
                            FOREIGN KEY (SurveyId) REFERENCES dbo.PulseSurveys(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_PulseSurveyResponses_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.PeerKudos', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.PeerKudos (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        FromEmployeeId uniqueidentifier NOT NULL,
                        ToEmployeeId uniqueidentifier NOT NULL,
                        BadgeCategory nvarchar(48) NOT NULL,
                        Message nvarchar(600) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_PeerKudos_FromEmp
                            FOREIGN KEY (FromEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION,
                        CONSTRAINT FK_PeerKudos_ToEmp
                            FOREIGN KEY (ToEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.DepartmentBudgets', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.DepartmentBudgets (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        DepartmentId uniqueidentifier NOT NULL,
                        FiscalYear int NOT NULL,
                        HeadcountCap int NOT NULL,
                        AnnualCompensationBudget decimal(18,2) NOT NULL,
                        Notes nvarchar(500) NOT NULL CONSTRAINT DF_DepartmentBudgets_Notes DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_DepartmentBudgets_Dept_Year UNIQUE (DepartmentId, FiscalYear),
                        CONSTRAINT FK_DepartmentBudgets_Departments_DepartmentId
                            FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.WebhookSubscriptions', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.WebhookSubscriptions (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Name nvarchar(120) NOT NULL,
                        TargetUrl nvarchar(500) NOT NULL,
                        EventType nvarchar(80) NOT NULL,
                        SecretKey nvarchar(160) NOT NULL,
                        IsActive bit NOT NULL CONSTRAINT DF_WebhookSubscriptions_IsActive DEFAULT 1,
                        LastTriggeredAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.WebhookDeliveryLogs', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.WebhookDeliveryLogs (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        SubscriptionId uniqueidentifier NOT NULL,
                        EventType nvarchar(80) NOT NULL,
                        PayloadJson nvarchar(max) NOT NULL,
                        ResponseStatusCode int NULL,
                        IsSuccess bit NOT NULL,
                        ResponseSummary nvarchar(400) NOT NULL,
                        DeliveredAtUtc datetime2 NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_WebhookDeliveryLogs_Subs_SubscriptionId
                            FOREIGN KEY (SubscriptionId) REFERENCES dbo.WebhookSubscriptions(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.Projects', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.Projects (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Code nvarchar(32) NOT NULL,
                        Name nvarchar(160) NOT NULL,
                        ClientName nvarchar(120) NOT NULL,
                        DepartmentId uniqueidentifier NOT NULL,
                        LeadEmployeeId uniqueidentifier NULL,
                        Status nvarchar(32) NOT NULL,
                        Priority nvarchar(32) NOT NULL,
                        StartDate date NOT NULL,
                        EndDate date NULL,
                        AllocatedBudget decimal(18,2) NOT NULL CONSTRAINT DF_Projects_Budget DEFAULT 0,
                        Description nvarchar(600) NOT NULL CONSTRAINT DF_Projects_Desc DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_Projects_Code UNIQUE (Code),
                        CONSTRAINT FK_Projects_Departments_DepartmentId
                            FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(Id) ON DELETE NO ACTION,
                        CONSTRAINT FK_Projects_Employees_LeadEmployeeId
                            FOREIGN KEY (LeadEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.ProjectAllocations', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ProjectAllocations (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        ProjectId uniqueidentifier NOT NULL,
                        EmployeeId uniqueidentifier NOT NULL,
                        RoleOnProject nvarchar(120) NOT NULL,
                        AllocationPercent int NOT NULL,
                        BillableType nvarchar(32) NOT NULL,
                        HourlyRate decimal(10,2) NULL,
                        StartDate date NOT NULL,
                        EndDate date NULL,
                        IsActive bit NOT NULL CONSTRAINT DF_ProjectAllocations_IsActive DEFAULT 1,
                        Notes nvarchar(400) NOT NULL CONSTRAINT DF_ProjectAllocations_Notes DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_ProjectAllocations_Projects_ProjectId
                            FOREIGN KEY (ProjectId) REFERENCES dbo.Projects(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_ProjectAllocations_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.ProjectTimeEntries', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ProjectTimeEntries (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        ProjectId uniqueidentifier NOT NULL,
                        EmployeeId uniqueidentifier NOT NULL,
                        WeekStartDate date NOT NULL,
                        BillableHours decimal(6,2) NOT NULL,
                        InternalHours decimal(6,2) NOT NULL,
                        HourlyRate decimal(10,2) NULL,
                        BillableAmount decimal(18,2) NOT NULL,
                        Status nvarchar(24) NOT NULL,
                        ReviewedByEmployeeId uniqueidentifier NULL,
                        ReviewerNotes nvarchar(300) NOT NULL CONSTRAINT DF_ProjectTimeEntries_ReviewerNotes DEFAULT N'',
                        Notes nvarchar(400) NOT NULL CONSTRAINT DF_ProjectTimeEntries_Notes DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_ProjectTimeEntries_Projects_ProjectId
                            FOREIGN KEY (ProjectId) REFERENCES dbo.Projects(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_ProjectTimeEntries_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.EmployeeSkills', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.EmployeeSkills (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        SkillName nvarchar(80) NOT NULL,
                        Category nvarchar(48) NOT NULL,
                        ProficiencyLevel int NOT NULL,
                        YearsExperience decimal(5,1) NOT NULL,
                        IsVerified bit NOT NULL CONSTRAINT DF_EmployeeSkills_IsVerified DEFAULT 0,
                        VerifiedBy nvarchar(120) NOT NULL CONSTRAINT DF_EmployeeSkills_VerifiedBy DEFAULT N'',
                        CertificationName nvarchar(140) NOT NULL CONSTRAINT DF_EmployeeSkills_Cert DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_EmployeeSkills_EmpSkill UNIQUE (EmployeeId, SkillName),
                        CONSTRAINT FK_EmployeeSkills_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.TravelRequests', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.TravelRequests (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        TripTitle nvarchar(160) NOT NULL,
                        Destination nvarchar(140) NOT NULL,
                        StartDate date NOT NULL,
                        EndDate date NOT NULL,
                        TravelDays int NOT NULL,
                        Currency nvarchar(12) NOT NULL,
                        PerDiemDailyRate decimal(12,2) NOT NULL,
                        PerDiemTotalLocal decimal(18,2) NOT NULL,
                        AdvanceRequestedLocal decimal(18,2) NOT NULL,
                        ExchangeRateToUsd decimal(12,6) NOT NULL,
                        ApprovedAdvanceUsd decimal(18,2) NOT NULL,
                        EstimatedTotalUsd decimal(18,2) NOT NULL,
                        ProjectCode nvarchar(32) NOT NULL CONSTRAINT DF_TravelRequests_ProjectCode DEFAULT N'',
                        Status nvarchar(24) NOT NULL,
                        Notes nvarchar(400) NOT NULL CONSTRAINT DF_TravelRequests_Notes DEFAULT N'',
                        ReviewerNotes nvarchar(300) NOT NULL CONSTRAINT DF_TravelRequests_ReviewerNotes DEFAULT N'',
                        DecidedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_TravelRequests_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.SuccessionPlans', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.SuccessionPlans (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        TargetRoleTitle nvarchar(140) NOT NULL,
                        PerformanceTier int NOT NULL,
                        PotentialTier int NOT NULL,
                        ReadinessHorizon nvarchar(32) NOT NULL,
                        RetentionRisk nvarchar(16) NOT NULL,
                        BackupEmployeeId uniqueidentifier NULL,
                        DevelopmentFocus nvarchar(400) NOT NULL CONSTRAINT DF_SuccessionPlans_Focus DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_SuccessionPlans_Employee UNIQUE (EmployeeId),
                        CONSTRAINT FK_SuccessionPlans_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_SuccessionPlans_Backup_EmployeeId
                            FOREIGN KEY (BackupEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF COL_LENGTH(N'dbo.AttendanceLogs', N'LocationLabel') IS NULL
                    ALTER TABLE dbo.AttendanceLogs ADD LocationLabel nvarchar(120) NOT NULL CONSTRAINT DF_AttendanceLogs_LocationLabel DEFAULT N'HQ / Web';
                IF COL_LENGTH(N'dbo.AttendanceLogs', N'ClientIp') IS NULL
                    ALTER TABLE dbo.AttendanceLogs ADD ClientIp nvarchar(64) NOT NULL CONSTRAINT DF_AttendanceLogs_ClientIp DEFAULT N'';
                IF COL_LENGTH(N'dbo.AttendanceLogs', N'GeoVerified') IS NULL
                    ALTER TABLE dbo.AttendanceLogs ADD GeoVerified bit NOT NULL CONSTRAINT DF_AttendanceLogs_GeoVerified DEFAULT 1;

                IF OBJECT_ID(N'dbo.AttendanceRegularizations', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.AttendanceRegularizations (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        WorkDate date NOT NULL,
                        RequestType nvarchar(32) NOT NULL,
                        RequestedCheckIn nvarchar(12) NOT NULL,
                        RequestedCheckOut nvarchar(12) NOT NULL,
                        RequestedHours decimal(5,2) NOT NULL,
                        LocationLabel nvarchar(120) NOT NULL CONSTRAINT DF_AttReg_Loc DEFAULT N'HQ Office',
                        Reason nvarchar(400) NOT NULL,
                        Status nvarchar(24) NOT NULL,
                        ReviewerNotes nvarchar(300) NOT NULL CONSTRAINT DF_AttReg_Notes DEFAULT N'',
                        DecidedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_AttendanceRegularizations_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.CompOffCredits', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.CompOffCredits (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        WorkedDate date NOT NULL,
                        HoursWorked decimal(5,2) NOT NULL,
                        DaysCredited int NOT NULL,
                        Reason nvarchar(400) NOT NULL,
                        Status nvarchar(24) NOT NULL,
                        ExpiresOn date NOT NULL,
                        ReviewerNotes nvarchar(300) NOT NULL CONSTRAINT DF_CompOff_Notes DEFAULT N'',
                        DecidedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_CompOffCredits_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF COL_LENGTH(N'dbo.PayrollRecords', N'LoanDeduction') IS NULL
                    ALTER TABLE dbo.PayrollRecords ADD LoanDeduction decimal(18,2) NOT NULL CONSTRAINT DF_PayrollRecords_LoanDeduction DEFAULT 0;

                IF OBJECT_ID(N'dbo.TaxDeclarations', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.TaxDeclarations (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        FiscalYear int NOT NULL,
                        TaxRegime nvarchar(64) NOT NULL,
                        Section80CAmount decimal(18,2) NOT NULL,
                        HraRentAnnual decimal(18,2) NOT NULL,
                        MedicalInsuranceAmount decimal(18,2) NOT NULL,
                        NpsAndOtherAmount decimal(18,2) NOT NULL,
                        TotalDeclaredExemption decimal(18,2) NOT NULL,
                        ProofReference nvarchar(200) NOT NULL CONSTRAINT DF_TaxDec_Proof DEFAULT N'',
                        Status nvarchar(24) NOT NULL,
                        ReviewerNotes nvarchar(300) NOT NULL CONSTRAINT DF_TaxDec_Notes DEFAULT N'',
                        ReviewedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT UQ_TaxDeclarations_EmpYear UNIQUE (EmployeeId, FiscalYear),
                        CONSTRAINT FK_TaxDeclarations_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.SalaryLoans', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.SalaryLoans (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        LoanType nvarchar(64) NOT NULL,
                        PrincipalAmount decimal(18,2) NOT NULL,
                        TenureMonths int NOT NULL,
                        MonthlyEmi decimal(18,2) NOT NULL,
                        RemainingBalance decimal(18,2) NOT NULL,
                        PaidInstallments int NOT NULL,
                        Reason nvarchar(300) NOT NULL,
                        Status nvarchar(24) NOT NULL,
                        DisbursedDate date NULL,
                        ReviewerNotes nvarchar(300) NOT NULL CONSTRAINT DF_Loans_Notes DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_SalaryLoans_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.FinalSettlements', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.FinalSettlements (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        LastWorkingDate date NOT NULL,
                        Reason nvarchar(200) NOT NULL,
                        ProRatedSalary decimal(18,2) NOT NULL,
                        EncashedLeaveDays int NOT NULL,
                        LeaveEncashmentAmount decimal(18,2) NOT NULL,
                        BonusOrGratuity decimal(18,2) NOT NULL,
                        PendingLoanRecovery decimal(18,2) NOT NULL,
                        NoticePeriodRecovery decimal(18,2) NOT NULL,
                        NetSettlementAmount decimal(18,2) NOT NULL,
                        Status nvarchar(24) NOT NULL,
                        Notes nvarchar(400) NOT NULL CONSTRAINT DF_Fnf_Notes DEFAULT N'',
                        SettledAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_FinalSettlements_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.OneOnOneMeetings', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.OneOnOneMeetings (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        ManagerEmployeeId uniqueidentifier NOT NULL,
                        MeetingDate date NOT NULL,
                        Agenda nvarchar(300) NOT NULL,
                        ActionItems nvarchar(500) NOT NULL CONSTRAINT DF_1on1_Actions DEFAULT N'',
                        MoodRating int NOT NULL,
                        Status nvarchar(24) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_OneOnOneMeetings_Emp_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_OneOnOneMeetings_Mgr_ManagerId
                            FOREIGN KEY (ManagerEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.Feedback360Entries', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.Feedback360Entries (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        SubjectEmployeeId uniqueidentifier NOT NULL,
                        ReviewerEmployeeId uniqueidentifier NOT NULL,
                        RelationshipType nvarchar(32) NOT NULL,
                        CycleLabel nvarchar(64) NOT NULL,
                        Rating int NOT NULL,
                        Strengths nvarchar(500) NOT NULL,
                        GrowthAreas nvarchar(500) NOT NULL CONSTRAINT DF_Fb360_Growth DEFAULT N'',
                        IsAnonymous bit NOT NULL CONSTRAINT DF_Fb360_Anon DEFAULT 0,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_Feedback360_Subject_EmployeeId
                            FOREIGN KEY (SubjectEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_Feedback360_Reviewer_EmployeeId
                            FOREIGN KEY (ReviewerEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.ApprovalDelegations', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ApprovalDelegations (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        DelegatorEmployeeId uniqueidentifier NOT NULL,
                        DelegateEmployeeId uniqueidentifier NOT NULL,
                        Scope nvarchar(48) NOT NULL,
                        StartDate date NOT NULL,
                        EndDate date NOT NULL,
                        Reason nvarchar(300) NOT NULL CONSTRAINT DF_Deleg_Reason DEFAULT N'',
                        IsActive bit NOT NULL CONSTRAINT DF_Deleg_Active DEFAULT 1,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_ApprovalDelegations_Delegator_EmployeeId
                            FOREIGN KEY (DelegatorEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_ApprovalDelegations_Delegate_EmployeeId
                            FOREIGN KEY (DelegateEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.OfficeGeoZones', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.OfficeGeoZones (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Name nvarchar(120) NOT NULL,
                        City nvarchar(80) NOT NULL,
                        Latitude float NOT NULL,
                        Longitude float NOT NULL,
                        RadiusMeters int NOT NULL,
                        AllowedIpPrefix nvarchar(64) NOT NULL CONSTRAINT DF_GeoZone_Ip DEFAULT N'',
                        IsActive bit NOT NULL CONSTRAINT DF_GeoZone_Active DEFAULT 1,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.AttendancePunches', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.AttendancePunches (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        WorkDate date NOT NULL,
                        PunchType nvarchar(24) NOT NULL,
                        PunchTimeUtc datetime2 NOT NULL,
                        Latitude float NULL,
                        Longitude float NULL,
                        GeoZoneName nvarchar(120) NOT NULL,
                        ClientIp nvarchar(64) NOT NULL CONSTRAINT DF_Punch_Ip DEFAULT N'',
                        IsWithinGeofence bit NOT NULL CONSTRAINT DF_Punch_Fence DEFAULT 1,
                        Source nvarchar(24) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_AttendancePunches_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.InterviewScorecards', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.InterviewScorecards (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        CandidateId uniqueidentifier NOT NULL,
                        RoundName nvarchar(120) NOT NULL,
                        InterviewerName nvarchar(160) NOT NULL,
                        TechnicalScore int NOT NULL,
                        CommunicationScore int NOT NULL,
                        ProblemSolvingScore int NOT NULL,
                        OverallRating decimal(4,2) NOT NULL,
                        Recommendation nvarchar(32) NOT NULL,
                        Notes nvarchar(1000) NOT NULL CONSTRAINT DF_Scorecard_Notes DEFAULT N'',
                        EvaluatedAtUtc datetime2 NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_InterviewScorecards_Candidate_CandidateId
                            FOREIGN KEY (CandidateId) REFERENCES dbo.CandidateApplications(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.CandidateOfferPackages', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.CandidateOfferPackages (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        CandidateId uniqueidentifier NOT NULL,
                        AnnualCtc decimal(18,2) NOT NULL,
                        BaseSalary decimal(18,2) NOT NULL,
                        VariablePay decimal(18,2) NOT NULL,
                        SigningBonus decimal(18,2) NOT NULL,
                        ProposedJoiningDate date NOT NULL,
                        Status nvarchar(32) NOT NULL,
                        PreBoardingProgressPercent int NOT NULL CONSTRAINT DF_Offer_Preboard DEFAULT 0,
                        PreBoardingNotes nvarchar(500) NOT NULL CONSTRAINT DF_Offer_PreNotes DEFAULT N'',
                        CandidateSignatureName nvarchar(160) NULL,
                        CandidateComments nvarchar(500) NULL,
                        SentAtUtc datetime2 NULL,
                        RespondedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_CandidateOfferPackages_Candidate_CandidateId
                            FOREIGN KEY (CandidateId) REFERENCES dbo.CandidateApplications(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.CandidateBgvChecks', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.CandidateBgvChecks (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        CandidateId uniqueidentifier NOT NULL,
                        CheckType nvarchar(80) NOT NULL,
                        VendorName nvarchar(120) NOT NULL,
                        Status nvarchar(32) NOT NULL,
                        Remarks nvarchar(500) NOT NULL CONSTRAINT DF_Bgv_Remarks DEFAULT N'',
                        VerifiedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_CandidateBgvChecks_Candidate_CandidateId
                            FOREIGN KEY (CandidateId) REFERENCES dbo.CandidateApplications(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.MeritCycleNominations', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.MeritCycleNominations (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        CycleLabel nvarchar(80) NOT NULL,
                        CurrentSalary decimal(18,2) NOT NULL,
                        MeritIncreasePercent decimal(6,2) NOT NULL,
                        BonusAmount decimal(18,2) NOT NULL,
                        ProposedNewSalary decimal(18,2) NOT NULL,
                        CompaRatioPercent decimal(6,2) NOT NULL,
                        CalibrationRating int NOT NULL,
                        Justification nvarchar(1000) NOT NULL CONSTRAINT DF_Merit_Just DEFAULT N'',
                        Status nvarchar(32) NOT NULL,
                        ApprovedBy nvarchar(160) NULL,
                        AppliedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_MeritCycleNominations_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.PerformanceImprovementPlans', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.PerformanceImprovementPlans (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        CoachEmployeeId uniqueidentifier NULL,
                        Title nvarchar(200) NOT NULL,
                        DurationDays int NOT NULL,
                        StartDate date NOT NULL,
                        TargetEndDate date NOT NULL,
                        MilestonesSummary nvarchar(1000) NOT NULL CONSTRAINT DF_Pip_Miles DEFAULT N'',
                        ProgressPercent int NOT NULL CONSTRAINT DF_Pip_Prog DEFAULT 0,
                        OutcomeNotes nvarchar(1000) NOT NULL CONSTRAINT DF_Pip_Out DEFAULT N'',
                        Status nvarchar(32) NOT NULL,
                        CompletedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_Pip_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE,
                        CONSTRAINT FK_Pip_Coach_EmployeeId
                            FOREIGN KEY (CoachEmployeeId) REFERENCES dbo.Employees(Id) ON DELETE NO ACTION
                    );
                END;

                IF OBJECT_ID(N'dbo.LegalEntityUnits', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.LegalEntityUnits (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Code nvarchar(32) NOT NULL,
                        Name nvarchar(160) NOT NULL,
                        Country nvarchar(80) NOT NULL,
                        Currency nvarchar(12) NOT NULL,
                        CostCenterCode nvarchar(40) NOT NULL,
                        TaxRegistrationId nvarchar(64) NOT NULL CONSTRAINT DF_Entity_Tax DEFAULT N'',
                        IsActive bit NOT NULL CONSTRAINT DF_Entity_Active DEFAULT 1,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.EmployeeJobChanges', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.EmployeeJobChanges (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        ChangeType nvarchar(60) NOT NULL,
                        PreviousRole nvarchar(120) NOT NULL,
                        NewRole nvarchar(120) NOT NULL,
                        PreviousDepartmentName nvarchar(120) NOT NULL CONSTRAINT DF_JobChg_PrevDept DEFAULT N'',
                        NewDepartmentName nvarchar(120) NOT NULL CONSTRAINT DF_JobChg_NewDept DEFAULT N'',
                        PreviousLocation nvarchar(120) NOT NULL CONSTRAINT DF_JobChg_PrevLoc DEFAULT N'',
                        NewLocation nvarchar(120) NOT NULL CONSTRAINT DF_JobChg_NewLoc DEFAULT N'',
                        CostCenterCode nvarchar(40) NOT NULL CONSTRAINT DF_JobChg_CC DEFAULT N'',
                        EffectiveDate date NOT NULL,
                        Reason nvarchar(500) NOT NULL CONSTRAINT DF_JobChg_Reason DEFAULT N'',
                        ChangedBy nvarchar(160) NOT NULL CONSTRAINT DF_JobChg_By DEFAULT N'',
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_EmployeeJobChanges_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.ContingentContractors', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ContingentContractors (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        ContractorCode nvarchar(32) NOT NULL,
                        FullName nvarchar(160) NOT NULL,
                        AgencyName nvarchar(160) NOT NULL,
                        Email nvarchar(160) NOT NULL,
                        SpecialtyRole nvarchar(120) NOT NULL,
                        DepartmentId uniqueidentifier NULL,
                        HourlyOrDailyRate decimal(18,2) NOT NULL,
                        RateUnit nvarchar(24) NOT NULL,
                        StartDate date NOT NULL,
                        ContractEndDate date NOT NULL,
                        Status nvarchar(32) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_Contractors_Departments_DepartmentId
                            FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(Id) ON DELETE SET NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.SocialFeedReactions', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.SocialFeedReactions (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        TargetType nvarchar(40) NOT NULL,
                        TargetKey nvarchar(120) NOT NULL,
                        EmployeeId uniqueidentifier NOT NULL,
                        ReactionType nvarchar(32) NOT NULL,
                        CommentText nvarchar(500) NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_SocialFeedReactions_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.HrWikiArticles', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.HrWikiArticles (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        Slug nvarchar(140) NOT NULL,
                        Title nvarchar(200) NOT NULL,
                        Category nvarchar(80) NOT NULL,
                        Summary nvarchar(400) NOT NULL,
                        ContentBody nvarchar(max) NOT NULL,
                        AuthorName nvarchar(160) NOT NULL,
                        HelpfulVotes int NOT NULL CONSTRAINT DF_Wiki_Votes DEFAULT 0,
                        IsPublished bit NOT NULL CONSTRAINT DF_Wiki_Pub DEFAULT 1,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL
                    );
                END;

                IF OBJECT_ID(N'dbo.DocumentESignPackets', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.DocumentESignPackets (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        Title nvarchar(200) NOT NULL,
                        DocumentCategory nvarchar(80) NOT NULL,
                        SignerName nvarchar(160) NOT NULL,
                        SignerEmail nvarchar(160) NOT NULL,
                        Status nvarchar(32) NOT NULL,
                        SignatureText nvarchar(160) NULL,
                        Notes nvarchar(500) NULL,
                        SignedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_ESign_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF OBJECT_ID(N'dbo.AttritionInterventions', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.AttritionInterventions (
                        Id uniqueidentifier NOT NULL PRIMARY KEY,
                        EmployeeId uniqueidentifier NOT NULL,
                        RiskScoreAtCreation int NOT NULL,
                        RiskTierAtCreation nvarchar(32) NOT NULL,
                        ActionType nvarchar(80) NOT NULL,
                        OwnerName nvarchar(160) NOT NULL,
                        TargetDate date NOT NULL,
                        Notes nvarchar(1000) NOT NULL CONSTRAINT DF_Attrition_Notes DEFAULT N'',
                        Status nvarchar(32) NOT NULL,
                        CompletedAtUtc datetime2 NULL,
                        CreatedAtUtc datetime2 NOT NULL,
                        UpdatedAtUtc datetime2 NULL,
                        CONSTRAINT FK_AttritionInterventions_Employees_EmployeeId
                            FOREIGN KEY (EmployeeId) REFERENCES dbo.Employees(Id) ON DELETE CASCADE
                    );
                END;

                IF COL_LENGTH(N'dbo.UserAccounts', N'IsPlatformAdmin') IS NULL
                BEGIN
                    ALTER TABLE dbo.UserAccounts
                    ADD IsPlatformAdmin bit NOT NULL CONSTRAINT DF_UserAccounts_IsPlatformAdmin DEFAULT 0;
                END;

                -- Add TenantId column to every tenant-owned dbo table that does not have it yet
                DECLARE @addTenantSql nvarchar(max) = N'';
                SELECT @addTenantSql = @addTenantSql +
                    N'ALTER TABLE dbo.' + QUOTENAME(t.TABLE_NAME) +
                    N' ADD TenantId uniqueidentifier NOT NULL CONSTRAINT ' +
                    QUOTENAME(N'DF_' + t.TABLE_NAME + N'_TenantId') +
                    N' DEFAULT ''11111111-1111-1111-1111-111111111111'';' + CHAR(10)
                FROM INFORMATION_SCHEMA.TABLES t
                WHERE t.TABLE_SCHEMA = 'dbo'
                  AND t.TABLE_TYPE = 'BASE TABLE'
                  AND t.TABLE_NAME NOT IN ('Tenants', '__EFMigrationsHistory', 'sysdiagrams')
                  AND COL_LENGTH('dbo.' + t.TABLE_NAME, 'TenantId') IS NULL;
                IF LEN(@addTenantSql) > 0 EXEC sp_executesql @addTenantSql;

                -- Upgrade single-column unique indexes to tenant-scoped composite unique indexes
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Departments_Code' AND object_id = OBJECT_ID(N'dbo.Departments'))
                    DROP INDEX IX_Departments_Code ON dbo.Departments;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Departments_TenantId_Code' AND object_id = OBJECT_ID(N'dbo.Departments'))
                    CREATE UNIQUE INDEX IX_Departments_TenantId_Code ON dbo.Departments(TenantId, Code);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Employees_EmployeeCode' AND object_id = OBJECT_ID(N'dbo.Employees'))
                    DROP INDEX IX_Employees_EmployeeCode ON dbo.Employees;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Employees_TenantId_EmployeeCode' AND object_id = OBJECT_ID(N'dbo.Employees'))
                    CREATE UNIQUE INDEX IX_Employees_TenantId_EmployeeCode ON dbo.Employees(TenantId, EmployeeCode);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Employees_Email' AND object_id = OBJECT_ID(N'dbo.Employees'))
                    DROP INDEX IX_Employees_Email ON dbo.Employees;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Employees_TenantId_Email' AND object_id = OBJECT_ID(N'dbo.Employees'))
                    CREATE UNIQUE INDEX IX_Employees_TenantId_Email ON dbo.Employees(TenantId, Email);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Roles_Code' AND object_id = OBJECT_ID(N'dbo.Roles'))
                    DROP INDEX IX_Roles_Code ON dbo.Roles;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Roles_TenantId_Code' AND object_id = OBJECT_ID(N'dbo.Roles'))
                    CREATE UNIQUE INDEX IX_Roles_TenantId_Code ON dbo.Roles(TenantId, Code);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserAccounts_Username' AND object_id = OBJECT_ID(N'dbo.UserAccounts'))
                    DROP INDEX IX_UserAccounts_Username ON dbo.UserAccounts;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserAccounts_TenantId_Username' AND object_id = OBJECT_ID(N'dbo.UserAccounts'))
                    CREATE UNIQUE INDEX IX_UserAccounts_TenantId_Username ON dbo.UserAccounts(TenantId, Username);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserAccounts_Email' AND object_id = OBJECT_ID(N'dbo.UserAccounts'))
                    DROP INDEX IX_UserAccounts_Email ON dbo.UserAccounts;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserAccounts_TenantId_Email' AND object_id = OBJECT_ID(N'dbo.UserAccounts'))
                    CREATE UNIQUE INDEX IX_UserAccounts_TenantId_Email ON dbo.UserAccounts(TenantId, Email);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_CompanyAssets_AssetTag' AND object_id = OBJECT_ID(N'dbo.CompanyAssets'))
                    DROP INDEX IX_CompanyAssets_AssetTag ON dbo.CompanyAssets;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_CompanyAssets_TenantId_AssetTag' AND object_id = OBJECT_ID(N'dbo.CompanyAssets'))
                    CREATE UNIQUE INDEX IX_CompanyAssets_TenantId_AssetTag ON dbo.CompanyAssets(TenantId, AssetTag);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_HrTickets_TicketNumber' AND object_id = OBJECT_ID(N'dbo.HrTickets'))
                    DROP INDEX IX_HrTickets_TicketNumber ON dbo.HrTickets;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_HrTickets_TenantId_TicketNumber' AND object_id = OBJECT_ID(N'dbo.HrTickets'))
                    CREATE UNIQUE INDEX IX_HrTickets_TenantId_TicketNumber ON dbo.HrTickets(TenantId, TicketNumber);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_BenefitPlans_Code' AND object_id = OBJECT_ID(N'dbo.BenefitPlans'))
                    DROP INDEX IX_BenefitPlans_Code ON dbo.BenefitPlans;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_BenefitPlans_TenantId_Code' AND object_id = OBJECT_ID(N'dbo.BenefitPlans'))
                    CREATE UNIQUE INDEX IX_BenefitPlans_TenantId_Code ON dbo.BenefitPlans(TenantId, Code);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_TrainingCourses_Code' AND object_id = OBJECT_ID(N'dbo.TrainingCourses'))
                    DROP INDEX IX_TrainingCourses_Code ON dbo.TrainingCourses;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_TrainingCourses_TenantId_Code' AND object_id = OBJECT_ID(N'dbo.TrainingCourses'))
                    CREATE UNIQUE INDEX IX_TrainingCourses_TenantId_Code ON dbo.TrainingCourses(TenantId, Code);

                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Projects_Code' AND object_id = OBJECT_ID(N'dbo.Projects'))
                    DROP INDEX IX_Projects_Code ON dbo.Projects;
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Projects_TenantId_Code' AND object_id = OBJECT_ID(N'dbo.Projects'))
                    CREATE UNIQUE INDEX IX_Projects_TenantId_Code ON dbo.Projects(TenantId, Code);

                -- Row-Level Security schema, predicate, and security policy across all tenant-scoped tables
                IF SCHEMA_ID(N'sec') IS NULL
                    EXEC(N'CREATE SCHEMA sec');

                EXEC(N'
                CREATE OR ALTER FUNCTION sec.fn_tenantPredicate(@TenantId uniqueidentifier)
                RETURNS TABLE
                WITH SCHEMABINDING
                AS
                RETURN SELECT 1 AS fn_result
                WHERE
                    TRY_CAST(SESSION_CONTEXT(N''BypassRls'') AS int) = 1
                    OR @TenantId = TRY_CAST(SESSION_CONTEXT(N''TenantId'') AS uniqueidentifier);
                ');

                DECLARE @rlsPredicates nvarchar(max) = N'';
                SELECT @rlsPredicates = @rlsPredicates +
                    CASE WHEN LEN(@rlsPredicates) > 0 THEN N',' + CHAR(10) ELSE N'' END +
                    N'    ADD FILTER PREDICATE sec.fn_tenantPredicate(TenantId) ON dbo.' + QUOTENAME(c.TABLE_NAME) + N',' + CHAR(10) +
                    N'    ADD BLOCK PREDICATE sec.fn_tenantPredicate(TenantId) ON dbo.' + QUOTENAME(c.TABLE_NAME)
                FROM INFORMATION_SCHEMA.COLUMNS c
                INNER JOIN INFORMATION_SCHEMA.TABLES t
                    ON t.TABLE_SCHEMA = c.TABLE_SCHEMA AND t.TABLE_NAME = c.TABLE_NAME
                WHERE c.TABLE_SCHEMA = 'dbo'
                  AND t.TABLE_TYPE = 'BASE TABLE'
                  AND c.COLUMN_NAME = 'TenantId';

                IF LEN(@rlsPredicates) > 0
                BEGIN
                    DECLARE @policySql nvarchar(max) =
                        N'CREATE SECURITY POLICY sec.TenantIsolationPolicy' + CHAR(10) +
                        @rlsPredicates + CHAR(10) +
                        N'WITH (STATE = ON);';
                    EXEC sp_executesql @policySql;
                END;
                """, ct);

            await db.Database.ExecuteSqlRawAsync(
                "UPDATE dbo.OrganizationPolicies SET RulesWorkflowJson = {0} WHERE RulesWorkflowJson = N'';",
                [HrmsPolicyRulesService.DefaultWorkflowJson],
                ct);

            await db.Database.ExecuteSqlRawAsync("""
                UPDATE dbo.Employees
                SET
                    FirstName = CASE
                        WHEN CHARINDEX(N' ', LTRIM(RTRIM(FullName))) > 0
                            THEN LEFT(LTRIM(RTRIM(FullName)), CHARINDEX(N' ', LTRIM(RTRIM(FullName))) - 1)
                        ELSE LTRIM(RTRIM(FullName))
                    END,
                    MiddleName = CASE
                        WHEN CHARINDEX(N' ', LTRIM(RTRIM(FullName))) > 0
                             AND LEN(LTRIM(RTRIM(FullName))) - CHARINDEX(N' ', REVERSE(LTRIM(RTRIM(FullName)))) + 1 > CHARINDEX(N' ', LTRIM(RTRIM(FullName)))
                            THEN NULLIF(LTRIM(RTRIM(SUBSTRING(
                                LTRIM(RTRIM(FullName)),
                                CHARINDEX(N' ', LTRIM(RTRIM(FullName))) + 1,
                                (LEN(LTRIM(RTRIM(FullName))) - CHARINDEX(N' ', REVERSE(LTRIM(RTRIM(FullName)))) + 1) - CHARINDEX(N' ', LTRIM(RTRIM(FullName))) - 1
                            ))), N'')
                        ELSE NULL
                    END,
                    LastName = CASE
                        WHEN CHARINDEX(N' ', LTRIM(RTRIM(FullName))) > 0
                            THEN RIGHT(LTRIM(RTRIM(FullName)), CHARINDEX(N' ', REVERSE(LTRIM(RTRIM(FullName)))) - 1)
                        ELSE N''
                    END
                WHERE FirstName = N'' OR LastName = N'';
                """, ct);
        }

        if (!await db.Departments.AnyAsync(ct))
        {

        var eng = new Department { Id = Guid.Parse("11111111-1111-1111-1111-111111111101"), Name = "Engineering", Code = "ENG", Description = "Core platform & product engineering" };
        var hr = new Department { Id = Guid.Parse("11111111-1111-1111-1111-111111111102"), Name = "HR & Talent", Code = "HR", Description = "People Operations & Recruiting" };
        var design = new Department { Id = Guid.Parse("11111111-1111-1111-1111-111111111103"), Name = "Design", Code = "DES", Description = "UX, UI & Design Systems" };
        var finance = new Department { Id = Guid.Parse("11111111-1111-1111-1111-111111111104"), Name = "Finance", Code = "FIN", Description = "Payroll, Compliance & FP&A" };

        db.Departments.AddRange(eng, hr, design, finance);

        var ceo = new Employee
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222201"),
            EmployeeCode = "EMP-0001",
            FirstName = "Elena",
            LastName = "Rostova",
            FullName = "Elena Rostova",
            Email = "elena@oceanslate.io",
            Role = "Chief Executive Officer",
            Location = "New York HQ",
            BaseSalary = 260000m,
            HireDate = new DateOnly(2020, 1, 15),
            AttendanceStatus = AttendanceStatus.Present,
            DepartmentId = eng.Id,
        };

        var vpEng = new Employee
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222202"),
            EmployeeCode = "EMP-0102",
            FirstName = "Kenji",
            LastName = "Takahashi",
            FullName = "Kenji Takahashi",
            Email = "kenji@oceanslate.io",
            Role = "VP of Engineering",
            Location = "Tokyo",
            BaseSalary = 195000m,
            HireDate = new DateOnly(2020, 5, 11),
            AttendanceStatus = AttendanceStatus.Remote,
            DepartmentId = eng.Id,
            ManagerId = ceo.Id,
        };

        var staffFe = new Employee
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222203"),
            EmployeeCode = "EMP-1001",
            FirstName = "Aarav",
            LastName = "Mehta",
            FullName = "Aarav Mehta",
            Email = "aarav.mehta@oceanslate.io",
            Role = "Staff Frontend Engineer",
            Location = "Bengaluru",
            BaseSalary = 142000m,
            HireDate = new DateOnly(2022, 3, 14),
            AttendanceStatus = AttendanceStatus.Present,
            DepartmentId = eng.Id,
            ManagerId = vpEng.Id,
        };

        var hrLead = new Employee
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222204"),
            EmployeeCode = "EMP-1002",
            FirstName = "Maya",
            LastName = "Patel",
            FullName = "Maya Patel",
            Email = "maya.patel@oceanslate.io",
            Role = "People Operations Lead",
            Location = "Remote (US)",
            BaseSalary = 118000m,
            HireDate = new DateOnly(2021, 8, 2),
            AttendanceStatus = AttendanceStatus.Remote,
            DepartmentId = hr.Id,
            ManagerId = ceo.Id,
        };

        var designer = new Employee
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222205"),
            EmployeeCode = "EMP-1003",
            FirstName = "Liam",
            LastName = "O'Connor",
            FullName = "Liam O'Connor",
            Email = "liam.oconnor@oceanslate.io",
            Role = "Lead Product Designer",
            Location = "Dublin",
            BaseSalary = 110000m,
            HireDate = new DateOnly(2023, 1, 19),
            AttendanceStatus = AttendanceStatus.OnLeave,
            DepartmentId = design.Id,
            ManagerId = vpEng.Id,
        };

        var payrollSpec = new Employee
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222206"),
            EmployeeCode = "EMP-1004",
            FirstName = "Sofia",
            LastName = "Alvarez",
            FullName = "Sofia Alvarez",
            Email = "sofia.alvarez@oceanslate.io",
            Role = "Payroll Specialist",
            Location = "Madrid",
            BaseSalary = 94000m,
            HireDate = new DateOnly(2022, 11, 7),
            AttendanceStatus = AttendanceStatus.Present,
            DepartmentId = finance.Id,
            ManagerId = hrLead.Id,
        };

        db.Employees.AddRange(ceo, vpEng, staffFe, hrLead, designer, payrollSpec);

        db.LeaveRequests.Add(new LeaveRequest
        {
            EmployeeId = designer.Id,
            LeaveType = LeaveType.Annual,
            StartDate = new DateOnly(2026, 12, 28),
            EndDate = new DateOnly(2026, 12, 30),
            DaysCount = 3,
            Reason = "Year-end holiday break; design QA handed off.",
            Status = LeaveStatus.Pending,
        });

            db.PayrollRecords.Add(new PayrollRecord
            {
                EmployeeId = staffFe.Id,
                Year = 2026,
                Month = 12,
                GrossPay = 11833.33m,
                TaxDeduction = 1980.00m,
                BenefitDeduction = 760.00m,
                NetPay = 9093.33m,
                IsDisbursed = true,
                PayDate = new DateOnly(2026, 12, 31),
            });

            await db.SaveChangesAsync(ct);
        }

        if (!await db.OrganizationPolicies.AnyAsync(ct))
        {
            var hrLead = await db.Employees
                .OrderBy(e => e.EmployeeCode)
                .FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1002", ct)
                ?? await db.Employees.OrderBy(e => e.EmployeeCode).FirstOrDefaultAsync(ct);

            db.OrganizationPolicies.Add(new OrganizationPolicy
            {
                OrganizationName = "OceanHR",
                FiscalYearLabel = "FY 2026",
                AnnualLeaveQuota = 20,
                SickLeaveQuota = 10,
                IncomeTaxRatePercent = 18m,
                BenefitRatePercent = 6m,
                RulesWorkflowJson = HrmsPolicyRulesService.DefaultWorkflowJson,
                PrimaryOperatorEmployeeId = hrLead?.Id,
            });
            await db.SaveChangesAsync(ct);
        }

        if (!await db.OnboardingTasks.AnyAsync(ct))
        {
            var allEmployees = await db.Employees.OrderBy(e => e.EmployeeCode).ToListAsync(ct);
            var milestoneTemplates = new (string Title, string Category, int Order)[]
            {
                ("Offer Signed", "HR", 1),
                ("Tax & Compliance Docs", "Payroll", 2),
                ("IT Provisioning", "IT & Security", 3),
                ("Team Orientation", "People Ops", 4),
            };

            foreach (var emp in allEmployees)
            {
                var completedThreshold = emp.AttendanceStatus == AttendanceStatus.Onboarding ? 2 : 4;
                foreach (var (title, category, order) in milestoneTemplates)
                {
                    var done = order <= completedThreshold;
                    db.OnboardingTasks.Add(new OnboardingTask
                    {
                        EmployeeId = emp.Id,
                        Title = title,
                        Category = category,
                        SortOrder = order,
                        IsCompleted = done,
                        CompletedAtUtc = done ? DateTime.UtcNow.AddDays(-(5 - order)) : null,
                    });
                }
            }

            await db.SaveChangesAsync(ct);
        }

        if (!await db.Roles.AnyAsync(ct))
        {
            var superAdmin = new AppRole
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333301"),
                Name = "Super Admin",
                Code = "SUPER_ADMIN",
                Description = "Full administrative access across workforce, payroll, policies, and security",
                PermissionsJson = JsonSerializer.Serialize(PermissionCatalog.All.Select(p => p.Code)),
                IsSystem = true,
            };
            var hrDirector = new AppRole
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333302"),
                Name = "HR Director",
                Code = "HR_DIRECTOR",
                Description = "Manage employee lifecycle, departments, leave approvals, audit trail, and policies",
                PermissionsJson = JsonSerializer.Serialize(new[]
                {
                    "employees.view", "employees.manage", "team.manage", "departments.manage",
                    "recruitment.manage", "performance.manage", "assets.manage", "helpdesk.manage", "benefits.manage",
                    "shifts.manage", "training.manage", "engagement.manage", "budgets.manage",
                    "leaves.submit", "leaves.approve", "payroll.view", "expenses.submit", "expenses.approve",
                    "policy.manage", "users.manage", "audit.view"
                }),
                IsSystem = true,
            };
            var payrollMgr = new AppRole
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333303"),
                Name = "Payroll Specialist",
                Code = "PAYROLL_SPECIALIST",
                Description = "View staff directory and execute monthly payroll batches, expense approvals & disbursements",
                PermissionsJson = JsonSerializer.Serialize(new[]
                {
                    "employees.view", "payroll.view", "payroll.run", "budgets.manage", "leaves.submit", "expenses.submit", "expenses.approve"
                }),
                IsSystem = false,
            };
            var deptLead = new AppRole
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333304"),
                Name = "Department Manager",
                Code = "DEPT_MANAGER",
                Description = "Approve leaves, expenses, attendance, and compliance documents for reporting team",
                PermissionsJson = JsonSerializer.Serialize(new[]
                {
                    "employees.view", "leaves.submit", "expenses.submit", "team.manage"
                }),
                IsSystem = false,
            };
            var employeeRole = new AppRole
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333305"),
                Name = "Employee",
                Code = "EMPLOYEE",
                Description = "Standard self-service access for team directory, expense claims, and leave requests",
                PermissionsJson = JsonSerializer.Serialize(new[]
                {
                    "employees.view", "leaves.submit", "expenses.submit"
                }),
                IsSystem = true,
            };

            db.Roles.AddRange(superAdmin, hrDirector, payrollMgr, deptLead, employeeRole);
            await db.SaveChangesAsync(ct);
        }
        else
        {
            // Keep built-in system roles in sync when new enterprise permissions are introduced
            var existingRoles = await db.Roles.ToListAsync(ct);
            var changedRoles = false;
            foreach (var role in existingRoles)
            {
                var perms = (JsonSerializer.Deserialize<List<string>>(role.PermissionsJson) ?? [])
                    .ToHashSet(StringComparer.OrdinalIgnoreCase);
                var roleModified = false;

                if (role.Code == "SUPER_ADMIN")
                {
                    foreach (var code in PermissionCatalog.All.Select(p => p.Code))
                    {
                        if (perms.Add(code)) roleModified = true;
                    }
                }
                else if (role.Code == "HR_DIRECTOR")
                {
                    if (perms.Add("team.manage")) roleModified = true;
                    if (perms.Add("audit.view")) roleModified = true;
                    if (perms.Add("expenses.submit")) roleModified = true;
                    if (perms.Add("expenses.approve")) roleModified = true;
                    if (perms.Add("recruitment.manage")) roleModified = true;
                    if (perms.Add("performance.manage")) roleModified = true;
                    if (perms.Add("assets.manage")) roleModified = true;
                    if (perms.Add("helpdesk.manage")) roleModified = true;
                    if (perms.Add("benefits.manage")) roleModified = true;
                    if (perms.Add("shifts.manage")) roleModified = true;
                    if (perms.Add("training.manage")) roleModified = true;
                    if (perms.Add("engagement.manage")) roleModified = true;
                    if (perms.Add("budgets.manage")) roleModified = true;
                    if (perms.Add("projects.manage")) roleModified = true;
                }
                else if (role.Code == "PAYROLL_SPECIALIST")
                {
                    if (perms.Add("expenses.submit")) roleModified = true;
                    if (perms.Add("expenses.approve")) roleModified = true;
                    if (perms.Add("benefits.manage")) roleModified = true;
                    if (perms.Add("budgets.manage")) roleModified = true;
                }
                else if (role.Code == "DEPT_MANAGER")
                {
                    if (perms.Add("team.manage")) roleModified = true;
                    if (perms.Remove("leaves.approve")) roleModified = true;
                    if (perms.Add("expenses.submit")) roleModified = true;
                    if (perms.Add("performance.manage")) roleModified = true;
                    if (perms.Add("projects.manage")) roleModified = true;
                }
                else if (role.Code == "EMPLOYEE")
                {
                    if (perms.Add("expenses.submit")) roleModified = true;
                }

                if (roleModified)
                {
                    role.PermissionsJson = JsonSerializer.Serialize(perms.OrderBy(p => p));
                    changedRoles = true;
                }
            }

            if (changedRoles)
            {
                await db.SaveChangesAsync(ct);
            }
        }

        if (!await db.UserAccounts.AnyAsync(ct))
        {
            var rolesByCode = await db.Roles.ToDictionaryAsync(r => r.Code, ct);
            var empsByCode = await db.Employees.ToDictionaryAsync(e => e.EmployeeCode, ct);

            void AddSeedUser(string username, string email, string displayName, string roleCode, string? empCode)
            {
                if (!rolesByCode.TryGetValue(roleCode, out var role)) return;
                empsByCode.TryGetValue(empCode ?? string.Empty, out var emp);
                db.UserAccounts.Add(new UserAccount
                {
                    Username = username,
                    Email = email,
                    DisplayName = displayName,
                    PasswordHash = PasswordHasher.Hash("OceanHR!2026"),
                    RoleId = role.Id,
                    EmployeeId = emp?.Id,
                    IsActive = true,
                });
            }

            AddSeedUser("elena.rostova", "elena@oceanslate.io", "Elena Rostova", "SUPER_ADMIN", "EMP-0001");
            AddSeedUser("maya.patel", "maya.patel@oceanslate.io", "Maya Patel", "HR_DIRECTOR", "EMP-1002");
            AddSeedUser("sofia.alvarez", "sofia.alvarez@oceanslate.io", "Sofia Alvarez", "PAYROLL_SPECIALIST", "EMP-1004");
            AddSeedUser("kenji.takahashi", "kenji@oceanslate.io", "Kenji Takahashi", "DEPT_MANAGER", "EMP-0102");
            AddSeedUser("aarav.mehta", "aarav.mehta@oceanslate.io", "Aarav Mehta", "EMPLOYEE", "EMP-1001");

            await db.SaveChangesAsync(ct);
        }

        if (!await db.CompanyHolidays.AnyAsync(ct))
        {
            db.CompanyHolidays.AddRange(
                new CompanyHoliday { Name = "Christmas Day", HolidayDate = new DateOnly(2026, 12, 25), Region = "Global", IsOptional = false },
                new CompanyHoliday { Name = "New Year's Day", HolidayDate = new DateOnly(2027, 1, 1), Region = "Global", IsOptional = false },
                new CompanyHoliday { Name = "Republic Day", HolidayDate = new DateOnly(2027, 1, 26), Region = "India", IsOptional = false },
                new CompanyHoliday { Name = "Spring Wellness Day", HolidayDate = new DateOnly(2027, 3, 19), Region = "Global", IsOptional = true }
            );
            await db.SaveChangesAsync(ct);
        }

        if (!await db.AttendanceLogs.AnyAsync(ct))
        {
            var staffList = await db.Employees.Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).Take(4).ToListAsync(ct);
            var baseDay = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-1);
            foreach (var emp in staffList)
            {
                var checkIn = baseDay.ToDateTime(new TimeOnly(9, 0), DateTimeKind.Utc);
                var checkOut = baseDay.ToDateTime(new TimeOnly(17, 30), DateTimeKind.Utc);
                db.AttendanceLogs.Add(new AttendanceLog
                {
                    EmployeeId = emp.Id,
                    WorkDate = baseDay,
                    CheckInUtc = checkIn,
                    CheckOutUtc = checkOut,
                    TotalHours = 8.5m,
                    OvertimeHours = 0.5m,
                    WorkMode = emp.AttendanceStatus == AttendanceStatus.Remote ? "Remote" : "Office",
                    Notes = "Standard workday shift",
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.SalaryRevisions.AnyAsync(ct))
        {
            var allStaff = await db.Employees.OrderBy(e => e.EmployeeCode).ToListAsync(ct);
            foreach (var emp in allStaff)
            {
                db.SalaryRevisions.Add(new SalaryRevision
                {
                    EmployeeId = emp.Id,
                    PreviousSalary = decimal.Round(emp.BaseSalary * 0.92m, 2),
                    NewSalary = emp.BaseSalary,
                    EffectiveDate = emp.HireDate.AddYears(1) > DateOnly.FromDateTime(DateTime.UtcNow)
                        ? emp.HireDate
                        : emp.HireDate.AddYears(1),
                    Reason = "Annual Compensation Review",
                    ChangedBy = "Elena Rostova",
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.ExpenseClaims.AnyAsync(ct))
        {
            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            if (aarav is not null)
            {
                db.ExpenseClaims.Add(new ExpenseClaim
                {
                    EmployeeId = aarav.Id,
                    Title = "Home Office Ergonomic Monitor",
                    Category = "Home Office",
                    Amount = 420m,
                    Currency = "USD",
                    ExpenseDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-4),
                    Merchant = "Dell Direct",
                    Notes = "Remote workspace display upgrade",
                    Status = ExpenseStatus.Approved,
                    ReviewedBy = "Maya Patel",
                    ReviewedAtUtc = DateTime.UtcNow.AddDays(-2),
                });
            }
            if (kenji is not null)
            {
                db.ExpenseClaims.Add(new ExpenseClaim
                {
                    EmployeeId = kenji.Id,
                    Title = "Regional Engineering Summit Travel",
                    Category = "Travel",
                    Amount = 865m,
                    Currency = "USD",
                    ExpenseDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-2),
                    Merchant = "ANA Airlines",
                    Notes = "Roundtrip flight for platform summit",
                    Status = ExpenseStatus.Pending,
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.JobRequisitions.AnyAsync(ct))
        {
            var engDept = await db.Departments.FirstOrDefaultAsync(d => d.Code == "ENG", ct)
                ?? await db.Departments.FirstAsync(ct);
            var desDept = await db.Departments.FirstOrDefaultAsync(d => d.Code == "DES", ct)
                ?? engDept;

            var req1 = new JobRequisition
            {
                Title = "Senior Full-Stack Engineer",
                DepartmentId = engDept.Id,
                Location = "Remote / Hybrid",
                EmploymentType = "Full-Time",
                Openings = 2,
                TargetSalaryMin = 130000m,
                TargetSalaryMax = 165000m,
                Status = RequisitionStatus.Open,
                Description = "Own core platform services and React workspace capabilities.",
            };
            var req2 = new JobRequisition
            {
                Title = "Staff Product Designer",
                DepartmentId = desDept.Id,
                Location = "New York HQ",
                EmploymentType = "Full-Time",
                Openings = 1,
                TargetSalaryMin = 125000m,
                TargetSalaryMax = 155000m,
                Status = RequisitionStatus.Open,
                Description = "Lead design systems and enterprise workflows.",
            };
            db.JobRequisitions.AddRange(req1, req2);
            await db.SaveChangesAsync(ct);

            db.CandidateApplications.AddRange(
                new CandidateApplication
                {
                    JobRequisitionId = req1.Id,
                    FirstName = "Nadia",
                    LastName = "Benali",
                    FullName = "Nadia Benali",
                    Email = "nadia.benali@example.com",
                    Stage = CandidateStage.Interview,
                    Rating = 5,
                    Notes = "Strong architecture and distributed caching background.",
                },
                new CandidateApplication
                {
                    JobRequisitionId = req1.Id,
                    FirstName = "Marcus",
                    LastName = "Vance",
                    FullName = "Marcus Vance",
                    Email = "marcus.vance@example.com",
                    Stage = CandidateStage.Screening,
                    Rating = 4,
                    Notes = "Passed initial recruiter screen.",
                },
                new CandidateApplication
                {
                    JobRequisitionId = req2.Id,
                    FirstName = "Claire",
                    LastName = "Dubois",
                    FullName = "Claire Dubois",
                    Email = "claire.dubois@example.com",
                    Stage = CandidateStage.Offer,
                    Rating = 5,
                    Notes = "Final portfolio review unanimous hire.",
                });
            await db.SaveChangesAsync(ct);
        }

        if (!await db.PerformanceGoals.AnyAsync(ct))
        {
            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            var maya = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1002", ct);
            if (aarav is not null)
            {
                db.PerformanceGoals.Add(new PerformanceGoal
                {
                    EmployeeId = aarav.Id,
                    Title = "Ship Enterprise Document Vault & Self-Service UX",
                    CycleLabel = "FY 2026 Q4",
                    MetricTarget = "100% adoption across active staff with zero P1 bugs",
                    ProgressPercent = 75,
                    Status = GoalStatus.OnTrack,
                    OwnerNote = "Final accessibility QA in progress.",
                });
                db.PerformanceReviews.Add(new PerformanceReview
                {
                    EmployeeId = aarav.Id,
                    ReviewerEmployeeId = kenji?.Id ?? maya?.Id,
                    CycleLabel = "FY 2026 Annual",
                    SelfRating = 5,
                    SelfSummary = "Delivered core HR workflows and platform reliability upgrades ahead of schedule.",
                    Status = ReviewStatus.SelfSubmitted,
                    SubmittedAtUtc = DateTime.UtcNow.AddDays(-1),
                });
            }
            if (kenji is not null)
            {
                db.PerformanceGoals.Add(new PerformanceGoal
                {
                    EmployeeId = kenji.Id,
                    Title = "Scale Engineering Onboarding & Mentorship",
                    CycleLabel = "FY 2026 Q4",
                    MetricTarget = "Onboard 4 new engineers under 14 days ramp time",
                    ProgressPercent = 50,
                    Status = GoalStatus.OnTrack,
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.CompanyAssets.AnyAsync(ct))
        {
            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            var maya = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1002", ct);
            db.CompanyAssets.AddRange(
                new CompanyAsset
                {
                    AssetTag = "AST-1001",
                    Name = "MacBook Pro 16 M3 Pro",
                    Category = "Laptop",
                    SerialNumber = "C02ZM101MD6R",
                    Status = aarav is not null ? AssetStatus.Assigned : AssetStatus.Available,
                    AssignedToEmployeeId = aarav?.Id,
                    AssignedAtUtc = aarav is not null ? DateTime.UtcNow.AddMonths(-6) : null,
                    PurchaseDate = new DateOnly(2025, 11, 10),
                    WarrantyExpiryDate = new DateOnly(2028, 11, 10),
                    Notes = "36GB unified memory · Engineering build",
                },
                new CompanyAsset
                {
                    AssetTag = "AST-1002",
                    Name = "Dell UltraSharp 27 4K Monitor",
                    Category = "Monitor",
                    SerialNumber = "DL-U2723QE-8841",
                    Status = kenji is not null ? AssetStatus.Assigned : AssetStatus.Available,
                    AssignedToEmployeeId = kenji?.Id,
                    AssignedAtUtc = kenji is not null ? DateTime.UtcNow.AddMonths(-4) : null,
                    PurchaseDate = new DateOnly(2025, 9, 15),
                    WarrantyExpiryDate = new DateOnly(2028, 9, 15),
                },
                new CompanyAsset
                {
                    AssetTag = "AST-1003",
                    Name = "MacBook Air 15 M3",
                    Category = "Laptop",
                    SerialNumber = "C02AB409Q6L4",
                    Status = AssetStatus.Available,
                    PurchaseDate = new DateOnly(2026, 2, 1),
                    WarrantyExpiryDate = new DateOnly(2029, 2, 1),
                    Notes = "Ready for next hire onboarding",
                },
                new CompanyAsset
                {
                    AssetTag = "AST-1004",
                    Name = "HID Seos Office Access Badge",
                    Category = "AccessBadge",
                    SerialNumber = "HID-990214",
                    Status = maya is not null ? AssetStatus.Assigned : AssetStatus.Available,
                    AssignedToEmployeeId = maya?.Id,
                    AssignedAtUtc = maya is not null ? DateTime.UtcNow.AddMonths(-10) : null,
                    PurchaseDate = new DateOnly(2024, 5, 20),
                }
            );
            await db.SaveChangesAsync(ct);
        }

        if (!await db.HrTickets.AnyAsync(ct))
        {
            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            if (aarav is not null)
            {
                db.HrTickets.Add(new HrTicket
                {
                    TicketNumber = "TKT-1001",
                    EmployeeId = aarav.Id,
                    Title = "Employment Verification Letter Request",
                    Category = "Employment Letter",
                    Priority = TicketPriority.High,
                    Status = TicketStatus.InProgress,
                    Description = "Requesting signed tenure and salary confirmation letter for apartment lease.",
                    ResolutionNote = "HR team prepared the draft; awaiting final countersignature.",
                });
            }
            if (kenji is not null)
            {
                db.HrTickets.Add(new HrTicket
                {
                    TicketNumber = "TKT-1002",
                    EmployeeId = kenji.Id,
                    Title = "Ergonomic Standing Desk Reimbursement Question",
                    Category = "Benefits",
                    Priority = TicketPriority.Normal,
                    Status = TicketStatus.Open,
                    Description = "Confirming whether ergonomic home-office allowance covers monitor arms.",
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.CompanyAnnouncements.AnyAsync(ct))
        {
            db.CompanyAnnouncements.AddRange(
                new CompanyAnnouncement
                {
                    Title = "2027 Annual Benefits Open Enrollment Now Open",
                    Body = "Review updated Medical, Dental, and Wellness plans in Benefits & Compensation and confirm your coverage tier before the end of the month.",
                    Category = "Benefits",
                    IsPinned = true,
                    PublishedByName = "Maya Patel",
                    PublishedAtUtc = DateTime.UtcNow.AddDays(-1),
                },
                new CompanyAnnouncement
                {
                    Title = "Hybrid Ergonomic Stipend Updated",
                    Body = "Full-time staff can now submit up to $600 annually under Expense Claims for home-office desks, chairs, and lighting.",
                    Category = "Policy Update",
                    IsPinned = false,
                    PublishedByName = "Elena Rostova",
                    PublishedAtUtc = DateTime.UtcNow.AddDays(-4),
                }
            );
            await db.SaveChangesAsync(ct);
        }

        if (!await db.BenefitPlans.AnyAsync(ct))
        {
            var med = new BenefitPlan
            {
                Code = "MED-PPO",
                Name = "OceanCare Platinum Medical",
                Category = "Health",
                Provider = "Aetna Enterprise",
                Description = "Comprehensive nationwide PPO plan with low deductible and global emergency coverage.",
                EmployerMonthlyContribution = 650m,
                EmployeeMonthlyContribution = 120m,
                IsActive = true,
            };
            var dental = new BenefitPlan
            {
                Code = "DEN-PLUS",
                Name = "BrightSmile Dental & Orthodontia",
                Category = "Dental",
                Provider = "Delta Dental",
                Description = "100% preventive care coverage plus annual orthodontic and major restorative benefits.",
                EmployerMonthlyContribution = 65m,
                EmployeeMonthlyContribution = 18m,
                IsActive = true,
            };
            var retire = new BenefitPlan
            {
                Code = "RET-401K",
                Name = "OceanFuture 401(k) Match",
                Category = "Retirement",
                Provider = "Fidelity Workplace",
                Description = "Dollar-for-dollar employer match up to 5% of eligible base compensation with immediate vesting.",
                EmployerMonthlyContribution = 450m,
                EmployeeMonthlyContribution = 0m,
                IsActive = true,
            };
            var wellness = new BenefitPlan
            {
                Code = "WEL-FIT",
                Name = "Modern Wellness & Gym Pass",
                Category = "Wellness",
                Provider = "Wellhub",
                Description = "Monthly studio fitness, mindfulness app, and nutrition coaching stipend.",
                EmployerMonthlyContribution = 90m,
                EmployeeMonthlyContribution = 15m,
                IsActive = true,
            };
            db.BenefitPlans.AddRange(med, dental, retire, wellness);
            await db.SaveChangesAsync(ct);

            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var maya = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1002", ct);
            if (aarav is not null)
            {
                db.BenefitEnrollments.AddRange(
                    new BenefitEnrollment
                    {
                        EmployeeId = aarav.Id,
                        BenefitPlanId = med.Id,
                        CoverageTier = CoverageTier.Family,
                        Status = BenefitEnrollmentStatus.Active,
                    },
                    new BenefitEnrollment
                    {
                        EmployeeId = aarav.Id,
                        BenefitPlanId = retire.Id,
                        CoverageTier = CoverageTier.Employee,
                        Status = BenefitEnrollmentStatus.Active,
                    }
                );
            }
            if (maya is not null)
            {
                db.BenefitEnrollments.Add(new BenefitEnrollment
                {
                    EmployeeId = maya.Id,
                    BenefitPlanId = med.Id,
                    CoverageTier = CoverageTier.EmployeeAndSpouse,
                    Status = BenefitEnrollmentStatus.Active,
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.WorkShiftAssignments.AnyAsync(ct))
        {
            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            var maya = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1002", ct);
            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            if (aarav is not null)
            {
                db.WorkShiftAssignments.Add(new WorkShiftAssignment
                {
                    EmployeeId = aarav.Id,
                    ShiftDate = today.AddDays(1),
                    ShiftType = "Day",
                    StartTime = "09:00",
                    EndTime = "17:30",
                    WorkLocation = "Bengaluru Hub",
                });
            }
            if (kenji is not null)
            {
                db.WorkShiftAssignments.Add(new WorkShiftAssignment
                {
                    EmployeeId = kenji.Id,
                    ShiftDate = today.AddDays(1),
                    ShiftType = "OnCall",
                    StartTime = "12:00",
                    EndTime = "20:00",
                    WorkLocation = "Remote On-Call",
                });
            }
            if (maya is not null)
            {
                db.WorkShiftAssignments.Add(new WorkShiftAssignment
                {
                    EmployeeId = maya.Id,
                    ShiftDate = today.AddDays(2),
                    ShiftType = "Morning",
                    StartTime = "08:00",
                    EndTime = "16:30",
                    WorkLocation = "New York HQ",
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.TrainingCourses.AnyAsync(ct))
        {
            var sec = new TrainingCourse
            {
                Code = "CMP-SOC2",
                Title = "Information Security & SOC 2 Compliance",
                Category = "Security",
                Description = "Annual data protection, phishing defense, and access governance certification.",
                DurationHours = 2,
                IsMandatory = true,
                ValidityMonths = 12,
            };
            var respect = new TrainingCourse
            {
                Code = "HR-RESPECT",
                Title = "Inclusive Workplace & Ethics",
                Category = "Compliance",
                Description = "Workplace conduct, bias awareness, and respectful collaboration standards.",
                DurationHours = 1,
                IsMandatory = true,
                ValidityMonths = 12,
            };
            var lead = new TrainingCourse
            {
                Code = "LDR-201",
                Title = "Practical Coaching for Engineering Managers",
                Category = "Leadership",
                Description = "Effective 1:1 frameworks, OKR calibration, and constructive career feedback.",
                DurationHours = 4,
                IsMandatory = false,
            };
            db.TrainingCourses.AddRange(sec, respect, lead);
            await db.SaveChangesAsync(ct);

            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            if (aarav is not null)
            {
                db.TrainingEnrollments.AddRange(
                    new TrainingEnrollment
                    {
                        CourseId = sec.Id,
                        EmployeeId = aarav.Id,
                        Status = TrainingStatus.Completed,
                        ProgressPercent = 100,
                        CompletedAtUtc = DateTime.UtcNow.AddDays(-12),
                        ExpiresOn = DateOnly.FromDateTime(DateTime.UtcNow).AddMonths(12),
                    },
                    new TrainingEnrollment
                    {
                        CourseId = respect.Id,
                        EmployeeId = aarav.Id,
                        Status = TrainingStatus.InProgress,
                        ProgressPercent = 50,
                    }
                );
            }
            if (kenji is not null)
            {
                db.TrainingEnrollments.Add(new TrainingEnrollment
                {
                    CourseId = lead.Id,
                    EmployeeId = kenji.Id,
                    Status = TrainingStatus.Assigned,
                    ProgressPercent = 25,
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.PulseSurveys.AnyAsync(ct))
        {
            var survey = new PulseSurvey
            {
                Title = "Q4 Hybrid Workplace & Support Pulse",
                Question = "How supported do you feel with your tools, workload, and team collaboration this quarter? (1 = Needs attention, 5 = Thriving)",
                IsActive = true,
                CreatedByName = "Maya Patel",
            };
            db.PulseSurveys.Add(survey);
            await db.SaveChangesAsync(ct);

            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            if (aarav is not null)
            {
                db.PulseSurveyResponses.Add(new PulseSurveyResponse
                {
                    SurveyId = survey.Id,
                    EmployeeId = aarav.Id,
                    Score = 5,
                    Comment = "Great engineering autonomy and fast onboarding!",
                });
            }
            if (kenji is not null)
            {
                db.PulseSurveyResponses.Add(new PulseSurveyResponse
                {
                    SurveyId = survey.Id,
                    EmployeeId = kenji.Id,
                    Score = 4,
                });
            }
            if (aarav is not null && kenji is not null)
            {
                db.PeerKudos.AddRange(
                    new PeerKudo
                    {
                        FromEmployeeId = kenji.Id,
                        ToEmployeeId = aarav.Id,
                        BadgeCategory = "Shipped Fast",
                        Message = "Delivered the Document Vault rollout with zero downtime and thoughtful tests.",
                    },
                    new PeerKudo
                    {
                        FromEmployeeId = aarav.Id,
                        ToEmployeeId = kenji.Id,
                        BadgeCategory = "Mentor",
                        Message = "Thank you for thorough architecture reviews and onboarding guidance!",
                    }
                );
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.DepartmentBudgets.AnyAsync(ct))
        {
            var depts = await db.Departments.OrderBy(d => d.Code).ToListAsync(ct);
            foreach (var d in depts)
            {
                var (cap, budget, note) = d.Code switch
                {
                    "ENG" => (6, 950000m, "Core platform & reliability engineering capacity plan"),
                    "DES" => (3, 360000m, "Design system & product experience studio"),
                    "HR" => (3, 320000m, "People operations, talent acquisition & compliance"),
                    "FIN" => (3, 350000m, "Payroll, FP&A and audit governance"),
                    _ => (4, 400000m, "Annual department operating budget"),
                };
                db.DepartmentBudgets.Add(new DepartmentBudget
                {
                    DepartmentId = d.Id,
                    FiscalYear = 2026,
                    HeadcountCap = cap,
                    AnnualCompensationBudget = budget,
                    Notes = note,
                });
            }
            await db.SaveChangesAsync(ct);
        }

        if (!await db.WebhookSubscriptions.AnyAsync(ct))
        {
            var ledgerHook = new WebhookSubscription
            {
                Name = "ERP Payroll Ledger Sync",
                TargetUrl = "https://httpbin.org/post",
                EventType = "payroll.disbursed",
                SecretKey = "whsec_oceanhr_erp_ledger_demo_2026",
                IsActive = true,
                LastTriggeredAtUtc = DateTime.UtcNow.AddDays(-2),
            };
            var onboardingHook = new WebhookSubscription
            {
                Name = "Identity Provisioning Bridge",
                TargetUrl = "https://httpbin.org/post",
                EventType = "employee.onboarded",
                SecretKey = "whsec_oceanhr_idp_sync_demo_2026",
                IsActive = true,
            };
            db.WebhookSubscriptions.AddRange(ledgerHook, onboardingHook);
            await db.SaveChangesAsync(ct);

            db.WebhookDeliveryLogs.Add(new WebhookDeliveryLog
            {
                SubscriptionId = ledgerHook.Id,
                EventType = "payroll.disbursed",
                PayloadJson = "{\"event\":\"payroll.disbursed\",\"period\":\"2026-12\",\"totalGross\":76583.33}",
                ResponseStatusCode = 200,
                IsSuccess = true,
                ResponseSummary = "Accepted by ledger sync endpoint",
                DeliveredAtUtc = DateTime.UtcNow.AddDays(-2),
            });
            await db.SaveChangesAsync(ct);
        }

        if (!await db.Projects.AnyAsync(ct))
        {
            var engDept = await db.Departments.FirstOrDefaultAsync(d => d.Code == "ENG", ct);
            var desDept = await db.Departments.FirstOrDefaultAsync(d => d.Code == "DES", ct);
            var kenji = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-0102", ct);
            var aarav = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1001", ct);
            var priya = await db.Employees.FirstOrDefaultAsync(e => e.EmployeeCode == "EMP-1003", ct);

            if (engDept is not null)
            {
                var p1 = new Project
                {
                    Code = "PRJ-101",
                    Name = "Core Payroll Cloud Modernization",
                    ClientName = "Enterprise Platform",
                    DepartmentId = engDept.Id,
                    LeadEmployeeId = kenji?.Id,
                    Status = "Active",
                    Priority = "Critical",
                    StartDate = new DateOnly(2026, 10, 1),
                    EndDate = new DateOnly(2027, 3, 31),
                    AllocatedBudget = 420000m,
                    Description = "Multi-region payroll engine, tax rule hooks, and automated disbursements.",
                };
                var p2 = new Project
                {
                    Code = "PRJ-102",
                    Name = "OceanSlate Design System v6",
                    ClientName = "Internal Product Studio",
                    DepartmentId = desDept?.Id ?? engDept.Id,
                    LeadEmployeeId = priya?.Id,
                    Status = "Active",
                    Priority = "High",
                    StartDate = new DateOnly(2026, 11, 1),
                    EndDate = new DateOnly(2027, 2, 28),
                    AllocatedBudget = 185000m,
                    Description = "Tokenized component library, accessible grids, and executive visualizations.",
                };
                var p3 = new Project
                {
                    Code = "PRJ-103",
                    Name = "Self-Service Mobile Hub",
                    ClientName = "Global People Ops",
                    DepartmentId = engDept.Id,
                    LeadEmployeeId = aarav?.Id,
                    Status = "Planned",
                    Priority = "Medium",
                    StartDate = new DateOnly(2027, 1, 15),
                    EndDate = new DateOnly(2027, 5, 30),
                    AllocatedBudget = 240000m,
                    Description = "Responsive shift swaps, expense receipt capture, and leave approvals.",
                };
                db.Projects.AddRange(p1, p2, p3);
                await db.SaveChangesAsync(ct);

                var allocs = new List<ProjectAllocation>();
                if (aarav is not null)
                {
                    allocs.Add(new ProjectAllocation
                    {
                        ProjectId = p1.Id,
                        EmployeeId = aarav.Id,
                        RoleOnProject = "Lead Frontend Architect",
                        AllocationPercent = 60,
                        BillableType = "Billable",
                        HourlyRate = 145m,
                        StartDate = new DateOnly(2026, 10, 1),
                        EndDate = new DateOnly(2027, 3, 31),
                        IsActive = true,
                        Notes = "Owns UI shell & Storybook component delivery",
                    });
                    allocs.Add(new ProjectAllocation
                    {
                        ProjectId = p2.Id,
                        EmployeeId = aarav.Id,
                        RoleOnProject = "Design Systems Advisor",
                        AllocationPercent = 20,
                        BillableType = "Internal R&D",
                        StartDate = new DateOnly(2026, 11, 1),
                        EndDate = new DateOnly(2027, 2, 28),
                        IsActive = true,
                    });
                }
                if (priya is not null)
                {
                    allocs.Add(new ProjectAllocation
                    {
                        ProjectId = p2.Id,
                        EmployeeId = priya.Id,
                        RoleOnProject = "Design Lead",
                        AllocationPercent = 100,
                        BillableType = "Internal R&D",
                        StartDate = new DateOnly(2026, 11, 1),
                        EndDate = new DateOnly(2027, 2, 28),
                        IsActive = true,
                    });
                }
                if (kenji is not null)
                {
                    allocs.Add(new ProjectAllocation
                    {
                        ProjectId = p1.Id,
                        EmployeeId = kenji.Id,
                        RoleOnProject = "Engineering Sponsor",
                        AllocationPercent = 40,
                        BillableType = "Billable",
                        HourlyRate = 185m,
                        StartDate = new DateOnly(2026, 10, 1),
                        EndDate = new DateOnly(2027, 3, 31),
                        IsActive = true,
                    });
                }
                if (allocs.Count > 0)
                {
                    db.ProjectAllocations.AddRange(allocs);
                    await db.SaveChangesAsync(ct);
                }
            }
        }

            if (!await db.ProjectTimeEntries.AnyAsync(ct))
            {
                var seededProjects = await db.Projects.AsNoTracking().ToListAsync(ct);
                var seededEmps = await db.Employees.AsNoTracking().Where(e => e.IsActive).ToListAsync(ct);
                var prj1 = seededProjects.FirstOrDefault(p => p.Code == "PRJ-101");
                var prj2 = seededProjects.FirstOrDefault(p => p.Code == "PRJ-102");
                var e1 = seededEmps.FirstOrDefault(e => e.Email == "aarav.mehta@oceanslate.io") ?? seededEmps.FirstOrDefault();
                var e2 = seededEmps.FirstOrDefault(e => e.Email == "kenji.sato@oceanslate.io") ?? seededEmps.Skip(1).FirstOrDefault();
                var timeSeeds = new List<ProjectTimeEntry>();
                if (prj1 is not null && e1 is not null)
                {
                    timeSeeds.Add(new ProjectTimeEntry
                    {
                        ProjectId = prj1.Id,
                        EmployeeId = e1.Id,
                        WeekStartDate = new DateOnly(2026, 12, 14),
                        BillableHours = 30m,
                        InternalHours = 4m,
                        HourlyRate = 165m,
                        BillableAmount = 4950m,
                        Status = "Approved",
                        Notes = "Core platform identity gateway migration",
                        ReviewerNotes = "Approved for December billing cycle",
                    });
                    timeSeeds.Add(new ProjectTimeEntry
                    {
                        ProjectId = prj1.Id,
                        EmployeeId = e1.Id,
                        WeekStartDate = new DateOnly(2026, 12, 21),
                        BillableHours = 28m,
                        InternalHours = 6m,
                        HourlyRate = 165m,
                        BillableAmount = 4620m,
                        Status = "Submitted",
                        Notes = "Failover load testing and observability rollout",
                    });
                }
                if (prj2 is not null && e2 is not null)
                {
                    timeSeeds.Add(new ProjectTimeEntry
                    {
                        ProjectId = prj2.Id,
                        EmployeeId = e2.Id,
                        WeekStartDate = new DateOnly(2026, 12, 21),
                        BillableHours = 34m,
                        InternalHours = 2m,
                        HourlyRate = 185m,
                        BillableAmount = 6290m,
                        Status = "Approved",
                        Notes = "Automated invoice ledger reconciliation pipeline",
                        ReviewerNotes = "Verified against client milestone",
                    });
                }
                if (timeSeeds.Count > 0)
                {
                    db.ProjectTimeEntries.AddRange(timeSeeds);
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.EmployeeSkills.AnyAsync(ct))
            {
                var emps = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).ToListAsync(ct);
                var skillSeeds = new List<EmployeeSkill>();
                foreach (var emp in emps)
                {
                    var role = emp.Role.ToLowerInvariant();
                    if (role.Contains("frontend") || role.Contains("architect") || role.Contains("software"))
                    {
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "React 19", Category = "Frontend", ProficiencyLevel = 4, YearsExperience = 6.5m, IsVerified = true, VerifiedBy = "Engineering Director", CertificationName = "Meta Frontend Architect" });
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "TypeScript", Category = "Frontend", ProficiencyLevel = 4, YearsExperience = 6.0m, IsVerified = true, VerifiedBy = "Engineering Director" });
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "C# / .NET", Category = "Backend", ProficiencyLevel = 3, YearsExperience = 4.0m, IsVerified = true, VerifiedBy = "Tech Lead" });
                    }
                    else if (role.Contains("design"))
                    {
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "Figma Design Systems", Category = "Design & Product", ProficiencyLevel = 4, YearsExperience = 5.5m, IsVerified = true, VerifiedBy = "Product Director" });
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "WCAG Accessibility", Category = "Design & Product", ProficiencyLevel = 3, YearsExperience = 3.5m, IsVerified = true, VerifiedBy = "QA Lead", CertificationName = "IAAP CPACC" });
                    }
                    else if (role.Contains("finance") || role.Contains("payroll"))
                    {
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "Financial Modeling", Category = "Finance & Ops", ProficiencyLevel = 4, YearsExperience = 7.0m, IsVerified = true, VerifiedBy = "CFO Office", CertificationName = "CPA" });
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "Compliance Auditing", Category = "Security", ProficiencyLevel = 3, YearsExperience = 4.5m, IsVerified = false });
                    }
                    else
                    {
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "Workforce Analytics", Category = "Data & AI", ProficiencyLevel = 4, YearsExperience = 6.0m, IsVerified = true, VerifiedBy = "CHRO" });
                        skillSeeds.Add(new EmployeeSkill { EmployeeId = emp.Id, SkillName = "Program Leadership", Category = "Leadership", ProficiencyLevel = 4, YearsExperience = 8.0m, IsVerified = true, VerifiedBy = "Executive Board", CertificationName = "SHRM-SCP" });
                    }
                }
                if (skillSeeds.Count > 0)
                {
                    db.EmployeeSkills.AddRange(skillSeeds);
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.TravelRequests.AnyAsync(ct))
            {
                var seededEmps = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).ToListAsync(ct);
                var t1Emp = seededEmps.FirstOrDefault(e => e.Email == "kenji.sato@oceanslate.io") ?? seededEmps.FirstOrDefault();
                var t2Emp = seededEmps.FirstOrDefault(e => e.Email == "priya.nair@oceanslate.io") ?? seededEmps.Skip(1).FirstOrDefault();
                var travelSeeds = new List<TravelRequest>();
                if (t1Emp is not null)
                {
                    travelSeeds.Add(new TravelRequest
                    {
                        EmployeeId = t1Emp.Id,
                        TripTitle = "APAC Cloud Architecture Summit",
                        Destination = "Tokyo, Japan",
                        StartDate = new DateOnly(2026, 12, 28),
                        EndDate = new DateOnly(2026, 12, 31),
                        TravelDays = 4,
                        Currency = "JPY",
                        PerDiemDailyRate = 14000m,
                        PerDiemTotalLocal = 56000m,
                        AdvanceRequestedLocal = 45000m,
                        ExchangeRateToUsd = 0.0067m,
                        ApprovedAdvanceUsd = 301.50m,
                        EstimatedTotalUsd = 676.70m,
                        ProjectCode = "PRJ-101",
                        Status = "Approved",
                        Notes = "Onsite infrastructure review with APAC datacenter leads",
                        ReviewerNotes = "Approved under Q4 regional travel policy",
                        DecidedAtUtc = DateTime.UtcNow.AddDays(-2),
                    });
                }
                if (t2Emp is not null)
                {
                    travelSeeds.Add(new TravelRequest
                    {
                        EmployeeId = t2Emp.Id,
                        TripTitle = "EMEA Design Systems Workshop",
                        Destination = "London, United Kingdom",
                        StartDate = new DateOnly(2027, 1, 14),
                        EndDate = new DateOnly(2027, 1, 18),
                        TravelDays = 5,
                        Currency = "GBP",
                        PerDiemDailyRate = 95m,
                        PerDiemTotalLocal = 475m,
                        AdvanceRequestedLocal = 300m,
                        ExchangeRateToUsd = 1.27m,
                        ApprovedAdvanceUsd = 0m,
                        EstimatedTotalUsd = 984.25m,
                        ProjectCode = "PRJ-102",
                        Status = "Pending",
                        Notes = "Enterprise UX design discovery sessions with UK banking team",
                    });
                }
                if (travelSeeds.Count > 0)
                {
                    db.TravelRequests.AddRange(travelSeeds);
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.SuccessionPlans.AnyAsync(ct))
            {
                var emps = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).ToListAsync(ct);
                var s1 = emps.FirstOrDefault(e => e.Email == "aarav.mehta@oceanslate.io") ?? emps.FirstOrDefault();
                var s2 = emps.FirstOrDefault(e => e.Email == "kenji.sato@oceanslate.io") ?? emps.Skip(1).FirstOrDefault();
                var s3 = emps.FirstOrDefault(e => e.Email == "priya.nair@oceanslate.io") ?? emps.Skip(2).FirstOrDefault();
                var plans = new List<SuccessionPlan>();
                if (s1 is not null)
                {
                    plans.Add(new SuccessionPlan
                    {
                        EmployeeId = s1.Id,
                        TargetRoleTitle = "VP of Engineering",
                        PerformanceTier = 3,
                        PotentialTier = 3,
                        ReadinessHorizon = "Ready Now",
                        RetentionRisk = "Low",
                        BackupEmployeeId = s2?.Id != s1.Id ? s2?.Id : null,
                        DevelopmentFocus = "Executive architecture governance & multi-region delivery scaling",
                    });
                }
                if (s2 is not null && s2.Id != s1?.Id)
                {
                    plans.Add(new SuccessionPlan
                    {
                        EmployeeId = s2.Id,
                        TargetRoleTitle = "Director of Platform Engineering",
                        PerformanceTier = 3,
                        PotentialTier = 2,
                        ReadinessHorizon = "Ready Now",
                        RetentionRisk = "Low",
                        BackupEmployeeId = s1?.Id,
                        DevelopmentFocus = "Budget accountability & cross-functional staffing",
                    });
                }
                if (s3 is not null && s3.Id != s1?.Id && s3.Id != s2?.Id)
                {
                    plans.Add(new SuccessionPlan
                    {
                        EmployeeId = s3.Id,
                        TargetRoleTitle = "Head of Product Design",
                        PerformanceTier = 2,
                        PotentialTier = 3,
                        ReadinessHorizon = "6-12 Months",
                        RetentionRisk = "High",
                        DevelopmentFocus = "Executive design storytelling & design ops mentorship",
                    });
                }
                if (plans.Count > 0)
                {
                    db.SuccessionPlans.AddRange(plans);
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.AttendanceRegularizations.AnyAsync(ct))
            {
                var e1 = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).FirstOrDefaultAsync(ct);
                var e2 = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).Skip(1).FirstOrDefaultAsync(ct);
                if (e1 is not null)
                {
                    db.AttendanceRegularizations.Add(new AttendanceRegularization
                    {
                        EmployeeId = e1.Id,
                        WorkDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-2)),
                        RequestType = "MissedPunch",
                        RequestedCheckIn = "09:15",
                        RequestedCheckOut = "18:30",
                        RequestedHours = 9.25m,
                        LocationLabel = "HQ Office Wi-Fi",
                        Reason = "Badge scanner maintenance during morning entry",
                        Status = "Pending",
                    });
                }
                if (e2 is not null && !await db.CompOffCredits.AnyAsync(ct))
                {
                    db.CompOffCredits.Add(new CompOffCredit
                    {
                        EmployeeId = e2.Id,
                        WorkedDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-6)),
                        HoursWorked = 7.5m,
                        DaysCredited = 1,
                        Reason = "Production release weekend on-call verification",
                        Status = "Pending",
                        ExpiresOn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(84)),
                    });
                }
                await db.SaveChangesAsync(ct);
            }

            if (!await db.TaxDeclarations.AnyAsync(ct))
            {
                var seeded = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).Take(2).ToListAsync(ct);
                if (seeded.Count > 0)
                {
                    db.TaxDeclarations.Add(new TaxDeclaration
                    {
                        EmployeeId = seeded[0].Id,
                        FiscalYear = 2026,
                        TaxRegime = "Old Regime (Exemptions)",
                        Section80CAmount = 1800m,
                        HraRentAnnual = 3600m,
                        MedicalInsuranceAmount = 600m,
                        NpsAndOtherAmount = 500m,
                        TotalDeclaredExemption = 6500m,
                        ProofReference = "FY26-Investment-Bundle.pdf",
                        Status = "Submitted",
                    });
                }
                if (seeded.Count > 1 && !await db.SalaryLoans.AnyAsync(ct))
                {
                    db.SalaryLoans.Add(new SalaryLoan
                    {
                        EmployeeId = seeded[1].Id,
                        LoanType = "Relocation Loan",
                        PrincipalAmount = 4800m,
                        TenureMonths = 6,
                        MonthlyEmi = 800m,
                        RemainingBalance = 4000m,
                        PaidInstallments = 1,
                        Reason = "Regional office relocation & housing deposit",
                        Status = "Active",
                        DisbursedDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-30)),
                        ReviewerNotes = "Active EMI recovery via monthly payroll",
                    });
                }
                await db.SaveChangesAsync(ct);
            }

            if (!await db.OneOnOneMeetings.AnyAsync(ct))
            {
                var seeded = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).Take(2).ToListAsync(ct);
                if (seeded.Count >= 2)
                {
                    db.OneOnOneMeetings.Add(new OneOnOneMeeting
                    {
                        EmployeeId = seeded[0].Id,
                        ManagerEmployeeId = seeded[1].Id,
                        MeetingDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(2)),
                        Agenda = "Q1 Architecture Leadership & Cross-Team Ownership Sync",
                        ActionItems = "Prepare system reliability scorecard & mentee pairing plan",
                        MoodRating = 5,
                        Status = "Scheduled",
                    });
                    if (!await db.Feedback360Entries.AnyAsync(ct))
                    {
                        db.Feedback360Entries.Add(new Feedback360Entry
                        {
                            SubjectEmployeeId = seeded[0].Id,
                            ReviewerEmployeeId = seeded[1].Id,
                            RelationshipType = "Peer",
                            CycleLabel = "FY 2026 Q4",
                            Rating = 5,
                            Strengths = "Consistently elevates engineering standards and mentors new hires with clarity.",
                            GrowthAreas = "Delegate weekly triage rotations earlier in sprint planning.",
                            IsAnonymous = true,
                        });
                    }
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.OfficeGeoZones.AnyAsync(ct))
            {
                db.OfficeGeoZones.AddRange(
                    new OfficeGeoZone { Name = "NYC HQ Campus", City = "New York", Latitude = 40.7128, Longitude = -74.0060, RadiusMeters = 500, AllowedIpPrefix = "10.10." },
                    new OfficeGeoZone { Name = "London Tech Hub", City = "London", Latitude = 51.5072, Longitude = -0.1276, RadiusMeters = 500, AllowedIpPrefix = "10.20." },
                    new OfficeGeoZone { Name = "Bengaluru Delivery Center", City = "Bengaluru", Latitude = 12.9716, Longitude = 77.5946, RadiusMeters = 600, AllowedIpPrefix = "10.30." }
                );
                await db.SaveChangesAsync(ct);
            }

            if (!await db.AttendancePunches.AnyAsync(ct))
            {
                var firstEmp = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).FirstOrDefaultAsync(ct);
                if (firstEmp is not null)
                {
                    var today = DateOnly.FromDateTime(DateTime.UtcNow);
                    var baseTime = DateTime.UtcNow.Date.AddHours(9);
                    db.AttendancePunches.AddRange(
                        new AttendancePunch { EmployeeId = firstEmp.Id, WorkDate = today, PunchType = "IN", PunchTimeUtc = baseTime, Latitude = 40.7129, Longitude = -74.0059, GeoZoneName = "NYC HQ Campus", IsWithinGeofence = true, Source = "MobileGeo" },
                        new AttendancePunch { EmployeeId = firstEmp.Id, WorkDate = today, PunchType = "BreakStart", PunchTimeUtc = baseTime.AddHours(4), GeoZoneName = "NYC HQ Campus", IsWithinGeofence = true, Source = "Biometric" },
                        new AttendancePunch { EmployeeId = firstEmp.Id, WorkDate = today, PunchType = "BreakEnd", PunchTimeUtc = baseTime.AddHours(4.5), GeoZoneName = "NYC HQ Campus", IsWithinGeofence = true, Source = "Biometric" }
                    );
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.InterviewScorecards.AnyAsync(ct))
            {
                var claire = await db.CandidateApplications.AsNoTracking().FirstOrDefaultAsync(c => c.Email == "claire.dubois@example.com", ct);
                var nadia = await db.CandidateApplications.AsNoTracking().FirstOrDefaultAsync(c => c.Email == "nadia.benali@example.com", ct);
                if (claire is not null)
                {
                    db.InterviewScorecards.Add(new InterviewScorecard
                    {
                        CandidateId = claire.Id,
                        RoundName = "Portfolio & Systems Deep Dive",
                        InterviewerName = "Priya Nair",
                        TechnicalScore = 5,
                        CommunicationScore = 5,
                        ProblemSolvingScore = 5,
                        OverallRating = 5.0m,
                        Recommendation = "Strong Hire",
                        Notes = "Exceptional design systems mastery and executive storytelling.",
                    });
                    if (!await db.CandidateOfferPackages.AnyAsync(ct))
                    {
                        db.CandidateOfferPackages.Add(new CandidateOfferPackage
                        {
                            CandidateId = claire.Id,
                            AnnualCtc = 162000m,
                            BaseSalary = 140000m,
                            VariablePay = 14000m,
                            SigningBonus = 8000m,
                            ProposedJoiningDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(21),
                            Status = "Sent",
                            PreBoardingProgressPercent = 50,
                            PreBoardingNotes = "Welcome kit dispatched; laptop model confirmed.",
                            SentAtUtc = DateTime.UtcNow.AddDays(-1),
                        });
                    }
                    if (!await db.CandidateBgvChecks.AnyAsync(ct))
                    {
                        db.CandidateBgvChecks.AddRange(
                            new CandidateBgvCheck { CandidateId = claire.Id, CheckType = "Identity Verification", VendorName = "Checkr Enterprise", Status = "Cleared", Remarks = "Government ID matched", VerifiedAtUtc = DateTime.UtcNow.AddDays(-1) },
                            new CandidateBgvCheck { CandidateId = claire.Id, CheckType = "Prior Employment", VendorName = "Checkr Enterprise", Status = "InProgress", Remarks = "Employer confirmation queued" },
                            new CandidateBgvCheck { CandidateId = claire.Id, CheckType = "Education Credentials", VendorName = "Checkr Enterprise", Status = "Cleared", Remarks = "University degree verified", VerifiedAtUtc = DateTime.UtcNow },
                            new CandidateBgvCheck { CandidateId = claire.Id, CheckType = "Criminal Background", VendorName = "Checkr Enterprise", Status = "Cleared", Remarks = "No adverse findings", VerifiedAtUtc = DateTime.UtcNow }
                        );
                    }
                }
                if (nadia is not null)
                {
                    db.InterviewScorecards.Add(new InterviewScorecard
                    {
                        CandidateId = nadia.Id,
                        RoundName = "Distributed Systems Architecture",
                        InterviewerName = "Kenji Sato",
                        TechnicalScore = 5,
                        CommunicationScore = 4,
                        ProblemSolvingScore = 5,
                        OverallRating = 4.67m,
                        Recommendation = "Hire",
                        Notes = "Solid failover and low-latency caching design.",
                    });
                }
                await db.SaveChangesAsync(ct);
            }

            if (!await db.MeritCycleNominations.AnyAsync(ct))
            {
                var seeded = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).Take(2).ToListAsync(ct);
                if (seeded.Count >= 1)
                {
                    var e1 = seeded[0];
                    db.MeritCycleNominations.Add(new MeritCycleNomination
                    {
                        EmployeeId = e1.Id,
                        CycleLabel = "FY 2026 Annual Merit",
                        CurrentSalary = e1.BaseSalary,
                        MeritIncreasePercent = 8.0m,
                        BonusAmount = 9500m,
                        ProposedNewSalary = decimal.Round(e1.BaseSalary * 1.08m, 2),
                        CompaRatioPercent = 102.5m,
                        CalibrationRating = 5,
                        Justification = "Consistent high-impact architectural leadership across core HR & payroll modules.",
                        Status = "Calibrated",
                    });
                    if (seeded.Count >= 2 && !await db.PerformanceImprovementPlans.AnyAsync(ct))
                    {
                        var start = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-18);
                        db.PerformanceImprovementPlans.Add(new PerformanceImprovementPlan
                        {
                            EmployeeId = seeded[1].Id,
                            CoachEmployeeId = seeded[0].Id,
                            Title = "Sprint Delivery Predictability & Code Review SLA Plan",
                            DurationDays = 60,
                            StartDate = start,
                            TargetEndDate = start.AddDays(60),
                            MilestonesSummary = "30d: <24h PR turnaround · 60d: Zero carryover sprint commitments",
                            ProgressPercent = 45,
                            OutcomeNotes = "Week 3 check-in positive; PR velocity improved by 30%.",
                            Status = "OnTrack",
                        });
                    }
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.LegalEntityUnits.AnyAsync(ct))
            {
                db.LegalEntityUnits.AddRange(
                    new LegalEntityUnit { Code = "ENT-US", Name = "OceanSlate Inc. USA", Country = "United States", Currency = "USD", CostCenterCode = "CC-100", TaxRegistrationId = "US-EIN-88-4012901" },
                    new LegalEntityUnit { Code = "ENT-UK", Name = "OceanSlate UK Ltd", Country = "United Kingdom", Currency = "GBP", CostCenterCode = "CC-240", TaxRegistrationId = "UK-CRN-12908452" },
                    new LegalEntityUnit { Code = "ENT-IN", Name = "OceanSlate India Pvt Ltd", Country = "India", Currency = "INR", CostCenterCode = "CC-410", TaxRegistrationId = "IN-GST-29AAACO1234Z1" }
                );
                await db.SaveChangesAsync(ct);
            }

            if (!await db.ContingentContractors.AnyAsync(ct))
            {
                var engCDept = await db.Departments.AsNoTracking().FirstOrDefaultAsync(d => d.Code == "ENG", ct);
                var desCDept = await db.Departments.AsNoTracking().FirstOrDefaultAsync(d => d.Code == "DES", ct);
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                db.ContingentContractors.AddRange(
                    new ContingentContractor
                    {
                        ContractorCode = "CTR-201",
                        FullName = "Devon Mercer",
                        AgencyName = "CyberGuild Staffing",
                        Email = "devon.mercer@cyber-contractor.io",
                        SpecialtyRole = "Cloud Security Architect",
                        DepartmentId = engCDept?.Id,
                        HourlyOrDailyRate = 145m,
                        RateUnit = "Hourly",
                        StartDate = today.AddDays(-150),
                        ContractEndDate = today.AddDays(18),
                        Status = "ExpiringSoon",
                    },
                    new ContingentContractor
                    {
                        ContractorCode = "CTR-202",
                        FullName = "Sora Takahashi",
                        AgencyName = "StudioPulse Collective",
                        Email = "sora.t@studiopulse.design",
                        SpecialtyRole = "Brand Motion Designer",
                        DepartmentId = desCDept?.Id ?? engCDept?.Id,
                        HourlyOrDailyRate = 920m,
                        RateUnit = "Daily",
                        StartDate = today.AddDays(-45),
                        ContractEndDate = today.AddDays(120),
                        Status = "Active",
                    }
                );
                await db.SaveChangesAsync(ct);
            }

            if (!await db.EmployeeJobChanges.AnyAsync(ct))
            {
                var emp = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).FirstOrDefaultAsync(ct);
                if (emp is not null)
                {
                    db.EmployeeJobChanges.Add(new EmployeeJobChange
                    {
                        EmployeeId = emp.Id,
                        ChangeType = "Promotion",
                        PreviousRole = "Senior Frontend Engineer",
                        NewRole = emp.Role,
                        PreviousDepartmentName = "Engineering",
                        NewDepartmentName = "Engineering",
                        PreviousLocation = emp.Location,
                        NewLocation = emp.Location,
                        CostCenterCode = "CC-100",
                        EffectiveDate = DateOnly.FromDateTime(DateTime.UtcNow).AddMonths(-6),
                        Reason = "Annual technical track progression and architecture ownership",
                        ChangedBy = "Maya Patel",
                    });
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.HrWikiArticles.AnyAsync(ct))
            {
                db.HrWikiArticles.AddRange(
                    new HrWikiArticle
                    {
                        Slug = "annual-leave-carry-forward",
                        Title = "Annual Leave Carry-Forward & Year-End Encashment Policy",
                        Category = "Leave & Time Off",
                        Summary = "Understand how unused paid time off rolls into the new calendar year and maximum encashment caps.",
                        ContentBody = "Full-time employees may carry forward up to 10 unused annual leave days at calendar year-end. Remaining excess days are eligible for automated encashment upon payroll cycle close.",
                        AuthorName = "Maya Patel",
                        HelpfulVotes = 18,
                    },
                    new HrWikiArticle
                    {
                        Slug = "tax-regime-declaration-guide",
                        Title = "Annual Tax Regime & Investment Declaration Deadlines",
                        Category = "Payroll & Tax",
                        Summary = "How to choose tax exemptions, submit insurance proofs, and preview monthly withholding.",
                        ContentBody = "Submit declarations under Compensation > Tax & Loans before the quarterly payroll cut-off. HR verifies uploaded proofs within 3 business days.",
                        AuthorName = "Elena Rostova",
                        HelpfulVotes = 24,
                    },
                    new HrWikiArticle
                    {
                        Slug = "hybrid-stipend-and-per-diem",
                        Title = "Hybrid Ergonomic Stipend & Multi-Currency Travel Per Diem",
                        Category = "Travel & Expense",
                        Summary = "Reimbursement tiers for home-office equipment and international business travel allowances.",
                        ContentBody = "Employees receive up to $600 annually for ergonomic hardware and daily location-based per diem rates for approved trips in USD, EUR, GBP, INR, and JPY.",
                        AuthorName = "Maya Patel",
                        HelpfulVotes = 15,
                    }
                );
                await db.SaveChangesAsync(ct);
            }

            if (!await db.DocumentESignPackets.AnyAsync(ct))
            {
                var seededEmps = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).Take(2).ToListAsync(ct);
                if (seededEmps.Count >= 1)
                {
                    db.DocumentESignPackets.Add(new DocumentESignPacket
                    {
                        EmployeeId = seededEmps[0].Id,
                        Title = "2027 Hybrid Work & Information Security Policy Acknowledgment",
                        DocumentCategory = "Policy Agreement",
                        SignerName = seededEmps[0].FullName,
                        SignerEmail = seededEmps[0].Email,
                        Status = "Pending Signature",
                        Notes = "Annual compliance acknowledgment due before Q1.",
                    });
                    if (seededEmps.Count >= 2)
                    {
                        db.DocumentESignPackets.Add(new DocumentESignPacket
                        {
                            EmployeeId = seededEmps[1].Id,
                            Title = "Updated Intellectual Property & Confidentiality Addendum",
                            DocumentCategory = "Compliance",
                            SignerName = seededEmps[1].FullName,
                            SignerEmail = seededEmps[1].Email,
                            Status = "Signed",
                            SignatureText = seededEmps[1].FullName,
                            SignedAtUtc = DateTime.UtcNow.AddDays(-2),
                            Notes = "Countersigned digitally.",
                        });
                    }
                    await db.SaveChangesAsync(ct);
                }
            }

            if (!await db.AttritionInterventions.AnyAsync(ct))
            {
                var firstActive = await db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.EmployeeCode).FirstOrDefaultAsync(ct);
                if (firstActive is not null)
                {
                    db.AttritionInterventions.Add(new AttritionIntervention
                    {
                        EmployeeId = firstActive.Id,
                        RiskScoreAtCreation = 56,
                        RiskTierAtCreation = "High",
                        ActionType = "Stay Interview",
                        OwnerName = "Maya Patel",
                        TargetDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(7),
                        Notes = "Proactive Q1 career growth and compensation alignment check-in.",
                        Status = "InProgress",
                    });
                    await db.SaveChangesAsync(ct);
                }
            }

            // Multi-tenant Platform Catalog & Demo Tenants Seeding
            var oceanId = TenantConstants.DefaultTenantId;
            var apexId = new Guid("22222222-2222-2222-2222-222222222222");

            if (!await db.Tenants.IgnoreQueryFilters().AnyAsync(t => t.Id == oceanId, ct))
            {
                db.Tenants.Add(new Tenant
                {
                    Id = oceanId,
                    Slug = TenantConstants.DefaultTenantSlug,
                    Name = "OceanSlate Inc.",
                    PrimaryDomain = "oceanslate.io",
                    PlanTier = "Enterprise",
                    MaxEmployees = 250,
                    Status = "Active",
                    EnabledModulesJson = "[\"Core HR\",\"Payroll\",\"Recruitment\",\"Performance\",\"Projects\",\"Attrition Radar\",\"Attendance\",\"Leaves\"]",
                });
                await db.SaveChangesAsync(ct);
            }

            if (!await db.Tenants.IgnoreQueryFilters().AnyAsync(t => t.Id == apexId, ct))
            {
                db.Tenants.Add(new Tenant
                {
                    Id = apexId,
                    Slug = "apex",
                    Name = "Apex Dynamics",
                    PrimaryDomain = "apexdynamics.io",
                    PlanTier = "Growth",
                    MaxEmployees = 120,
                    Status = "Active",
                    EnabledModulesJson = "[\"Core HR\",\"Payroll\",\"Recruitment\",\"Performance\",\"Attendance\",\"Leaves\"]",
                });
                await db.SaveChangesAsync(ct);
            }

            if (!await db.UserAccounts.IgnoreQueryFilters().AnyAsync(u => u.IsPlatformAdmin, ct))
            {
                var platformRole = await db.Roles.IgnoreQueryFilters()
                    .FirstOrDefaultAsync(r => r.TenantId == TenantConstants.PlatformTenantId && r.Code == "PLATFORM_ADMIN", ct);
                if (platformRole is null)
                {
                    platformRole = new AppRole
                    {
                        TenantId = TenantConstants.PlatformTenantId,
                        Name = "Platform Super Admin",
                        Code = "PLATFORM_ADMIN",
                        Description = "SaaS Vendor Control Plane Administrator across all customer tenants.",
                        PermissionsJson = JsonSerializer.Serialize(new[]
                        {
                            "platform.tenants.manage",
                            "users.manage",
                            "roles.manage",
                            "audit.view",
                        }),
                        IsSystem = true,
                    };
                    db.Roles.Add(platformRole);
                    await db.SaveChangesAsync(ct);
                }

                db.UserAccounts.Add(new UserAccount
                {
                    TenantId = TenantConstants.PlatformTenantId,
                    Username = "platform.admin",
                    Email = "platform@oceanhr.io",
                    DisplayName = "Nadia Vance (Vendor Super Admin)",
                    PasswordHash = PasswordHasher.Hash("OceanPlatform!2026"),
                    IsActive = true,
                    IsPlatformAdmin = true,
                    RoleId = platformRole.Id,
                });
                await db.SaveChangesAsync(ct);
            }

            if (!await db.Employees.IgnoreQueryFilters().AnyAsync(e => e.TenantId == apexId, ct))
            {
                var apexEng = new Department { TenantId = apexId, Name = "Apex Engineering", Code = "ENG", Description = "Core cloud engineering & SRE" };
                var apexOps = new Department { TenantId = apexId, Name = "People Operations", Code = "HR", Description = "Talent & workplace operations" };
                db.Departments.AddRange(apexEng, apexOps);
                await db.SaveChangesAsync(ct);

                var alex = new Employee
                {
                    TenantId = apexId,
                    EmployeeCode = "APX-101",
                    FirstName = "Alex",
                    LastName = "Chen",
                    FullName = "Alex Chen",
                    Email = "alex.chen@apexdynamics.io",
                    Role = "VP of People & Operations",
                    Location = "San Francisco",
                    BaseSalary = 175000m,
                    HireDate = DateOnly.FromDateTime(DateTime.UtcNow).AddMonths(-18),
                    DepartmentId = apexOps.Id,
                    AttendanceStatus = AttendanceStatus.Present,
                    IsActive = true,
                };
                var priyaApx = new Employee
                {
                    TenantId = apexId,
                    EmployeeCode = "APX-102",
                    FirstName = "Priya",
                    LastName = "Verma",
                    FullName = "Priya Verma",
                    Email = "priya.verma@apexdynamics.io",
                    Role = "Staff Systems Engineer",
                    Location = "Austin",
                    BaseSalary = 152000m,
                    HireDate = DateOnly.FromDateTime(DateTime.UtcNow).AddMonths(-22),
                    DepartmentId = apexEng.Id,
                    ManagerId = alex.Id,
                    AttendanceStatus = AttendanceStatus.Remote,
                    IsActive = true,
                };
                db.Employees.AddRange(alex, priyaApx);
                await db.SaveChangesAsync(ct);

                db.OrganizationPolicies.Add(new OrganizationPolicy
                {
                    TenantId = apexId,
                    OrganizationName = "Apex Dynamics",
                    FiscalYearLabel = "FY 2026",
                    AnnualLeaveQuota = 24,
                    SickLeaveQuota = 12,
                    IncomeTaxRatePercent = 16m,
                    BenefitRatePercent = 5m,
                    RulesWorkflowJson = HrmsPolicyRulesService.DefaultWorkflowJson,
                    PrimaryOperatorEmployeeId = alex.Id,
                });

                var apexSuperRole = new AppRole
                {
                    TenantId = apexId,
                    Name = "Super Admin",
                    Code = "SUPER_ADMIN",
                    Description = "Full Apex Dynamics tenant governance",
                    PermissionsJson = JsonSerializer.Serialize(PermissionCatalog.All.Select(p => p.Code)),
                    IsSystem = true,
                };
                var apexEmpRole = new AppRole
                {
                    TenantId = apexId,
                    Name = "Employee",
                    Code = "EMPLOYEE",
                    Description = "Self-service workspace access",
                    PermissionsJson = JsonSerializer.Serialize(new[]
                    {
                        "leaves.submit",
                        "expenses.submit",
                        "employees.view",
                    }),
                    IsSystem = true,
                };
                db.Roles.AddRange(apexSuperRole, apexEmpRole);
                await db.SaveChangesAsync(ct);

                db.UserAccounts.AddRange(
                    new UserAccount
                    {
                        TenantId = apexId,
                        Username = "alex.chen",
                        Email = "alex.chen@apexdynamics.io",
                        DisplayName = "Alex Chen",
                        PasswordHash = PasswordHasher.Hash("ApexHR!2026"),
                        IsActive = true,
                        RoleId = apexSuperRole.Id,
                        EmployeeId = alex.Id,
                    },
                    new UserAccount
                    {
                        TenantId = apexId,
                        Username = "priya.verma",
                        Email = "priya.verma@apexdynamics.io",
                        DisplayName = "Priya Verma",
                        PasswordHash = PasswordHasher.Hash("ApexHR!2026"),
                        IsActive = true,
                        RoleId = apexEmpRole.Id,
                        EmployeeId = priyaApx.Id,
                    });
                await db.SaveChangesAsync(ct);
            }
    }
}
