using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using SurveyApi.Contracts;
using SurveyApi.Data;
using SurveyApi.Models;

namespace SurveyApi.Controllers;

[ApiController]
[Route("api/surveys")]
public class SurveysController(SurveyDbContext dbContext) : ControllerBase
{
    [HttpPost("household")]
    public async Task<IActionResult> SubmitHouseholdSurvey([FromBody] HouseholdSurveySubmissionRequest request, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var entity = new HouseholdSurveySubmission
        {
            Id = Guid.NewGuid(),
            SubmittedAtUtc = DateTime.UtcNow,
            SurveyDate = request.SurveyDate,
            Village = request.Village.Trim(),
            GramPanchayat = request.GramPanchayat.Trim(),
            Block = request.Block.Trim(),
            District = request.District.Trim(),
            State = request.State.Trim(),
            RespondentName = request.RespondentName.Trim(),
            HeadName = request.HeadName.Trim(),
            Contact = request.Contact.Trim(),
            FilledBy = request.FilledBy.Trim(),
            PayloadJson = JsonSerializer.Serialize(request.Fields),
            ClientIp = HttpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = Request.Headers.UserAgent.ToString()[..Math.Min(Request.Headers.UserAgent.ToString().Length, 512)]
        };

        dbContext.HouseholdSurveySubmissions.Add(entity);
        await dbContext.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            entity.Id,
            entity.SubmittedAtUtc,
            Message = "Household survey saved successfully"
        });
    }

    [HttpPost("village")]
    public async Task<IActionResult> SubmitVillageSurvey([FromBody] VillageSurveySubmissionRequest request, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var entity = new VillageSurveySubmission
        {
            Id = Guid.NewGuid(),
            SubmittedAtUtc = DateTime.UtcNow,
            SurveyDate = request.SurveyDate,
            VillageId = request.VillageId?.Trim(),
            VillageName = request.VillageName.Trim(),
            GramPanchayat = request.GramPanchayat.Trim(),
            Block = request.Block.Trim(),
            District = request.District.Trim(),
            State = request.State.Trim(),
            FilledBy = request.FilledBy.Trim(),
            ContactNumber = request.ContactNumber?.Trim(),
            PayloadJson = JsonSerializer.Serialize(request.Fields),
            ClientIp = HttpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = Request.Headers.UserAgent.ToString()[..Math.Min(Request.Headers.UserAgent.ToString().Length, 512)]
        };

        dbContext.VillageSurveySubmissions.Add(entity);
        await dbContext.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            entity.Id,
            entity.SubmittedAtUtc,
            Message = "Village survey saved successfully"
        });
    }
}
