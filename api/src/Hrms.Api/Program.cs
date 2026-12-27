using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Hrms.Api.Hubs;
using Microsoft.AspNetCore.RateLimiting;
using Hrms.Api.Middleware;
using Hrms.Application;
using Hrms.Application.Abstractions.Realtime;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Abstractions.Storage;
using Hrms.Application.Features.Workspace;
using Hrms.Infrastructure;
using Hrms.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new()
    {
        Title = "HRMS CQRS API",
        Version = "v1",
        Description = "ASP.NET Core Web API using Clean Architecture + CQRS (EF Core for writes, Dapper for reads on SQL Server).",
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
        policy.WithOrigins(
                "http://localhost:6006",
                "http://127.0.0.1:6006",
                "http://localhost:5173",
                "http://localhost:5174")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials());
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.ContentType = "application/json";
        await context.HttpContext.Response.WriteAsJsonAsync(
            new { detail = "Too many authentication attempts. Please wait a minute and try again." },
            cancellationToken: token);
    };
    options.AddPolicy("login", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 15,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddSignalR();
builder.Services.AddSingleton<IRealtimeNotifier, SignalRRealtimeNotifier>();
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "SAMEORIGIN";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    await next();
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "HRMS CQRS API v1");
        c.RoutePrefix = "swagger";
    });
}

app.UseCors("FrontendPolicy");
app.UseRateLimiter();
app.UseAuthorization();
app.MapControllers();
app.MapHub<HrmsNotificationsHub>("/hubs/notifications");

app.MapGet("/health", async (
    HrmsWriteDbContext db,
    IEmployeeDocumentStorage storage,
    CancellationToken ct) =>
{
    var checks = new List<object>();
    var degraded = false;

    try
    {
        var canConnect = await db.Database.CanConnectAsync(ct);
        checks.Add(new
        {
            name = "Database",
            status = canConnect ? "Healthy" : "Degraded",
            detail = canConnect ? "Connected and responsive" : "Unable to open database connection",
        });
        if (!canConnect) degraded = true;
    }
    catch (Exception ex)
    {
        degraded = true;
        checks.Add(new { name = "Database", status = "Degraded", detail = ex.Message });
    }

    try
    {
        _ = await storage.OpenReadAsync("__health_probe__", ct);
        checks.Add(new
        {
            name = "Blob Storage",
            status = "Healthy",
            detail = "Document & avatar container reachable",
        });
    }
    catch (Exception ex)
    {
        degraded = true;
        checks.Add(new { name = "Blob Storage", status = "Degraded", detail = ex.Message });
    }

    try
    {
        var rules = await HrmsPolicyRulesService.ValidateDetailedAsync(HrmsPolicyRulesService.DefaultWorkflowJson);
        var rulesOk = rules.Count > 0 && rules.All(r => r.IsValid);
        checks.Add(new
        {
            name = "Policy Rules Engine",
            status = rulesOk ? "Healthy" : "Degraded",
            detail = $"{rules.Count} active rule definitions compiled",
        });
        if (!rulesOk) degraded = true;
    }
    catch (Exception ex)
    {
        degraded = true;
        checks.Add(new { name = "Policy Rules Engine", status = "Degraded", detail = ex.Message });
    }

    var payload = new
    {
        status = degraded ? "Degraded" : "Healthy",
        checkedAtUtc = DateTime.UtcNow,
        checks,
    };

    return degraded
        ? Results.Json(payload, statusCode: StatusCodes.Status503ServiceUnavailable)
        : Results.Ok(payload);
});

if (app.Configuration.GetValue("Database:SeedOnStartup", true))
{
    using var scope = app.Services.CreateScope();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    try
    {
        scope.ServiceProvider.GetRequiredService<ITenantContext>().SetSystemBypass();
        var db = scope.ServiceProvider.GetRequiredService<HrmsWriteDbContext>();
        await DatabaseInitializer.EnsureSeededAsync(db);
    }
    catch (Exception ex)
    {
        logger.LogWarning(ex, "Skipping startup database seed because SQL Server was unreachable. Ensure SQL Server is running and update ConnectionStrings:HrmsSqlServer.");
    }
}

app.Run();
