using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace SurveyApi.Contracts;

public class VillageSurveySubmissionRequest
{
    [MaxLength(80)]
    public string? VillageId { get; set; }

    [Required, MaxLength(120)]
    public string VillageName { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string GramPanchayat { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string Block { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string District { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string State { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string FilledBy { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? ContactNumber { get; set; }

    public DateOnly? SurveyDate { get; set; }

    [Required]
    public Dictionary<string, JsonElement> Fields { get; set; } = new();
}
