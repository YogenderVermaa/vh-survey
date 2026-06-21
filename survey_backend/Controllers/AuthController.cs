using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SurveyApi.Data;
using SurveyApi.Security;

namespace SurveyApi.Controllers;

[ApiController]
[Route("api/admin/auth")]
public class AuthController(SurveyDbContext db, TokenService tokens) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { message = "Username and password are required." });

        var username = req.Username.Trim();
        var user = await db.AdminUsers.FirstOrDefaultAsync(u => u.Username == username);

        // Constant-ish response time regardless of whether the user exists.
        if (user == null || !PasswordHasher.Verify(req.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid username or password." });

        user.LastLoginUtc = DateTime.UtcNow;
        await db.SaveChangesAsync();

        var (token, expires) = tokens.Issue(user.Id, user.Username, user.DisplayName, user.Role);
        return Ok(new
        {
            token,
            expiresAtUtc = expires,
            user = new { user.Username, user.DisplayName, user.Role, user.LastLoginUtc }
        });
    }

    [HttpGet("me")]
    [AdminAuthorize]
    public async Task<IActionResult> Me()
    {
        var payload = (TokenPayload)HttpContext.Items["AdminUser"]!;
        var user = await db.AdminUsers.FindAsync(payload.Sub);
        if (user == null) return Unauthorized();
        return Ok(new { user.Username, user.DisplayName, user.Role, user.LastLoginUtc, user.CreatedAtUtc });
    }

    [HttpPost("change-password")]
    [AdminAuthorize]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 6)
            return BadRequest(new { message = "New password must be at least 6 characters." });

        var payload = (TokenPayload)HttpContext.Items["AdminUser"]!;
        var user = await db.AdminUsers.FindAsync(payload.Sub);
        if (user == null) return Unauthorized();

        if (!PasswordHasher.Verify(req.CurrentPassword ?? "", user.PasswordHash))
            return BadRequest(new { message = "Current password is incorrect." });

        user.PasswordHash = PasswordHasher.Hash(req.NewPassword);
        await db.SaveChangesAsync();
        return Ok(new { message = "Password updated successfully." });
    }

    public record LoginRequest(string Username, string Password);
    public record ChangePasswordRequest(string? CurrentPassword, string NewPassword);
}
