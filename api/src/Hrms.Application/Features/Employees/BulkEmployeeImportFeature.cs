using System.Globalization;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Common;
using Hrms.Application.Features.Platform;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Employees;

public sealed record BulkImportRowErrorDto(
    int RowNumber,
    string Identifier,
    string ErrorMessage);

public sealed record BulkEmployeeImportResultDto(
    bool DryRun,
    int TotalRows,
    int ValidRows,
    int ImportedCount,
    IReadOnlyList<BulkImportRowErrorDto> Errors);

public sealed record ImportEmployeesCsvCommand(
    Stream CsvStream,
    bool DryRun,
    string ImportedBy) : ICommand<BulkEmployeeImportResultDto>;

public sealed class ImportEmployeesCsvCommandHandler(
    IHrmsWriteDbContext db,
    ITenantContext? tenantContext = null)
    : ICommandHandler<ImportEmployeesCsvCommand, BulkEmployeeImportResultDto>
{
    public async Task<BulkEmployeeImportResultDto> HandleAsync(
        ImportEmployeesCsvCommand command,
        CancellationToken cancellationToken = default)
    {
        using var reader = new StreamReader(command.CsvStream, leaveOpen: true);
        var lines = new List<string>();
        string? line;
        while ((line = await reader.ReadLineAsync(cancellationToken)) is not null)
        {
            if (!string.IsNullOrWhiteSpace(line))
            {
                lines.Add(line);
            }
        }

        if (lines.Count < 2)
        {
            throw new BusinessRuleException("CSV file must include a header row and at least one employee data row.");
        }

        var headers = ParseCsvRow(lines[0]).Select(h => h.Trim()).ToList();
        var colIndex = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (var i = 0; i < headers.Count; i++)
        {
            if (!string.IsNullOrWhiteSpace(headers[i]))
            {
                colIndex[headers[i]] = i;
            }
        }

        string[] requiredHeaders =
        [
            "EmployeeCode", "FirstName", "LastName", "Email", "Role", "Location", "BaseSalary", "HireDate", "DepartmentCode"
        ];
        var missingHeaders = requiredHeaders.Where(h => !colIndex.ContainsKey(h)).ToList();
        if (missingHeaders.Count > 0)
        {
            throw new BusinessRuleException($"CSV header is missing required column(s): {string.Join(", ", missingHeaders)}.");
        }

        var departments = await db.Departments.ToDictionaryAsync(d => d.Code.ToUpperInvariant(), cancellationToken);
        var existingCodes = (await db.Employees.Select(e => e.EmployeeCode).ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var existingEmails = (await db.Employees.Select(e => e.Email).ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var seenCodes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var seenEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
        var errors = new List<BulkImportRowErrorDto>();
        var pendingEmployees = new List<Employee>();

        for (var lineIdx = 1; lineIdx < lines.Count; lineIdx++)
        {
            var rowNumber = lineIdx + 1;
            var cols = ParseCsvRow(lines[lineIdx]);

            string Get(string name) =>
                colIndex.TryGetValue(name, out var idx) && idx < cols.Count
                    ? cols[idx].Trim()
                    : string.Empty;

            var code = Get("EmployeeCode");
            var firstName = Get("FirstName");
            var middleName = Get("MiddleName");
            var lastName = Get("LastName");
            var email = Get("Email");
            var role = Get("Role");
            var location = Get("Location");
            var salaryRaw = Get("BaseSalary");
            var hireDateRaw = Get("HireDate");
            var deptCode = Get("DepartmentCode").ToUpperInvariant();
            var identifier = string.IsNullOrWhiteSpace(code) ? email : code;

            if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(firstName) ||
                string.IsNullOrWhiteSpace(lastName) || string.IsNullOrWhiteSpace(email) ||
                string.IsNullOrWhiteSpace(role))
            {
                errors.Add(new BulkImportRowErrorDto(rowNumber, identifier, "EmployeeCode, FirstName, LastName, Email, and Role are required."));
                continue;
            }

            if (existingCodes.Contains(code) || !seenCodes.Add(code))
            {
                errors.Add(new BulkImportRowErrorDto(rowNumber, identifier, $"Duplicate EmployeeCode '{code}'."));
                continue;
            }

            if (existingEmails.Contains(email) || !seenEmails.Add(email))
            {
                errors.Add(new BulkImportRowErrorDto(rowNumber, identifier, $"Duplicate Email '{email}'."));
                continue;
            }

            if (!departments.TryGetValue(deptCode, out var dept))
            {
                errors.Add(new BulkImportRowErrorDto(rowNumber, identifier, $"Unknown DepartmentCode '{deptCode}'."));
                continue;
            }

            if (!decimal.TryParse(salaryRaw, NumberStyles.Number, CultureInfo.InvariantCulture, out var baseSalary) || baseSalary <= 0)
            {
                errors.Add(new BulkImportRowErrorDto(rowNumber, identifier, $"Invalid BaseSalary '{salaryRaw}'."));
                continue;
            }

            if (!DateOnly.TryParse(hireDateRaw, CultureInfo.InvariantCulture, out var hireDate))
            {
                errors.Add(new BulkImportRowErrorDto(rowNumber, identifier, $"Invalid HireDate '{hireDateRaw}' (expected YYYY-MM-DD)."));
                continue;
            }

            var policyOutcome = await HrmsPolicyRulesService.EvaluateEmployeePolicyAsync(
                policy?.RulesWorkflowJson,
                new EmployeeLifecycleInput(
                    baseSalary,
                    role,
                    dept.Code,
                    string.IsNullOrWhiteSpace(location) ? "Remote" : location,
                    0,
                    "Onboarding",
                    true));
            if (!policyOutcome.Allowed)
            {
                errors.Add(new BulkImportRowErrorDto(rowNumber, identifier, policyOutcome.ErrorMessage ?? "Row violates workspace onboarding policy."));
                continue;
            }

            pendingEmployees.Add(new Employee
            {
                EmployeeCode = code,
                FirstName = firstName,
                MiddleName = string.IsNullOrWhiteSpace(middleName) ? null : middleName,
                LastName = lastName,
                FullName = Employee.BuildFullName(firstName, middleName, lastName),
                Email = email,
                Role = role,
                Location = string.IsNullOrWhiteSpace(location) ? "Remote" : location,
                BaseSalary = decimal.Round(baseSalary, 2),
                HireDate = hireDate,
                DepartmentId = dept.Id,
                AttendanceStatus = AttendanceStatus.Onboarding,
                AnnualLeaveBalance = policy?.AnnualLeaveQuota ?? 20,
                SickLeaveBalance = policy?.SickLeaveQuota ?? 10,
                IsActive = true,
            });
        }

        var totalRows = lines.Count - 1;
        var importedCount = 0;

        if (!command.DryRun && errors.Count == 0 && pendingEmployees.Count > 0)
        {
            await TenantEntitlementHelper.EnsureSeatCapacityAsync(db, tenantContext, pendingEmployees.Count, cancellationToken);
            var milestones = new (string Title, string Category, int Order)[]
            {
                ("Offer Signed", "HR", 1),
                ("Tax & Compliance Docs", "Payroll", 2),
                ("IT Provisioning", "IT & Security", 3),
                ("Team Orientation", "People Ops", 4),
            };

            foreach (var emp in pendingEmployees)
            {
                db.Employees.Add(emp);
                db.SalaryRevisions.Add(new SalaryRevision
                {
                    EmployeeId = emp.Id,
                    PreviousSalary = 0m,
                    NewSalary = emp.BaseSalary,
                    EffectiveDate = emp.HireDate,
                    Reason = "Bulk CSV Onboarding Import",
                    ChangedBy = string.IsNullOrWhiteSpace(command.ImportedBy) ? "HR Import" : command.ImportedBy.Trim(),
                });

                foreach (var (title, category, order) in milestones)
                {
                    db.OnboardingTasks.Add(new OnboardingTask
                    {
                        EmployeeId = emp.Id,
                        Title = title,
                        Category = category,
                        SortOrder = order,
                        IsCompleted = order == 1,
                        CompletedAtUtc = order == 1 ? DateTime.UtcNow : null,
                    });
                }
            }

            db.AuditLogs.Add(new AuditLog
            {
                ActorName = string.IsNullOrWhiteSpace(command.ImportedBy) ? "HR Admin" : command.ImportedBy.Trim(),
                ActorRole = "HR Operations",
                Category = "Workforce",
                Action = "BulkEmployeesImported",
                TargetType = "Employee",
                Summary = $"Imported {pendingEmployees.Count} employee record(s) via CSV bulk onboarding.",
                Severity = "Warning",
            });

            await db.SaveChangesAsync(cancellationToken);
            importedCount = pendingEmployees.Count;
        }

        return new BulkEmployeeImportResultDto(
            command.DryRun,
            totalRows,
            pendingEmployees.Count,
            importedCount,
            errors);
    }

    private static List<string> ParseCsvRow(string line)
    {
        var values = new List<string>();
        var current = new System.Text.StringBuilder();
        var inQuotes = false;

        for (var i = 0; i < line.Length; i++)
        {
            var c = line[i];
            if (c == '"')
            {
                if (inQuotes && i + 1 < line.Length && line[i + 1] == '"')
                {
                    current.Append('"');
                    i++;
                }
                else
                {
                    inQuotes = !inQuotes;
                }
            }
            else if (c == ',' && !inQuotes)
            {
                values.Add(current.ToString());
                current.Clear();
            }
            else
            {
                current.Append(c);
            }
        }

        values.Add(current.ToString());
        return values;
    }
}
