using System.Data;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Abstractions.Data;

/// <summary>
/// EF Core Write Context abstraction used exclusively by CQRS Command Handlers.
/// </summary>
public interface IHrmsWriteDbContext
{
    DbSet<Tenant> Tenants { get; }
    DbSet<Department> Departments { get; }
    DbSet<Employee> Employees { get; }
    DbSet<LeaveRequest> LeaveRequests { get; }
    DbSet<PayrollRecord> PayrollRecords { get; }
    DbSet<OrganizationPolicy> OrganizationPolicies { get; }
    DbSet<OnboardingTask> OnboardingTasks { get; }
    DbSet<AppRole> Roles { get; }
    DbSet<UserAccount> UserAccounts { get; }
    DbSet<AttendanceLog> AttendanceLogs { get; }
    DbSet<CompanyHoliday> CompanyHolidays { get; }
    DbSet<EmployeeDocument> EmployeeDocuments { get; }
    DbSet<SalaryRevision> SalaryRevisions { get; }
    DbSet<AuditLog> AuditLogs { get; }
    DbSet<WorkspaceNotification> Notifications { get; }
    DbSet<ExpenseClaim> ExpenseClaims { get; }
    DbSet<JobRequisition> JobRequisitions { get; }
    DbSet<CandidateApplication> CandidateApplications { get; }
    DbSet<PerformanceGoal> PerformanceGoals { get; }
    DbSet<PerformanceReview> PerformanceReviews { get; }
    DbSet<CompanyAsset> CompanyAssets { get; }
    DbSet<HrTicket> HrTickets { get; }
    DbSet<CompanyAnnouncement> CompanyAnnouncements { get; }
    DbSet<BenefitPlan> BenefitPlans { get; }
    DbSet<BenefitEnrollment> BenefitEnrollments { get; }
    DbSet<WorkShiftAssignment> WorkShiftAssignments { get; }
    DbSet<ShiftSwapRequest> ShiftSwapRequests { get; }
    DbSet<TrainingCourse> TrainingCourses { get; }
    DbSet<TrainingEnrollment> TrainingEnrollments { get; }
    DbSet<UserSession> UserSessions { get; }
    DbSet<PulseSurvey> PulseSurveys { get; }
    DbSet<PulseSurveyResponse> PulseSurveyResponses { get; }
    DbSet<PeerKudo> PeerKudos { get; }
    DbSet<DepartmentBudget> DepartmentBudgets { get; }
    DbSet<WebhookSubscription> WebhookSubscriptions { get; }
    DbSet<WebhookDeliveryLog> WebhookDeliveryLogs { get; }
    DbSet<Project> Projects { get; }
    DbSet<ProjectAllocation> ProjectAllocations { get; }
    DbSet<ProjectTimeEntry> ProjectTimeEntries { get; }
    DbSet<EmployeeSkill> EmployeeSkills { get; }
    DbSet<TravelRequest> TravelRequests { get; }
    DbSet<SuccessionPlan> SuccessionPlans { get; }
    DbSet<AttendanceRegularization> AttendanceRegularizations { get; }
    DbSet<CompOffCredit> CompOffCredits { get; }
    DbSet<TaxDeclaration> TaxDeclarations { get; }
    DbSet<SalaryLoan> SalaryLoans { get; }
    DbSet<FinalSettlement> FinalSettlements { get; }
    DbSet<OneOnOneMeeting> OneOnOneMeetings { get; }
    DbSet<Feedback360Entry> Feedback360Entries { get; }
    DbSet<ApprovalDelegation> ApprovalDelegations { get; }
    DbSet<OfficeGeoZone> OfficeGeoZones { get; }
    DbSet<AttendancePunch> AttendancePunches { get; }
    DbSet<InterviewScorecard> InterviewScorecards { get; }
    DbSet<CandidateOfferPackage> CandidateOfferPackages { get; }
    DbSet<CandidateBgvCheck> CandidateBgvChecks { get; }
    DbSet<MeritCycleNomination> MeritCycleNominations { get; }
    DbSet<PerformanceImprovementPlan> PerformanceImprovementPlans { get; }
    DbSet<LegalEntityUnit> LegalEntityUnits { get; }
    DbSet<EmployeeJobChange> EmployeeJobChanges { get; }
    DbSet<ContingentContractor> ContingentContractors { get; }
    DbSet<SocialFeedReaction> SocialFeedReactions { get; }
    DbSet<HrWikiArticle> HrWikiArticles { get; }
    DbSet<DocumentESignPacket> DocumentESignPackets { get; }
    DbSet<AttritionIntervention> AttritionInterventions { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

/// <summary>
/// Dapper Read Connection Factory used exclusively by CQRS Query Handlers.
/// </summary>
public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}
