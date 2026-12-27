using System.Linq.Expressions;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Domain.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Infrastructure.Persistence;

public sealed class HrmsWriteDbContext(
    DbContextOptions<HrmsWriteDbContext> options,
    ITenantContext? tenantContext = null)
    : DbContext(options), IHrmsWriteDbContext
{
    public bool ApplyTenantFilter => tenantContext is null ? false : !tenantContext.BypassTenantFilter;
    public Guid CurrentTenantId => tenantContext?.CurrentTenantId ?? TenantConstants.DefaultTenantId;

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();
    public DbSet<PayrollRecord> PayrollRecords => Set<PayrollRecord>();
    public DbSet<OrganizationPolicy> OrganizationPolicies => Set<OrganizationPolicy>();
    public DbSet<OnboardingTask> OnboardingTasks => Set<OnboardingTask>();
    public DbSet<AppRole> Roles => Set<AppRole>();
    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<AttendanceLog> AttendanceLogs => Set<AttendanceLog>();
    public DbSet<CompanyHoliday> CompanyHolidays => Set<CompanyHoliday>();
    public DbSet<EmployeeDocument> EmployeeDocuments => Set<EmployeeDocument>();
    public DbSet<SalaryRevision> SalaryRevisions => Set<SalaryRevision>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<WorkspaceNotification> Notifications => Set<WorkspaceNotification>();
    public DbSet<ExpenseClaim> ExpenseClaims => Set<ExpenseClaim>();
    public DbSet<JobRequisition> JobRequisitions => Set<JobRequisition>();
    public DbSet<CandidateApplication> CandidateApplications => Set<CandidateApplication>();
    public DbSet<PerformanceGoal> PerformanceGoals => Set<PerformanceGoal>();
    public DbSet<PerformanceReview> PerformanceReviews => Set<PerformanceReview>();
    public DbSet<CompanyAsset> CompanyAssets => Set<CompanyAsset>();
    public DbSet<HrTicket> HrTickets => Set<HrTicket>();
    public DbSet<CompanyAnnouncement> CompanyAnnouncements => Set<CompanyAnnouncement>();
    public DbSet<BenefitPlan> BenefitPlans => Set<BenefitPlan>();
    public DbSet<BenefitEnrollment> BenefitEnrollments => Set<BenefitEnrollment>();
    public DbSet<WorkShiftAssignment> WorkShiftAssignments => Set<WorkShiftAssignment>();
    public DbSet<ShiftSwapRequest> ShiftSwapRequests => Set<ShiftSwapRequest>();
    public DbSet<TrainingCourse> TrainingCourses => Set<TrainingCourse>();
    public DbSet<TrainingEnrollment> TrainingEnrollments => Set<TrainingEnrollment>();
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<PulseSurvey> PulseSurveys => Set<PulseSurvey>();
    public DbSet<PulseSurveyResponse> PulseSurveyResponses => Set<PulseSurveyResponse>();
    public DbSet<PeerKudo> PeerKudos => Set<PeerKudo>();
    public DbSet<DepartmentBudget> DepartmentBudgets => Set<DepartmentBudget>();
    public DbSet<WebhookSubscription> WebhookSubscriptions => Set<WebhookSubscription>();
    public DbSet<WebhookDeliveryLog> WebhookDeliveryLogs => Set<WebhookDeliveryLog>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<ProjectAllocation> ProjectAllocations => Set<ProjectAllocation>();
    public DbSet<ProjectTimeEntry> ProjectTimeEntries => Set<ProjectTimeEntry>();
    public DbSet<EmployeeSkill> EmployeeSkills => Set<EmployeeSkill>();
    public DbSet<TravelRequest> TravelRequests => Set<TravelRequest>();
    public DbSet<SuccessionPlan> SuccessionPlans => Set<SuccessionPlan>();
    public DbSet<AttendanceRegularization> AttendanceRegularizations => Set<AttendanceRegularization>();
    public DbSet<CompOffCredit> CompOffCredits => Set<CompOffCredit>();
    public DbSet<TaxDeclaration> TaxDeclarations => Set<TaxDeclaration>();
    public DbSet<SalaryLoan> SalaryLoans => Set<SalaryLoan>();
    public DbSet<FinalSettlement> FinalSettlements => Set<FinalSettlement>();
    public DbSet<OneOnOneMeeting> OneOnOneMeetings => Set<OneOnOneMeeting>();
    public DbSet<Feedback360Entry> Feedback360Entries => Set<Feedback360Entry>();
    public DbSet<ApprovalDelegation> ApprovalDelegations => Set<ApprovalDelegation>();
    public DbSet<OfficeGeoZone> OfficeGeoZones => Set<OfficeGeoZone>();
    public DbSet<AttendancePunch> AttendancePunches => Set<AttendancePunch>();
    public DbSet<InterviewScorecard> InterviewScorecards => Set<InterviewScorecard>();
    public DbSet<CandidateOfferPackage> CandidateOfferPackages => Set<CandidateOfferPackage>();
    public DbSet<CandidateBgvCheck> CandidateBgvChecks => Set<CandidateBgvCheck>();
    public DbSet<MeritCycleNomination> MeritCycleNominations => Set<MeritCycleNomination>();
    public DbSet<PerformanceImprovementPlan> PerformanceImprovementPlans => Set<PerformanceImprovementPlan>();
    public DbSet<LegalEntityUnit> LegalEntityUnits => Set<LegalEntityUnit>();
    public DbSet<EmployeeJobChange> EmployeeJobChanges => Set<EmployeeJobChange>();
    public DbSet<ContingentContractor> ContingentContractors => Set<ContingentContractor>();
    public DbSet<SocialFeedReaction> SocialFeedReactions => Set<SocialFeedReaction>();
    public DbSet<HrWikiArticle> HrWikiArticles => Set<HrWikiArticle>();
    public DbSet<DocumentESignPacket> DocumentESignPackets => Set<DocumentESignPacket>();
    public DbSet<AttritionIntervention> AttritionInterventions => Set<AttritionIntervention>();

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        if (tenantContext is { BypassTenantFilter: false })
        {
            var resolvedTenantId = tenantContext.CurrentTenantId;
            foreach (var entry in ChangeTracker.Entries<ITenantScoped>())
            {
                if (entry.State == EntityState.Added &&
                    (entry.Entity.TenantId == Guid.Empty ||
                     (entry.Entity.TenantId == TenantConstants.DefaultTenantId &&
                      resolvedTenantId != TenantConstants.DefaultTenantId)))
                {
                    entry.Entity.TenantId = resolvedTenantId;
                }
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(HrmsWriteDbContext).Assembly);

        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(ITenantScoped).IsAssignableFrom(entityType.ClrType))
            {
                var param = Expression.Parameter(entityType.ClrType, "e");
                var contextConst = Expression.Constant(this);
                var applyProp = Expression.Property(contextConst, nameof(ApplyTenantFilter));
                var currentTenantProp = Expression.Property(contextConst, nameof(CurrentTenantId));
                var entityTenantProp = Expression.Property(param, nameof(ITenantScoped.TenantId));
                var body = Expression.OrElse(
                    Expression.Not(applyProp),
                    Expression.Equal(entityTenantProp, currentTenantProp));

                modelBuilder.Entity(entityType.ClrType).HasQueryFilter(Expression.Lambda(body, param));
            }
        }

        base.OnModelCreating(modelBuilder);
    }
}
