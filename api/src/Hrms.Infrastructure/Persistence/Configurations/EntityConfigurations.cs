using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Hrms.Infrastructure.Persistence.Configurations;

public sealed class TenantConfiguration : IEntityTypeConfiguration<Tenant>
{
    public void Configure(EntityTypeBuilder<Tenant> builder)
    {
        builder.ToTable("Tenants");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Slug).IsRequired().HasMaxLength(64);
        builder.HasIndex(t => t.Slug).IsUnique();
        builder.Property(t => t.Name).IsRequired().HasMaxLength(160);
        builder.Property(t => t.PrimaryDomain).HasMaxLength(120);
        builder.Property(t => t.PlanTier).IsRequired().HasMaxLength(40);
        builder.Property(t => t.Status).IsRequired().HasMaxLength(32);
        builder.Property(t => t.EnabledModulesJson).IsRequired();
    }
}

public sealed class DepartmentConfiguration : IEntityTypeConfiguration<Department>
{
    public void Configure(EntityTypeBuilder<Department> builder)
    {
        builder.ToTable("Departments");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Name).IsRequired().HasMaxLength(120);
        builder.Property(d => d.Code).IsRequired().HasMaxLength(32);
        builder.Property(d => d.Description).HasMaxLength(500);
        builder.HasIndex(d => new { d.TenantId, d.Code }).IsUnique();
    }
}

public sealed class EmployeeConfiguration : IEntityTypeConfiguration<Employee>
{
    public void Configure(EntityTypeBuilder<Employee> builder)
    {
        builder.ToTable("Employees");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.EmployeeCode).IsRequired().HasMaxLength(32);
        builder.Property(e => e.FirstName).IsRequired().HasMaxLength(80);
        builder.Property(e => e.MiddleName).HasMaxLength(80);
        builder.Property(e => e.LastName).IsRequired().HasMaxLength(80);
        builder.Property(e => e.FullName).IsRequired().HasMaxLength(200);
        builder.Property(e => e.Email).IsRequired().HasMaxLength(200);
        builder.Property(e => e.Role).IsRequired().HasMaxLength(140);
        builder.Property(e => e.Location).IsRequired().HasMaxLength(120);
        builder.Property(e => e.BaseSalary).HasPrecision(18, 2);
        builder.Property(e => e.AttendanceStatus).HasConversion<string>().HasMaxLength(32);
        builder.Property(e => e.AvatarBlobName).HasMaxLength(260);
        builder.Property(e => e.AvatarContentType).HasMaxLength(100);

        builder.HasIndex(e => new { e.TenantId, e.EmployeeCode }).IsUnique();
        builder.HasIndex(e => new { e.TenantId, e.Email }).IsUnique();

        builder.HasOne(e => e.Department)
            .WithMany(d => d.Employees)
            .HasForeignKey(e => e.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.Manager)
            .WithMany(m => m.DirectReports)
            .HasForeignKey(e => e.ManagerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class LeaveRequestConfiguration : IEntityTypeConfiguration<LeaveRequest>
{
    public void Configure(EntityTypeBuilder<LeaveRequest> builder)
    {
        builder.ToTable("LeaveRequests");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.LeaveType).HasConversion<string>().HasMaxLength(32);
        builder.Property(l => l.Status).HasConversion<string>().HasMaxLength(32);
        builder.Property(l => l.Reason).HasMaxLength(500);
        builder.Property(l => l.ReviewerName).HasMaxLength(160);
        builder.Property(l => l.DecisionNote).HasMaxLength(500);

        builder.HasOne(l => l.Employee)
            .WithMany(e => e.LeaveRequests)
            .HasForeignKey(l => l.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PayrollRecordConfiguration : IEntityTypeConfiguration<PayrollRecord>
{
    public void Configure(EntityTypeBuilder<PayrollRecord> builder)
    {
        builder.ToTable("PayrollRecords");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.GrossPay).HasPrecision(18, 2);
        builder.Property(p => p.OvertimePay).HasPrecision(18, 2);
        builder.Property(p => p.ReimbursementPay).HasPrecision(18, 2);
        builder.Property(p => p.AllowancesPay).HasPrecision(18, 2);
        builder.Property(p => p.TaxDeduction).HasPrecision(18, 2);
        builder.Property(p => p.BenefitDeduction).HasPrecision(18, 2);
        builder.Property(p => p.NetPay).HasPrecision(18, 2);

        builder.HasIndex(p => new { p.EmployeeId, p.Year, p.Month }).IsUnique();

        builder.HasOne(p => p.Employee)
            .WithMany(e => e.PayrollRecords)
            .HasForeignKey(p => p.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class OrganizationPolicyConfiguration : IEntityTypeConfiguration<OrganizationPolicy>
{
    public void Configure(EntityTypeBuilder<OrganizationPolicy> builder)
    {
        builder.ToTable("OrganizationPolicies");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.OrganizationName).IsRequired().HasMaxLength(120);
        builder.Property(p => p.FiscalYearLabel).IsRequired().HasMaxLength(32);
        builder.Property(p => p.IncomeTaxRatePercent).HasPrecision(5, 2);
        builder.Property(p => p.BenefitRatePercent).HasPrecision(5, 2);
        builder.Property(p => p.RulesWorkflowJson).IsRequired();

        builder.HasOne(p => p.PrimaryOperatorEmployee)
            .WithMany()
            .HasForeignKey(p => p.PrimaryOperatorEmployeeId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class OnboardingTaskConfiguration : IEntityTypeConfiguration<OnboardingTask>
{
    public void Configure(EntityTypeBuilder<OnboardingTask> builder)
    {
        builder.ToTable("OnboardingTasks");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(160);
        builder.Property(t => t.Category).IsRequired().HasMaxLength(64);

        builder.HasOne(t => t.Employee)
            .WithMany(e => e.OnboardingTasks)
            .HasForeignKey(t => t.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AppRoleConfiguration : IEntityTypeConfiguration<AppRole>
{
    public void Configure(EntityTypeBuilder<AppRole> builder)
    {
        builder.ToTable("Roles");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Name).IsRequired().HasMaxLength(100);
        builder.Property(r => r.Code).IsRequired().HasMaxLength(64);
        builder.Property(r => r.Description).HasMaxLength(400);
        builder.Property(r => r.PermissionsJson).IsRequired();
        builder.HasIndex(r => new { r.TenantId, r.Code }).IsUnique();
    }
}

public sealed class UserAccountConfiguration : IEntityTypeConfiguration<UserAccount>
{
    public void Configure(EntityTypeBuilder<UserAccount> builder)
    {
        builder.ToTable("UserAccounts");
        builder.HasKey(u => u.Id);
        builder.Property(u => u.Username).IsRequired().HasMaxLength(80);
        builder.Property(u => u.Email).IsRequired().HasMaxLength(200);
        builder.Property(u => u.DisplayName).IsRequired().HasMaxLength(160);
        builder.Property(u => u.PasswordHash).IsRequired().HasMaxLength(512);
        builder.Property(u => u.TwoFactorSecret).HasMaxLength(128);
        builder.HasIndex(u => new { u.TenantId, u.Username }).IsUnique();
        builder.HasIndex(u => new { u.TenantId, u.Email }).IsUnique();

        builder.HasOne(u => u.Role)
            .WithMany(r => r.Users)
            .HasForeignKey(u => u.RoleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(u => u.Employee)
            .WithMany()
            .HasForeignKey(u => u.EmployeeId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class AttendanceLogConfiguration : IEntityTypeConfiguration<AttendanceLog>
{
    public void Configure(EntityTypeBuilder<AttendanceLog> builder)
    {
        builder.ToTable("AttendanceLogs");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.TotalHours).HasPrecision(5, 2);
        builder.Property(a => a.OvertimeHours).HasPrecision(5, 2);
        builder.Property(a => a.WorkMode).IsRequired().HasMaxLength(32);
        builder.Property(a => a.Notes).HasMaxLength(400);
        builder.HasIndex(a => new { a.EmployeeId, a.WorkDate }).IsUnique();

        builder.HasOne(a => a.Employee)
            .WithMany()
            .HasForeignKey(a => a.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CompanyHolidayConfiguration : IEntityTypeConfiguration<CompanyHoliday>
{
    public void Configure(EntityTypeBuilder<CompanyHoliday> builder)
    {
        builder.ToTable("CompanyHolidays");
        builder.HasKey(h => h.Id);
        builder.Property(h => h.Name).IsRequired().HasMaxLength(140);
        builder.Property(h => h.Region).IsRequired().HasMaxLength(80);
    }
}

public sealed class EmployeeDocumentConfiguration : IEntityTypeConfiguration<EmployeeDocument>
{
    public void Configure(EntityTypeBuilder<EmployeeDocument> builder)
    {
        builder.ToTable("EmployeeDocuments");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Title).IsRequired().HasMaxLength(160);
        builder.Property(d => d.Category).IsRequired().HasMaxLength(64);
        builder.Property(d => d.FileName).IsRequired().HasMaxLength(260);
        builder.Property(d => d.ContentType).IsRequired().HasMaxLength(120);
        builder.Property(d => d.BlobName).IsRequired().HasMaxLength(260);
        builder.Property(d => d.UploadedBy).IsRequired().HasMaxLength(160);
        builder.Property(d => d.Status).HasConversion<int>();
        builder.Property(d => d.Notes).HasMaxLength(500);
        builder.Property(d => d.ReviewedBy).HasMaxLength(160);
        builder.Property(d => d.RejectionReason).HasMaxLength(500);

        builder.HasOne(d => d.Employee)
            .WithMany()
            .HasForeignKey(d => d.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class SalaryRevisionConfiguration : IEntityTypeConfiguration<SalaryRevision>
{
    public void Configure(EntityTypeBuilder<SalaryRevision> builder)
    {
        builder.ToTable("SalaryRevisions");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.PreviousSalary).HasPrecision(18, 2);
        builder.Property(s => s.NewSalary).HasPrecision(18, 2);
        builder.Property(s => s.Reason).IsRequired().HasMaxLength(300);
        builder.Property(s => s.ChangedBy).IsRequired().HasMaxLength(160);

        builder.HasOne(s => s.Employee)
            .WithMany()
            .HasForeignKey(s => s.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("AuditLogs");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.ActorName).IsRequired().HasMaxLength(160);
        builder.Property(a => a.ActorRole).IsRequired().HasMaxLength(100);
        builder.Property(a => a.Category).IsRequired().HasMaxLength(64);
        builder.Property(a => a.Action).IsRequired().HasMaxLength(80);
        builder.Property(a => a.TargetType).IsRequired().HasMaxLength(80);
        builder.Property(a => a.TargetId).HasMaxLength(120);
        builder.Property(a => a.TargetLabel).HasMaxLength(200);
        builder.Property(a => a.Summary).IsRequired().HasMaxLength(500);
        builder.Property(a => a.Severity).IsRequired().HasMaxLength(24);
        builder.HasIndex(a => a.CreatedAtUtc);
        builder.HasIndex(a => a.Category);
    }
}

public sealed class WorkspaceNotificationConfiguration : IEntityTypeConfiguration<WorkspaceNotification>
{
    public void Configure(EntityTypeBuilder<WorkspaceNotification> builder)
    {
        builder.ToTable("Notifications");
        builder.HasKey(n => n.Id);
        builder.Property(n => n.Title).IsRequired().HasMaxLength(160);
        builder.Property(n => n.Message).IsRequired().HasMaxLength(500);
        builder.Property(n => n.Category).IsRequired().HasMaxLength(48);
        builder.Property(n => n.Severity).IsRequired().HasMaxLength(24);
        builder.Property(n => n.TargetSection).HasMaxLength(48);
        builder.Property(n => n.TargetEntityId).HasMaxLength(120);
        builder.Property(n => n.DedupeKey).HasMaxLength(160);
        builder.HasIndex(n => new { n.RecipientUserId, n.IsRead, n.CreatedAtUtc });
    }
}

public sealed class ExpenseClaimConfiguration : IEntityTypeConfiguration<ExpenseClaim>
{
    public void Configure(EntityTypeBuilder<ExpenseClaim> builder)
    {
        builder.ToTable("ExpenseClaims");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(160);
        builder.Property(x => x.Category).IsRequired().HasMaxLength(64);
        builder.Property(x => x.Amount).HasPrecision(18, 2);
        builder.Property(x => x.Currency).IsRequired().HasMaxLength(12);
        builder.Property(x => x.Merchant).HasMaxLength(160);
        builder.Property(x => x.Notes).HasMaxLength(500);
        builder.Property(x => x.ReceiptBlobName).HasMaxLength(260);
        builder.Property(x => x.ReceiptFileName).HasMaxLength(260);
        builder.Property(x => x.ReceiptContentType).HasMaxLength(120);
        builder.Property(x => x.Status).HasConversion<int>();
        builder.Property(x => x.ReviewedBy).HasMaxLength(160);
        builder.Property(x => x.DecisionNote).HasMaxLength(500);

        builder.HasOne(x => x.Employee)
            .WithMany()
            .HasForeignKey(x => x.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class JobRequisitionConfiguration : IEntityTypeConfiguration<JobRequisition>
{
    public void Configure(EntityTypeBuilder<JobRequisition> builder)
    {
        builder.ToTable("JobRequisitions");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Title).IsRequired().HasMaxLength(160);
        builder.Property(r => r.Location).IsRequired().HasMaxLength(100);
        builder.Property(r => r.EmploymentType).IsRequired().HasMaxLength(48);
        builder.Property(r => r.TargetSalaryMin).HasPrecision(18, 2);
        builder.Property(r => r.TargetSalaryMax).HasPrecision(18, 2);
        builder.Property(r => r.Status).HasConversion<int>();
        builder.Property(r => r.Description).HasMaxLength(600);
        builder.HasOne(r => r.Department).WithMany().HasForeignKey(r => r.DepartmentId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class CandidateApplicationConfiguration : IEntityTypeConfiguration<CandidateApplication>
{
    public void Configure(EntityTypeBuilder<CandidateApplication> builder)
    {
        builder.ToTable("CandidateApplications");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.FirstName).IsRequired().HasMaxLength(80);
        builder.Property(c => c.MiddleName).HasMaxLength(80);
        builder.Property(c => c.LastName).IsRequired().HasMaxLength(80);
        builder.Property(c => c.FullName).IsRequired().HasMaxLength(200);
        builder.Property(c => c.Email).IsRequired().HasMaxLength(200);
        builder.Property(c => c.Phone).HasMaxLength(48);
        builder.Property(c => c.Stage).HasConversion<int>();
        builder.Property(c => c.Notes).HasMaxLength(500);
        builder.Property(c => c.ResumeBlobName).HasMaxLength(260);
        builder.Property(c => c.ResumeFileName).HasMaxLength(260);
        builder.Property(c => c.ResumeContentType).HasMaxLength(120);
        builder.HasOne(c => c.JobRequisition).WithMany().HasForeignKey(c => c.JobRequisitionId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PerformanceGoalConfiguration : IEntityTypeConfiguration<PerformanceGoal>
{
    public void Configure(EntityTypeBuilder<PerformanceGoal> builder)
    {
        builder.ToTable("PerformanceGoals");
        builder.HasKey(g => g.Id);
        builder.Property(g => g.Title).IsRequired().HasMaxLength(180);
        builder.Property(g => g.CycleLabel).IsRequired().HasMaxLength(48);
        builder.Property(g => g.MetricTarget).IsRequired().HasMaxLength(240);
        builder.Property(g => g.Status).HasConversion<int>();
        builder.Property(g => g.OwnerNote).HasMaxLength(500);
        builder.HasOne(g => g.Employee).WithMany().HasForeignKey(g => g.EmployeeId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PerformanceReviewConfiguration : IEntityTypeConfiguration<PerformanceReview>
{
    public void Configure(EntityTypeBuilder<PerformanceReview> builder)
    {
        builder.ToTable("PerformanceReviews");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.CycleLabel).IsRequired().HasMaxLength(48);
        builder.Property(r => r.SelfSummary).HasMaxLength(1000);
        builder.Property(r => r.ManagerFeedback).HasMaxLength(1000);
        builder.Property(r => r.Status).HasConversion<int>();
        builder.Property(r => r.ProposedSalaryIncreasePercent).HasPrecision(5, 2);
        builder.HasOne(r => r.Employee).WithMany().HasForeignKey(r => r.EmployeeId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CompanyAssetConfiguration : IEntityTypeConfiguration<CompanyAsset>
{
    public void Configure(EntityTypeBuilder<CompanyAsset> builder)
    {
        builder.ToTable("CompanyAssets");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.AssetTag).IsRequired().HasMaxLength(40);
        builder.HasIndex(a => new { a.TenantId, a.AssetTag }).IsUnique();
        builder.Property(a => a.Name).IsRequired().HasMaxLength(160);
        builder.Property(a => a.Category).IsRequired().HasMaxLength(48);
        builder.Property(a => a.SerialNumber).IsRequired().HasMaxLength(100);
        builder.Property(a => a.Status).HasConversion<int>();
        builder.Property(a => a.Notes).HasMaxLength(500);
        builder.HasOne(a => a.AssignedToEmployee)
            .WithMany()
            .HasForeignKey(a => a.AssignedToEmployeeId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class HrTicketConfiguration : IEntityTypeConfiguration<HrTicket>
{
    public void Configure(EntityTypeBuilder<HrTicket> builder)
    {
        builder.ToTable("HrTickets");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.TicketNumber).IsRequired().HasMaxLength(32);
        builder.HasIndex(t => new { t.TenantId, t.TicketNumber }).IsUnique();
        builder.Property(t => t.Title).IsRequired().HasMaxLength(180);
        builder.Property(t => t.Category).IsRequired().HasMaxLength(64);
        builder.Property(t => t.Priority).HasConversion<int>();
        builder.Property(t => t.Status).HasConversion<int>();
        builder.Property(t => t.Description).IsRequired().HasMaxLength(1500);
        builder.Property(t => t.ResolutionNote).HasMaxLength(1000);
        builder.HasOne(t => t.Employee)
            .WithMany()
            .HasForeignKey(t => t.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CompanyAnnouncementConfiguration : IEntityTypeConfiguration<CompanyAnnouncement>
{
    public void Configure(EntityTypeBuilder<CompanyAnnouncement> builder)
    {
        builder.ToTable("CompanyAnnouncements");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Title).IsRequired().HasMaxLength(180);
        builder.Property(a => a.Body).IsRequired().HasMaxLength(2000);
        builder.Property(a => a.Category).IsRequired().HasMaxLength(48);
        builder.Property(a => a.PublishedByName).IsRequired().HasMaxLength(160);
    }
}

public sealed class BenefitPlanConfiguration : IEntityTypeConfiguration<BenefitPlan>
{
    public void Configure(EntityTypeBuilder<BenefitPlan> builder)
    {
        builder.ToTable("BenefitPlans");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.Code).IsRequired().HasMaxLength(32);
        builder.HasIndex(b => new { b.TenantId, b.Code }).IsUnique();
        builder.Property(b => b.Name).IsRequired().HasMaxLength(160);
        builder.Property(b => b.Category).IsRequired().HasMaxLength(48);
        builder.Property(b => b.Provider).IsRequired().HasMaxLength(120);
        builder.Property(b => b.Description).IsRequired().HasMaxLength(600);
        builder.Property(b => b.EmployerMonthlyContribution).HasPrecision(18, 2);
        builder.Property(b => b.EmployeeMonthlyContribution).HasPrecision(18, 2);
    }
}

public sealed class BenefitEnrollmentConfiguration : IEntityTypeConfiguration<BenefitEnrollment>
{
    public void Configure(EntityTypeBuilder<BenefitEnrollment> builder)
    {
        builder.ToTable("BenefitEnrollments");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.CoverageTier).HasConversion<int>();
        builder.Property(e => e.Status).HasConversion<int>();
        builder.HasIndex(e => new { e.EmployeeId, e.BenefitPlanId }).IsUnique();
        builder.HasOne(e => e.Employee)
            .WithMany()
            .HasForeignKey(e => e.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(e => e.BenefitPlan)
            .WithMany()
            .HasForeignKey(e => e.BenefitPlanId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class WorkShiftAssignmentConfiguration : IEntityTypeConfiguration<WorkShiftAssignment>
{
    public void Configure(EntityTypeBuilder<WorkShiftAssignment> builder)
    {
        builder.ToTable("WorkShiftAssignments");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.ShiftType).IsRequired().HasMaxLength(32);
        builder.Property(s => s.StartTime).IsRequired().HasMaxLength(12);
        builder.Property(s => s.EndTime).IsRequired().HasMaxLength(12);
        builder.Property(s => s.WorkLocation).IsRequired().HasMaxLength(120);
        builder.Property(s => s.Notes).HasMaxLength(400);
        builder.HasOne(s => s.Employee)
            .WithMany()
            .HasForeignKey(s => s.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ShiftSwapRequestConfiguration : IEntityTypeConfiguration<ShiftSwapRequest>
{
    public void Configure(EntityTypeBuilder<ShiftSwapRequest> builder)
    {
        builder.ToTable("ShiftSwapRequests");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Reason).IsRequired().HasMaxLength(500);
        builder.Property(r => r.Status).HasConversion<int>();
        builder.Property(r => r.DecisionNote).HasMaxLength(500);
        builder.HasOne(r => r.ShiftAssignment)
            .WithMany()
            .HasForeignKey(r => r.ShiftAssignmentId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(r => r.RequestedByEmployee)
            .WithMany()
            .HasForeignKey(r => r.RequestedByEmployeeId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(r => r.TargetEmployee)
            .WithMany()
            .HasForeignKey(r => r.TargetEmployeeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class TrainingCourseConfiguration : IEntityTypeConfiguration<TrainingCourse>
{
    public void Configure(EntityTypeBuilder<TrainingCourse> builder)
    {
        builder.ToTable("TrainingCourses");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Code).IsRequired().HasMaxLength(32);
        builder.HasIndex(c => new { c.TenantId, c.Code }).IsUnique();
        builder.Property(c => c.Title).IsRequired().HasMaxLength(180);
        builder.Property(c => c.Category).IsRequired().HasMaxLength(48);
        builder.Property(c => c.Description).IsRequired().HasMaxLength(600);
    }
}

public sealed class TrainingEnrollmentConfiguration : IEntityTypeConfiguration<TrainingEnrollment>
{
    public void Configure(EntityTypeBuilder<TrainingEnrollment> builder)
    {
        builder.ToTable("TrainingEnrollments");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Status).HasConversion<int>();
        builder.HasIndex(e => new { e.CourseId, e.EmployeeId }).IsUnique();
        builder.HasOne(e => e.Course)
            .WithMany()
            .HasForeignKey(e => e.CourseId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(e => e.Employee)
            .WithMany()
            .HasForeignKey(e => e.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class UserSessionConfiguration : IEntityTypeConfiguration<UserSession>
{
    public void Configure(EntityTypeBuilder<UserSession> builder)
    {
        builder.ToTable("UserSessions");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.DeviceLabel).IsRequired().HasMaxLength(160);
        builder.Property(s => s.IpAddress).IsRequired().HasMaxLength(64);
        builder.HasOne(s => s.UserAccount)
            .WithMany()
            .HasForeignKey(s => s.UserAccountId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PulseSurveyConfiguration : IEntityTypeConfiguration<PulseSurvey>
{
    public void Configure(EntityTypeBuilder<PulseSurvey> builder)
    {
        builder.ToTable("PulseSurveys");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.Title).IsRequired().HasMaxLength(160);
        builder.Property(s => s.Question).IsRequired().HasMaxLength(500);
        builder.Property(s => s.CreatedByName).IsRequired().HasMaxLength(160);
    }
}

public sealed class PulseSurveyResponseConfiguration : IEntityTypeConfiguration<PulseSurveyResponse>
{
    public void Configure(EntityTypeBuilder<PulseSurveyResponse> builder)
    {
        builder.ToTable("PulseSurveyResponses");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Comment).HasMaxLength(800);
        builder.HasIndex(r => new { r.SurveyId, r.EmployeeId }).IsUnique();
        builder.HasOne(r => r.Survey).WithMany().HasForeignKey(r => r.SurveyId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(r => r.Employee).WithMany().HasForeignKey(r => r.EmployeeId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PeerKudoConfiguration : IEntityTypeConfiguration<PeerKudo>
{
    public void Configure(EntityTypeBuilder<PeerKudo> builder)
    {
        builder.ToTable("PeerKudos");
        builder.HasKey(k => k.Id);
        builder.Property(k => k.BadgeCategory).IsRequired().HasMaxLength(48);
        builder.Property(k => k.Message).IsRequired().HasMaxLength(600);
        builder.HasOne(k => k.FromEmployee).WithMany().HasForeignKey(k => k.FromEmployeeId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(k => k.ToEmployee).WithMany().HasForeignKey(k => k.ToEmployeeId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class DepartmentBudgetConfiguration : IEntityTypeConfiguration<DepartmentBudget>
{
    public void Configure(EntityTypeBuilder<DepartmentBudget> builder)
    {
        builder.ToTable("DepartmentBudgets");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.AnnualCompensationBudget).HasPrecision(18, 2);
        builder.Property(b => b.Notes).HasMaxLength(500);
        builder.HasIndex(b => new { b.DepartmentId, b.FiscalYear }).IsUnique();
        builder.HasOne(b => b.Department)
            .WithMany()
            .HasForeignKey(b => b.DepartmentId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class WebhookSubscriptionConfiguration : IEntityTypeConfiguration<WebhookSubscription>
{
    public void Configure(EntityTypeBuilder<WebhookSubscription> builder)
    {
        builder.ToTable("WebhookSubscriptions");
        builder.HasKey(w => w.Id);
        builder.Property(w => w.Name).IsRequired().HasMaxLength(120);
        builder.Property(w => w.TargetUrl).IsRequired().HasMaxLength(500);
        builder.Property(w => w.EventType).IsRequired().HasMaxLength(80);
        builder.Property(w => w.SecretKey).IsRequired().HasMaxLength(160);
    }
}

public sealed class WebhookDeliveryLogConfiguration : IEntityTypeConfiguration<WebhookDeliveryLog>
{
    public void Configure(EntityTypeBuilder<WebhookDeliveryLog> builder)
    {
        builder.ToTable("WebhookDeliveryLogs");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.EventType).IsRequired().HasMaxLength(80);
        builder.Property(l => l.PayloadJson).IsRequired();
        builder.Property(l => l.ResponseSummary).IsRequired().HasMaxLength(400);
        builder.HasOne(l => l.Subscription)
            .WithMany()
            .HasForeignKey(l => l.SubscriptionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> builder)
    {
        builder.ToTable("Projects");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Code).IsRequired().HasMaxLength(32);
        builder.Property(p => p.Name).IsRequired().HasMaxLength(160);
        builder.Property(p => p.ClientName).IsRequired().HasMaxLength(120);
        builder.Property(p => p.Status).IsRequired().HasMaxLength(32);
        builder.Property(p => p.Priority).IsRequired().HasMaxLength(32);
        builder.Property(p => p.AllocatedBudget).HasPrecision(18, 2);
        builder.Property(p => p.Description).HasMaxLength(600);
        builder.HasIndex(p => new { p.TenantId, p.Code }).IsUnique();
        builder.HasOne(p => p.Department)
            .WithMany()
            .HasForeignKey(p => p.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(p => p.LeadEmployee)
            .WithMany()
            .HasForeignKey(p => p.LeadEmployeeId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class ProjectAllocationConfiguration : IEntityTypeConfiguration<ProjectAllocation>
{
    public void Configure(EntityTypeBuilder<ProjectAllocation> builder)
    {
        builder.ToTable("ProjectAllocations");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.RoleOnProject).IsRequired().HasMaxLength(120);
        builder.Property(a => a.BillableType).IsRequired().HasMaxLength(32);
        builder.Property(a => a.HourlyRate).HasPrecision(10, 2);
        builder.Property(a => a.Notes).HasMaxLength(400);
        builder.HasOne(a => a.Project)
            .WithMany()
            .HasForeignKey(a => a.ProjectId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(a => a.Employee)
            .WithMany()
            .HasForeignKey(a => a.EmployeeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ProjectTimeEntryConfiguration : IEntityTypeConfiguration<ProjectTimeEntry>
{
    public void Configure(EntityTypeBuilder<ProjectTimeEntry> builder)
    {
        builder.ToTable("ProjectTimeEntries");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.BillableHours).HasPrecision(6, 2);
        builder.Property(t => t.InternalHours).HasPrecision(6, 2);
        builder.Property(t => t.HourlyRate).HasPrecision(10, 2);
        builder.Property(t => t.BillableAmount).HasPrecision(18, 2);
        builder.Property(t => t.Status).IsRequired().HasMaxLength(24);
        builder.Property(t => t.ReviewerNotes).HasMaxLength(300);
        builder.Property(t => t.Notes).HasMaxLength(400);
        builder.HasOne(t => t.Project)
            .WithMany()
            .HasForeignKey(t => t.ProjectId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(t => t.Employee)
            .WithMany()
            .HasForeignKey(t => t.EmployeeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class EmployeeSkillConfiguration : IEntityTypeConfiguration<EmployeeSkill>
{
    public void Configure(EntityTypeBuilder<EmployeeSkill> builder)
    {
        builder.ToTable("EmployeeSkills");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.SkillName).IsRequired().HasMaxLength(80);
        builder.Property(s => s.Category).IsRequired().HasMaxLength(48);
        builder.Property(s => s.YearsExperience).HasPrecision(5, 1);
        builder.Property(s => s.VerifiedBy).HasMaxLength(120);
        builder.Property(s => s.CertificationName).HasMaxLength(140);
        builder.HasIndex(s => new { s.EmployeeId, s.SkillName }).IsUnique();
        builder.HasOne(s => s.Employee)
            .WithMany()
            .HasForeignKey(s => s.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class TravelRequestConfiguration : IEntityTypeConfiguration<TravelRequest>
{
    public void Configure(EntityTypeBuilder<TravelRequest> builder)
    {
        builder.ToTable("TravelRequests");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.TripTitle).IsRequired().HasMaxLength(160);
        builder.Property(t => t.Destination).IsRequired().HasMaxLength(140);
        builder.Property(t => t.Currency).IsRequired().HasMaxLength(12);
        builder.Property(t => t.PerDiemDailyRate).HasPrecision(12, 2);
        builder.Property(t => t.PerDiemTotalLocal).HasPrecision(18, 2);
        builder.Property(t => t.AdvanceRequestedLocal).HasPrecision(18, 2);
        builder.Property(t => t.ExchangeRateToUsd).HasPrecision(12, 6);
        builder.Property(t => t.ApprovedAdvanceUsd).HasPrecision(18, 2);
        builder.Property(t => t.EstimatedTotalUsd).HasPrecision(18, 2);
        builder.Property(t => t.ProjectCode).HasMaxLength(32);
        builder.Property(t => t.Status).IsRequired().HasMaxLength(24);
        builder.Property(t => t.Notes).HasMaxLength(400);
        builder.HasOne(t => t.Employee)
            .WithMany()
            .HasForeignKey(t => t.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class SuccessionPlanConfiguration : IEntityTypeConfiguration<SuccessionPlan>
{
    public void Configure(EntityTypeBuilder<SuccessionPlan> builder)
    {
        builder.ToTable("SuccessionPlans");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.TargetRoleTitle).IsRequired().HasMaxLength(140);
        builder.Property(s => s.ReadinessHorizon).IsRequired().HasMaxLength(32);
        builder.Property(s => s.RetentionRisk).IsRequired().HasMaxLength(16);
        builder.Property(s => s.DevelopmentFocus).HasMaxLength(400);
        builder.HasIndex(s => s.EmployeeId).IsUnique();
        builder.HasOne(s => s.Employee)
            .WithMany()
            .HasForeignKey(s => s.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(s => s.BackupEmployee)
            .WithMany()
            .HasForeignKey(s => s.BackupEmployeeId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class AttendanceRegularizationConfiguration : IEntityTypeConfiguration<AttendanceRegularization>
{
    public void Configure(EntityTypeBuilder<AttendanceRegularization> builder)
    {
        builder.ToTable("AttendanceRegularizations");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.RequestType).IsRequired().HasMaxLength(32);
        builder.Property(r => r.RequestedCheckIn).IsRequired().HasMaxLength(12);
        builder.Property(r => r.RequestedCheckOut).IsRequired().HasMaxLength(12);
        builder.Property(r => r.RequestedHours).HasPrecision(5, 2);
        builder.Property(r => r.LocationLabel).HasMaxLength(120);
        builder.Property(r => r.Reason).IsRequired().HasMaxLength(400);
        builder.Property(r => r.Status).IsRequired().HasMaxLength(24);
        builder.Property(r => r.ReviewerNotes).HasMaxLength(300);
        builder.HasOne(r => r.Employee)
            .WithMany()
            .HasForeignKey(r => r.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CompOffCreditConfiguration : IEntityTypeConfiguration<CompOffCredit>
{
    public void Configure(EntityTypeBuilder<CompOffCredit> builder)
    {
        builder.ToTable("CompOffCredits");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.HoursWorked).HasPrecision(5, 2);
        builder.Property(c => c.Reason).IsRequired().HasMaxLength(400);
        builder.Property(c => c.Status).IsRequired().HasMaxLength(24);
        builder.Property(c => c.ReviewerNotes).HasMaxLength(300);
        builder.HasOne(c => c.Employee)
            .WithMany()
            .HasForeignKey(c => c.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class TaxDeclarationConfiguration : IEntityTypeConfiguration<TaxDeclaration>
{
    public void Configure(EntityTypeBuilder<TaxDeclaration> builder)
    {
        builder.ToTable("TaxDeclarations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.TaxRegime).IsRequired().HasMaxLength(64);
        builder.Property(t => t.Section80CAmount).HasPrecision(18, 2);
        builder.Property(t => t.HraRentAnnual).HasPrecision(18, 2);
        builder.Property(t => t.MedicalInsuranceAmount).HasPrecision(18, 2);
        builder.Property(t => t.NpsAndOtherAmount).HasPrecision(18, 2);
        builder.Property(t => t.TotalDeclaredExemption).HasPrecision(18, 2);
        builder.Property(t => t.ProofReference).HasMaxLength(200);
        builder.Property(t => t.Status).IsRequired().HasMaxLength(24);
        builder.Property(t => t.ReviewerNotes).HasMaxLength(300);
        builder.HasIndex(t => new { t.EmployeeId, t.FiscalYear }).IsUnique();
        builder.HasOne(t => t.Employee)
            .WithMany()
            .HasForeignKey(t => t.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class SalaryLoanConfiguration : IEntityTypeConfiguration<SalaryLoan>
{
    public void Configure(EntityTypeBuilder<SalaryLoan> builder)
    {
        builder.ToTable("SalaryLoans");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.LoanType).IsRequired().HasMaxLength(64);
        builder.Property(l => l.PrincipalAmount).HasPrecision(18, 2);
        builder.Property(l => l.MonthlyEmi).HasPrecision(18, 2);
        builder.Property(l => l.RemainingBalance).HasPrecision(18, 2);
        builder.Property(l => l.Reason).IsRequired().HasMaxLength(300);
        builder.Property(l => l.Status).IsRequired().HasMaxLength(24);
        builder.Property(l => l.ReviewerNotes).HasMaxLength(300);
        builder.HasOne(l => l.Employee)
            .WithMany()
            .HasForeignKey(l => l.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class FinalSettlementConfiguration : IEntityTypeConfiguration<FinalSettlement>
{
    public void Configure(EntityTypeBuilder<FinalSettlement> builder)
    {
        builder.ToTable("FinalSettlements");
        builder.HasKey(f => f.Id);
        builder.Property(f => f.Reason).IsRequired().HasMaxLength(200);
        builder.Property(f => f.ProRatedSalary).HasPrecision(18, 2);
        builder.Property(f => f.LeaveEncashmentAmount).HasPrecision(18, 2);
        builder.Property(f => f.BonusOrGratuity).HasPrecision(18, 2);
        builder.Property(f => f.PendingLoanRecovery).HasPrecision(18, 2);
        builder.Property(f => f.NoticePeriodRecovery).HasPrecision(18, 2);
        builder.Property(f => f.NetSettlementAmount).HasPrecision(18, 2);
        builder.Property(f => f.Status).IsRequired().HasMaxLength(24);
        builder.HasOne(f => f.Employee)
            .WithMany()
            .HasForeignKey(f => f.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class OneOnOneMeetingConfiguration : IEntityTypeConfiguration<OneOnOneMeeting>
{
    public void Configure(EntityTypeBuilder<OneOnOneMeeting> builder)
    {
        builder.ToTable("OneOnOneMeetings");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Agenda).IsRequired().HasMaxLength(300);
        builder.Property(m => m.ActionItems).HasMaxLength(500);
        builder.Property(m => m.Status).IsRequired().HasMaxLength(24);
        builder.HasOne(m => m.Employee)
            .WithMany()
            .HasForeignKey(m => m.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(m => m.ManagerEmployee)
            .WithMany()
            .HasForeignKey(m => m.ManagerEmployeeId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class Feedback360EntryConfiguration : IEntityTypeConfiguration<Feedback360Entry>
{
    public void Configure(EntityTypeBuilder<Feedback360Entry> builder)
    {
        builder.ToTable("Feedback360Entries");
        builder.HasKey(f => f.Id);
        builder.Property(f => f.RelationshipType).IsRequired().HasMaxLength(32);
        builder.Property(f => f.CycleLabel).IsRequired().HasMaxLength(64);
        builder.Property(f => f.Strengths).IsRequired().HasMaxLength(500);
        builder.Property(f => f.GrowthAreas).HasMaxLength(500);
        builder.HasOne(f => f.SubjectEmployee)
            .WithMany()
            .HasForeignKey(f => f.SubjectEmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(f => f.ReviewerEmployee)
            .WithMany()
            .HasForeignKey(f => f.ReviewerEmployeeId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class ApprovalDelegationConfiguration : IEntityTypeConfiguration<ApprovalDelegation>
{
    public void Configure(EntityTypeBuilder<ApprovalDelegation> builder)
    {
        builder.ToTable("ApprovalDelegations");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Scope).IsRequired().HasMaxLength(48);
        builder.Property(d => d.Reason).HasMaxLength(300);
        builder.HasOne(d => d.DelegatorEmployee)
            .WithMany()
            .HasForeignKey(d => d.DelegatorEmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(d => d.DelegateEmployee)
            .WithMany()
            .HasForeignKey(d => d.DelegateEmployeeId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class OfficeGeoZoneConfiguration : IEntityTypeConfiguration<OfficeGeoZone>
{
    public void Configure(EntityTypeBuilder<OfficeGeoZone> builder)
    {
        builder.ToTable("OfficeGeoZones");
        builder.HasKey(z => z.Id);
        builder.Property(z => z.Name).IsRequired().HasMaxLength(120);
        builder.Property(z => z.City).IsRequired().HasMaxLength(80);
        builder.Property(z => z.AllowedIpPrefix).HasMaxLength(64);
    }
}

public sealed class AttendancePunchConfiguration : IEntityTypeConfiguration<AttendancePunch>
{
    public void Configure(EntityTypeBuilder<AttendancePunch> builder)
    {
        builder.ToTable("AttendancePunches");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.PunchType).IsRequired().HasMaxLength(24);
        builder.Property(p => p.GeoZoneName).IsRequired().HasMaxLength(120);
        builder.Property(p => p.ClientIp).HasMaxLength(64);
        builder.Property(p => p.Source).IsRequired().HasMaxLength(24);
        builder.HasOne(p => p.Employee)
            .WithMany()
            .HasForeignKey(p => p.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class InterviewScorecardConfiguration : IEntityTypeConfiguration<InterviewScorecard>
{
    public void Configure(EntityTypeBuilder<InterviewScorecard> builder)
    {
        builder.ToTable("InterviewScorecards");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.RoundName).IsRequired().HasMaxLength(120);
        builder.Property(s => s.InterviewerName).IsRequired().HasMaxLength(160);
        builder.Property(s => s.OverallRating).HasPrecision(4, 2);
        builder.Property(s => s.Recommendation).IsRequired().HasMaxLength(32);
        builder.Property(s => s.Notes).HasMaxLength(1000);
        builder.HasOne(s => s.Candidate)
            .WithMany()
            .HasForeignKey(s => s.CandidateId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CandidateOfferPackageConfiguration : IEntityTypeConfiguration<CandidateOfferPackage>
{
    public void Configure(EntityTypeBuilder<CandidateOfferPackage> builder)
    {
        builder.ToTable("CandidateOfferPackages");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.AnnualCtc).HasPrecision(18, 2);
        builder.Property(o => o.BaseSalary).HasPrecision(18, 2);
        builder.Property(o => o.VariablePay).HasPrecision(18, 2);
        builder.Property(o => o.SigningBonus).HasPrecision(18, 2);
        builder.Property(o => o.Status).IsRequired().HasMaxLength(32);
        builder.Property(o => o.PreBoardingNotes).HasMaxLength(500);
        builder.Property(o => o.CandidateSignatureName).HasMaxLength(160);
        builder.Property(o => o.CandidateComments).HasMaxLength(500);
        builder.HasOne(o => o.Candidate)
            .WithMany()
            .HasForeignKey(o => o.CandidateId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CandidateBgvCheckConfiguration : IEntityTypeConfiguration<CandidateBgvCheck>
{
    public void Configure(EntityTypeBuilder<CandidateBgvCheck> builder)
    {
        builder.ToTable("CandidateBgvChecks");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.CheckType).IsRequired().HasMaxLength(80);
        builder.Property(b => b.VendorName).IsRequired().HasMaxLength(120);
        builder.Property(b => b.Status).IsRequired().HasMaxLength(32);
        builder.Property(b => b.Remarks).HasMaxLength(500);
        builder.HasOne(b => b.Candidate)
            .WithMany()
            .HasForeignKey(b => b.CandidateId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class MeritCycleNominationConfiguration : IEntityTypeConfiguration<MeritCycleNomination>
{
    public void Configure(EntityTypeBuilder<MeritCycleNomination> builder)
    {
        builder.ToTable("MeritCycleNominations");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.CycleLabel).IsRequired().HasMaxLength(80);
        builder.Property(m => m.CurrentSalary).HasPrecision(18, 2);
        builder.Property(m => m.MeritIncreasePercent).HasPrecision(6, 2);
        builder.Property(m => m.BonusAmount).HasPrecision(18, 2);
        builder.Property(m => m.ProposedNewSalary).HasPrecision(18, 2);
        builder.Property(m => m.CompaRatioPercent).HasPrecision(6, 2);
        builder.Property(m => m.Justification).HasMaxLength(1000);
        builder.Property(m => m.Status).IsRequired().HasMaxLength(32);
        builder.Property(m => m.ApprovedBy).HasMaxLength(160);
        builder.HasOne(m => m.Employee)
            .WithMany()
            .HasForeignKey(m => m.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PerformanceImprovementPlanConfiguration : IEntityTypeConfiguration<PerformanceImprovementPlan>
{
    public void Configure(EntityTypeBuilder<PerformanceImprovementPlan> builder)
    {
        builder.ToTable("PerformanceImprovementPlans");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Title).IsRequired().HasMaxLength(200);
        builder.Property(p => p.MilestonesSummary).HasMaxLength(1000);
        builder.Property(p => p.OutcomeNotes).HasMaxLength(1000);
        builder.Property(p => p.Status).IsRequired().HasMaxLength(32);
        builder.HasOne(p => p.Employee)
            .WithMany()
            .HasForeignKey(p => p.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(p => p.CoachEmployee)
            .WithMany()
            .HasForeignKey(p => p.CoachEmployeeId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class LegalEntityUnitConfiguration : IEntityTypeConfiguration<LegalEntityUnit>
{
    public void Configure(EntityTypeBuilder<LegalEntityUnit> builder)
    {
        builder.ToTable("LegalEntityUnits");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Code).IsRequired().HasMaxLength(32);
        builder.Property(e => e.Name).IsRequired().HasMaxLength(160);
        builder.Property(e => e.Country).IsRequired().HasMaxLength(80);
        builder.Property(e => e.Currency).IsRequired().HasMaxLength(12);
        builder.Property(e => e.CostCenterCode).IsRequired().HasMaxLength(40);
        builder.Property(e => e.TaxRegistrationId).HasMaxLength(64);
    }
}

public sealed class EmployeeJobChangeConfiguration : IEntityTypeConfiguration<EmployeeJobChange>
{
    public void Configure(EntityTypeBuilder<EmployeeJobChange> builder)
    {
        builder.ToTable("EmployeeJobChanges");
        builder.HasKey(j => j.Id);
        builder.Property(j => j.ChangeType).IsRequired().HasMaxLength(60);
        builder.Property(j => j.PreviousRole).IsRequired().HasMaxLength(120);
        builder.Property(j => j.NewRole).IsRequired().HasMaxLength(120);
        builder.Property(j => j.PreviousDepartmentName).HasMaxLength(120);
        builder.Property(j => j.NewDepartmentName).HasMaxLength(120);
        builder.Property(j => j.PreviousLocation).HasMaxLength(120);
        builder.Property(j => j.NewLocation).HasMaxLength(120);
        builder.Property(j => j.CostCenterCode).HasMaxLength(40);
        builder.Property(j => j.Reason).HasMaxLength(500);
        builder.Property(j => j.ChangedBy).HasMaxLength(160);
        builder.HasOne(j => j.Employee)
            .WithMany()
            .HasForeignKey(j => j.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ContingentContractorConfiguration : IEntityTypeConfiguration<ContingentContractor>
{
    public void Configure(EntityTypeBuilder<ContingentContractor> builder)
    {
        builder.ToTable("ContingentContractors");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.ContractorCode).IsRequired().HasMaxLength(32);
        builder.Property(c => c.FullName).IsRequired().HasMaxLength(160);
        builder.Property(c => c.AgencyName).IsRequired().HasMaxLength(160);
        builder.Property(c => c.Email).IsRequired().HasMaxLength(160);
        builder.Property(c => c.SpecialtyRole).IsRequired().HasMaxLength(120);
        builder.Property(c => c.HourlyOrDailyRate).HasPrecision(18, 2);
        builder.Property(c => c.RateUnit).IsRequired().HasMaxLength(24);
        builder.Property(c => c.Status).IsRequired().HasMaxLength(32);
        builder.HasOne(c => c.Department)
            .WithMany()
            .HasForeignKey(c => c.DepartmentId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class SocialFeedReactionConfiguration : IEntityTypeConfiguration<SocialFeedReaction>
{
    public void Configure(EntityTypeBuilder<SocialFeedReaction> builder)
    {
        builder.ToTable("SocialFeedReactions");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.TargetType).IsRequired().HasMaxLength(40);
        builder.Property(r => r.TargetKey).IsRequired().HasMaxLength(120);
        builder.Property(r => r.ReactionType).IsRequired().HasMaxLength(32);
        builder.Property(r => r.CommentText).HasMaxLength(500);
        builder.HasOne(r => r.Employee)
            .WithMany()
            .HasForeignKey(r => r.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class HrWikiArticleConfiguration : IEntityTypeConfiguration<HrWikiArticle>
{
    public void Configure(EntityTypeBuilder<HrWikiArticle> builder)
    {
        builder.ToTable("HrWikiArticles");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Slug).IsRequired().HasMaxLength(140);
        builder.Property(a => a.Title).IsRequired().HasMaxLength(200);
        builder.Property(a => a.Category).IsRequired().HasMaxLength(80);
        builder.Property(a => a.Summary).IsRequired().HasMaxLength(400);
        builder.Property(a => a.ContentBody).IsRequired();
        builder.Property(a => a.AuthorName).IsRequired().HasMaxLength(160);
    }
}

public sealed class DocumentESignPacketConfiguration : IEntityTypeConfiguration<DocumentESignPacket>
{
    public void Configure(EntityTypeBuilder<DocumentESignPacket> builder)
    {
        builder.ToTable("DocumentESignPackets");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Title).IsRequired().HasMaxLength(200);
        builder.Property(d => d.DocumentCategory).IsRequired().HasMaxLength(80);
        builder.Property(d => d.SignerName).IsRequired().HasMaxLength(160);
        builder.Property(d => d.SignerEmail).IsRequired().HasMaxLength(160);
        builder.Property(d => d.Status).IsRequired().HasMaxLength(32);
        builder.Property(d => d.SignatureText).HasMaxLength(160);
        builder.Property(d => d.Notes).HasMaxLength(500);
        builder.HasOne(d => d.Employee)
            .WithMany()
            .HasForeignKey(d => d.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AttritionInterventionConfiguration : IEntityTypeConfiguration<AttritionIntervention>
{
    public void Configure(EntityTypeBuilder<AttritionIntervention> builder)
    {
        builder.ToTable("AttritionInterventions");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.RiskTierAtCreation).IsRequired().HasMaxLength(32);
        builder.Property(a => a.ActionType).IsRequired().HasMaxLength(80);
        builder.Property(a => a.OwnerName).IsRequired().HasMaxLength(160);
        builder.Property(a => a.Notes).HasMaxLength(1000);
        builder.Property(a => a.Status).IsRequired().HasMaxLength(32);
        builder.HasOne(a => a.Employee)
            .WithMany()
            .HasForeignKey(a => a.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
