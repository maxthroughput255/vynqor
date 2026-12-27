using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Training;

public sealed class TrainingCourseDto
{
    public Guid Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public int DurationHours { get; init; }
    public bool IsMandatory { get; init; }
    public int? ValidityMonths { get; init; }
    public int EnrolledCount { get; init; }
}

public sealed record GetTrainingCoursesQuery() : IQuery<IReadOnlyList<TrainingCourseDto>>;

public sealed class GetTrainingCoursesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetTrainingCoursesQuery, IReadOnlyList<TrainingCourseDto>>
{
    public async Task<IReadOnlyList<TrainingCourseDto>> HandleAsync(
        GetTrainingCoursesQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                c.Id,
                c.Code,
                c.Title,
                c.Category,
                c.Description,
                c.DurationHours,
                c.IsMandatory,
                c.ValidityMonths,
                COUNT(e.Id) AS EnrolledCount
            FROM TrainingCourses c
            LEFT JOIN TrainingEnrollments e ON e.CourseId = c.Id
            GROUP BY c.Id, c.Code, c.Title, c.Category, c.Description, c.DurationHours, c.IsMandatory, c.ValidityMonths
            ORDER BY c.IsMandatory DESC, c.Title ASC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<TrainingCourseDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateTrainingCourseCommand(
    string Code,
    string Title,
    string Category,
    string Description,
    int DurationHours,
    bool IsMandatory,
    int? ValidityMonths) : ICommand<Guid>;

public sealed class CreateTrainingCourseCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateTrainingCourseCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateTrainingCourseCommand command, CancellationToken cancellationToken = default)
    {
        var code = command.Code.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(command.Title))
        {
            throw new BusinessRuleException("Course code and title are required.");
        }

        if (await db.TrainingCourses.AnyAsync(c => c.Code.ToUpper() == code, cancellationToken))
        {
            throw new BusinessRuleException($"Training course code '{code}' already exists.");
        }

        var course = new TrainingCourse
        {
            Code = code,
            Title = command.Title.Trim(),
            Category = string.IsNullOrWhiteSpace(command.Category) ? "Compliance" : command.Category.Trim(),
            Description = command.Description.Trim(),
            DurationHours = Math.Max(1, command.DurationHours),
            IsMandatory = command.IsMandatory,
            ValidityMonths = command.ValidityMonths,
        };

        db.TrainingCourses.Add(course);
        await db.SaveChangesAsync(cancellationToken);
        return course.Id;
    }
}

public sealed class TrainingEnrollmentDto
{
    public Guid Id { get; init; }
    public Guid CourseId { get; init; }
    public string CourseCode { get; init; } = string.Empty;
    public string CourseTitle { get; init; } = string.Empty;
    public string CourseCategory { get; init; } = string.Empty;
    public bool IsMandatory { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public string EmployeeCode { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public int ProgressPercent { get; init; }
    public DateTime? CompletedAtUtc { get; init; }
    public DateTime? ExpiresOn { get; init; }
}

public sealed record GetTrainingEnrollmentsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<TrainingEnrollmentDto>>;

public sealed class GetTrainingEnrollmentsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetTrainingEnrollmentsQuery, IReadOnlyList<TrainingEnrollmentDto>>
{
    public async Task<IReadOnlyList<TrainingEnrollmentDto>> HandleAsync(
        GetTrainingEnrollmentsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                e.Id,
                e.CourseId,
                c.Code AS CourseCode,
                c.Title AS CourseTitle,
                c.Category AS CourseCategory,
                c.IsMandatory,
                e.EmployeeId,
                emp.FullName AS EmployeeName,
                emp.EmployeeCode,
                CASE e.Status WHEN 0 THEN 'Assigned' WHEN 1 THEN 'InProgress' ELSE 'Completed' END AS Status,
                e.ProgressPercent,
                e.CompletedAtUtc,
                e.ExpiresOn
            FROM TrainingEnrollments e
            INNER JOIN TrainingCourses c ON c.Id = e.CourseId
            INNER JOIN Employees emp ON emp.Id = e.EmployeeId
            WHERE (@EmployeeId IS NULL OR e.EmployeeId = @EmployeeId)
            ORDER BY c.IsMandatory DESC, e.Status ASC, emp.FullName ASC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<TrainingEnrollmentDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record EnrollTrainingCourseCommand(Guid CourseId, Guid EmployeeId) : ICommand<Guid>;

public sealed class EnrollTrainingCourseCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<EnrollTrainingCourseCommand, Guid>
{
    public async Task<Guid> HandleAsync(EnrollTrainingCourseCommand command, CancellationToken cancellationToken = default)
    {
        var courseExists = await db.TrainingCourses.AnyAsync(c => c.Id == command.CourseId, cancellationToken);
        if (!courseExists)
        {
            throw new NotFoundException($"Training course '{command.CourseId}' was not found.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken);
        if (!empExists)
        {
            throw new BusinessRuleException("Target employee must be active.");
        }

        var existing = await db.TrainingEnrollments.FirstOrDefaultAsync(
            e => e.CourseId == command.CourseId && e.EmployeeId == command.EmployeeId,
            cancellationToken);
        if (existing is not null) return existing.Id;

        var enrollment = new TrainingEnrollment
        {
            CourseId = command.CourseId,
            EmployeeId = command.EmployeeId,
            Status = TrainingStatus.Assigned,
            ProgressPercent = 0,
        };
        db.TrainingEnrollments.Add(enrollment);
        await db.SaveChangesAsync(cancellationToken);
        return enrollment.Id;
    }
}

public sealed record CompleteTrainingEnrollmentCommand(Guid EnrollmentId) : ICommand<bool>;

public sealed class CompleteTrainingEnrollmentCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CompleteTrainingEnrollmentCommand, bool>
{
    public async Task<bool> HandleAsync(CompleteTrainingEnrollmentCommand command, CancellationToken cancellationToken = default)
    {
        var enrollment = await db.TrainingEnrollments
            .Include(e => e.Course)
            .FirstOrDefaultAsync(e => e.Id == command.EnrollmentId, cancellationToken)
            ?? throw new NotFoundException($"Enrollment '{command.EnrollmentId}' was not found.");

        enrollment.Status = TrainingStatus.Completed;
        enrollment.ProgressPercent = 100;
        enrollment.CompletedAtUtc = DateTime.UtcNow;
        if (enrollment.Course?.ValidityMonths is int months && months > 0)
        {
            enrollment.ExpiresOn = DateOnly.FromDateTime(DateTime.UtcNow).AddMonths(months);
        }
        enrollment.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
