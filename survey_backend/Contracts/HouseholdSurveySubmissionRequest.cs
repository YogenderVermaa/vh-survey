using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace SurveyApi.Contracts;

public class HouseholdSurveySubmissionRequest
{
    [Required, MaxLength(120)]
    public string Village { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string GramPanchayat { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string Block { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string District { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string State { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string RespondentName { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string HeadName { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Contact { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string FilledBy { get; set; } = string.Empty;

    public DateOnly? SurveyDate { get; set; }

    [Required]
    public Dictionary<string, JsonElement> Fields { get; set; } = new();
}
