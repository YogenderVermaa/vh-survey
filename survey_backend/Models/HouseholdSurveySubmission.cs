namespace SurveyApi.Models;

public class HouseholdSurveySubmission
{
    public Guid Id { get; set; }
    public DateTime SubmittedAtUtc { get; set; }
    public DateOnly? SurveyDate { get; set; }
    public string Village { get; set; } = string.Empty;
    public string GramPanchayat { get; set; } = string.Empty;
    public string Block { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string RespondentName { get; set; } = string.Empty;
    public string HeadName { get; set; } = string.Empty;
    public string Contact { get; set; } = string.Empty;
    public string FilledBy { get; set; } = string.Empty;
    public string PayloadJson { get; set; } = "{}";
    public string? ClientIp { get; set; }
    public string? UserAgent { get; set; }
}
