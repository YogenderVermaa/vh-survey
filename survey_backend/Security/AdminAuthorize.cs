using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace SurveyApi.Security;

/// <summary>
/// Apply to a controller/action to require a valid admin bearer token.
/// The validated <see cref="TokenPayload"/> is stored in HttpContext.Items["AdminUser"].
/// </summary>
public class AdminAuthorizeAttribute : TypeFilterAttribute
{
    public AdminAuthorizeAttribute() : base(typeof(AdminAuthFilter)) { }
}

public class AdminAuthFilter(TokenService tokens) : IAsyncAuthorizationFilter
{
    public Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        // Honour [AllowAnonymous] on individual actions (e.g. public master-data read).
        if (context.HttpContext.GetEndpoint()?.Metadata.GetMetadata<IAllowAnonymous>() != null)
            return Task.CompletedTask;

        var header = context.HttpContext.Request.Headers.Authorization.ToString();
        if (string.IsNullOrWhiteSpace(header) || !header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            context.Result = new UnauthorizedResult();
            return Task.CompletedTask;
        }

        var token = header["Bearer ".Length..].Trim();
        var payload = tokens.Validate(token);
        if (payload == null)
        {
            context.Result = new UnauthorizedResult();
            return Task.CompletedTask;
        }

        context.HttpContext.Items["AdminUser"] = payload;
        return Task.CompletedTask;
    }
}
