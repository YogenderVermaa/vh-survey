namespace SurveyApi.Models;

public class VillageSurveySubmission
{
    public Guid Id { get; set; }
    public DateTime SubmittedAtUtc { get; set; }
    public DateOnly? SurveyDate { get; set; }
    public string? VillageId { get; set; }
    public string VillageName { get; set; } = string.Empty;
    public string GramPanchayat { get; set; } = string.Empty;
    public string Block { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string FilledBy { get; set; } = string.Empty;
    public string? ContactNumber { get; set; }
    public string PayloadJson { get; set; } = "{}";
    public string? ClientIp { get; set; }
    public string? UserAgent { get; set; }
}
