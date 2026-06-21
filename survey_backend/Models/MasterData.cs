namespace SurveyApi.Models;

public class MasterData
{
    // Key identifies the master list (e.g. "categories", "states", "villageTypes")
    public string Key { get; set; } = string.Empty;
    // JSON array of string values
    public string ValuesJson { get; set; } = "[]";
}
