using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace SurveyApi.Security;

/// <summary>
/// Issues and validates compact HMAC-SHA256 signed tokens (JWT-like, but dependency-free).
/// Token layout: base64url(payloadJson).base64url(hmac)
/// </summary>
public class TokenService
{
    private readonly byte[] _secret;
    private readonly int _lifetimeHours;

    public TokenService(IConfiguration config, IHostEnvironment environment)
    {
        var secret = config["Auth:Secret"];
        if (string.IsNullOrWhiteSpace(secret) || secret.Length < 32)
        {
            if (!environment.IsDevelopment())
                throw new InvalidOperationException("Auth:Secret must contain at least 32 characters in production.");

            secret = "survey-admin-development-secret-change-me-please-0123456789";
        }
        _secret = Encoding.UTF8.GetBytes(secret);
        _lifetimeHours = config.GetValue("Auth:TokenLifetimeHours", 8);
    }

    public (string Token, DateTime ExpiresAtUtc) Issue(int userId, string username, string displayName, string role)
    {
        var expires = DateTime.UtcNow.AddHours(_lifetimeHours);
        var payload = new TokenPayload
        {
            Sub = userId,
            Username = username,
            Name = displayName,
            Role = role,
            Exp = new DateTimeOffset(expires).ToUnixTimeSeconds()
        };

        var payloadJson = JsonSerializer.SerializeToUtf8Bytes(payload);
        var payloadB64 = Base64Url(payloadJson);
        var signature = Sign(payloadB64);
        return ($"{payloadB64}.{signature}", expires);
    }

    public TokenPayload? Validate(string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;
        var parts = token.Split('.');
        if (parts.Length != 2) return null;

        var expectedSig = Sign(parts[0]);
        if (!CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(expectedSig),
                Encoding.UTF8.GetBytes(parts[1])))
        {
            return null;
        }

        TokenPayload? payload;
        try
        {
            payload = JsonSerializer.Deserialize<TokenPayload>(FromBase64Url(parts[0]));
        }
        catch (JsonException)
        {
            return null;
        }

        if (payload == null) return null;
        if (DateTimeOffset.FromUnixTimeSeconds(payload.Exp) < DateTimeOffset.UtcNow) return null;
        return payload;
    }

    private string Sign(string payloadB64)
    {
        using var hmac = new HMACSHA256(_secret);
        var hash = hmac.ComputeHash(Encoding.ASCII.GetBytes(payloadB64));
        return Base64Url(hash);
    }

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] FromBase64Url(string value)
    {
        var s = value.Replace('-', '+').Replace('_', '/');
        switch (s.Length % 4)
        {
            case 2: s += "=="; break;
            case 3: s += "="; break;
        }
        return Convert.FromBase64String(s);
    }
}

public class TokenPayload
{
    public int Sub { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Role { get; set; } = "Admin";
    public long Exp { get; set; }
}
