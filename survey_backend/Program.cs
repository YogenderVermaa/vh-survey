using SurveyApi.Data;
using SurveyApi.Models;
using SurveyApi.Security;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("SurveyDb")
    ?? throw new InvalidOperationException("ConnectionStrings:SurveyDb is required.");

if (!builder.Environment.IsDevelopment())
{
    var authSecret = builder.Configuration["Auth:Secret"];
    var adminUsername = builder.Configuration["Auth:DefaultAdmin:Username"];
    var adminPassword = builder.Configuration["Auth:DefaultAdmin:Password"];

    if (string.IsNullOrWhiteSpace(authSecret) || authSecret.Length < 32)
        throw new InvalidOperationException("Auth:Secret must contain at least 32 characters in production.");

    if (string.IsNullOrWhiteSpace(adminUsername) ||
        string.IsNullOrWhiteSpace(adminPassword) || adminPassword.Length < 12)
        throw new InvalidOperationException("A production default admin username and password (at least 12 characters) are required.");
}

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Admin authentication (dependency-free HMAC tokens).
builder.Services.AddSingleton<TokenService>();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("SurveyFrontend", policy =>
    {
        if (allowedOrigins.Length > 0)
        {
            policy.WithOrigins(allowedOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
        else
        {
            policy.AllowAnyOrigin()
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
    });
});

builder.Services.AddDbContext<SurveyDbContext>(options =>
    options.UseSqlServer(connectionString, sqlServer => sqlServer.EnableRetryOnFailure()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Serve static admin files from wwwroot (see wwwroot/admin)
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        if (context.Context.Request.Path.StartsWithSegments("/admin"))
        {
            context.Context.Response.Headers.CacheControl = "no-store, no-cache, must-revalidate";
            context.Context.Response.Headers.Pragma = "no-cache";
            context.Context.Response.Headers.Expires = "0";
        }
    }
});

app.UseCors("SurveyFrontend");
app.MapControllers();
app.MapGet("/health", () => Results.Ok(new { status = "healthy" }));

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<SurveyDbContext>();
    await dbContext.Database.EnsureCreatedAsync();

    // Ensure MasterData table exists for admin-managed dropdown values.
    // EnsureCreated does not add new tables to an already existing database.
    await dbContext.Database.ExecuteSqlRawAsync(@"
IF OBJECT_ID(N'dbo.MasterData', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[MasterData]
    (
        [Key] NVARCHAR(120) NOT NULL,
        [ValuesJson] NVARCHAR(MAX) NOT NULL,
        CONSTRAINT [PK_MasterData] PRIMARY KEY ([Key])
    )
END
");

    // Ensure AdminUsers table exists (same EnsureCreated limitation as above).
    await dbContext.Database.ExecuteSqlRawAsync(@"
IF OBJECT_ID(N'dbo.AdminUsers', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[AdminUsers]
    (
        [Id] INT IDENTITY(1,1) NOT NULL,
        [Username] NVARCHAR(80) NOT NULL,
        [PasswordHash] NVARCHAR(400) NOT NULL,
        [DisplayName] NVARCHAR(120) NOT NULL,
        [Role] NVARCHAR(40) NOT NULL,
        [CreatedAtUtc] DATETIME2 NOT NULL,
        [LastLoginUtc] DATETIME2 NULL,
        CONSTRAINT [PK_AdminUsers] PRIMARY KEY ([Id]),
        CONSTRAINT [UQ_AdminUsers_Username] UNIQUE ([Username])
    )
END
");

    // Seed a default admin account on first run (override via Auth:DefaultAdmin).
    if (!await dbContext.AdminUsers.AnyAsync())
    {
        var cfg = app.Configuration;
        var username = cfg["Auth:DefaultAdmin:Username"] ?? "admin";
        var password = cfg["Auth:DefaultAdmin:Password"] ?? throw new InvalidOperationException("Default admin password is required.");
        var displayName = cfg["Auth:DefaultAdmin:DisplayName"] ?? "Administrator";

        dbContext.AdminUsers.Add(new AdminUser
        {
            Username = username,
            DisplayName = displayName,
            Role = "Admin",
            PasswordHash = PasswordHasher.Hash(password),
            CreatedAtUtc = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync();
    }
}

app.Run();
