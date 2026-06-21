using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SurveyApi.Data;
using SurveyApi.Models;
using SurveyApi.Security;
using System.Text.Json;

namespace SurveyApi.Controllers;

[ApiController]
[Route("api/admin")]
[AdminAuthorize]
public class AdminController(SurveyDbContext db) : ControllerBase
{
    // ---------- Submissions: list with search / paging ----------

    [HttpGet("households")]
    public async Task<IActionResult> GetHouseholds(int skip = 0, int take = 25, string? search = null)
    {
        var query = db.HouseholdSurveySubmissions.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            query = query.Where(x =>
                x.RespondentName.Contains(s) ||
                x.HeadName.Contains(s) ||
                x.Village.Contains(s) ||
                x.District.Contains(s) ||
                x.Block.Contains(s) ||
                x.State.Contains(s) ||
                x.Contact.Contains(s) ||
                x.FilledBy.Contains(s));
        }

        var total = await query.CountAsync();
        var rows = await query
            .OrderByDescending(x => x.SubmittedAtUtc)
            .Skip(skip)
            .Take(take)
            .Select(x => new
            {
                x.Id,
                x.SubmittedAtUtc,
                x.SurveyDate,
                x.Village,
                x.GramPanchayat,
                x.Block,
                x.District,
                x.State,
                x.RespondentName,
                x.HeadName,
                x.Contact,
                x.FilledBy,
                x.PayloadJson
            })
            .ToListAsync();

        return Ok(new { total, skip, take, rows });
    }

    [HttpGet("villages")]
    public async Task<IActionResult> GetVillages(int skip = 0, int take = 25, string? search = null)
    {
        var query = db.VillageSurveySubmissions.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            query = query.Where(x =>
                x.VillageName.Contains(s) ||
                x.District.Contains(s) ||
                x.Block.Contains(s) ||
                x.State.Contains(s) ||
                x.GramPanchayat.Contains(s) ||
                x.FilledBy.Contains(s));
        }

        var total = await query.CountAsync();
        var rows = await query
            .OrderByDescending(x => x.SubmittedAtUtc)
            .Skip(skip)
            .Take(take)
            .Select(x => new
            {
                x.Id,
                x.SubmittedAtUtc,
                x.SurveyDate,
                x.VillageId,
                x.VillageName,
                x.GramPanchayat,
                x.Block,
                x.District,
                x.State,
                x.FilledBy,
                x.ContactNumber,
                x.PayloadJson
            })
            .ToListAsync();

        return Ok(new { total, skip, take, rows });
    }

    // ---------- Single submission (full detail) ----------

    [HttpGet("households/{id:guid}")]
    public async Task<IActionResult> GetHousehold(Guid id)
    {
        var row = await db.HouseholdSurveySubmissions.FirstOrDefaultAsync(x => x.Id == id);
        return row == null ? NotFound() : Ok(row);
    }

    [HttpGet("villages/{id:guid}")]
    public async Task<IActionResult> GetVillage(Guid id)
    {
        var row = await db.VillageSurveySubmissions.FirstOrDefaultAsync(x => x.Id == id);
        return row == null ? NotFound() : Ok(row);
    }

    // ---------- Delete submissions ----------

    [HttpDelete("households/{id:guid}")]
    public async Task<IActionResult> DeleteHousehold(Guid id)
    {
        var row = await db.HouseholdSurveySubmissions.FindAsync(id);
        if (row == null) return NotFound();
        db.HouseholdSurveySubmissions.Remove(row);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("villages/{id:guid}")]
    public async Task<IActionResult> DeleteVillage(Guid id)
    {
        var row = await db.VillageSurveySubmissions.FindAsync(id);
        if (row == null) return NotFound();
        db.VillageSurveySubmissions.Remove(row);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // ---------- Dashboard stats ----------

    [HttpGet("stats/overview")]
    public async Task<IActionResult> Overview()
    {
        var today = DateTime.UtcNow.Date;
        var weekAgo = today.AddDays(-6);

        var households = await db.HouseholdSurveySubmissions.CountAsync();
        var villages = await db.VillageSurveySubmissions.CountAsync();
        var householdsToday = await db.HouseholdSurveySubmissions.CountAsync(x => x.SubmittedAtUtc >= today);
        var villagesToday = await db.VillageSurveySubmissions.CountAsync(x => x.SubmittedAtUtc >= today);
        var householdsWeek = await db.HouseholdSurveySubmissions.CountAsync(x => x.SubmittedAtUtc >= weekAgo);
        var villagesWeek = await db.VillageSurveySubmissions.CountAsync(x => x.SubmittedAtUtc >= weekAgo);
        var masterKeys = await db.MasterData.CountAsync();
        var districts = await db.HouseholdSurveySubmissions.Select(x => x.District).Distinct().CountAsync();

        var latestHousehold = await db.HouseholdSurveySubmissions
            .OrderByDescending(x => x.SubmittedAtUtc)
            .Select(x => (DateTime?)x.SubmittedAtUtc)
            .FirstOrDefaultAsync();
        var latestVillage = await db.VillageSurveySubmissions
            .OrderByDescending(x => x.SubmittedAtUtc)
            .Select(x => (DateTime?)x.SubmittedAtUtc)
            .FirstOrDefaultAsync();

        return Ok(new
        {
            households,
            villages,
            total = households + villages,
            today = householdsToday + villagesToday,
            last7Days = householdsWeek + villagesWeek,
            masterKeys,
            districts,
            lastSubmissionUtc = new[] { latestHousehold, latestVillage }.Where(d => d != null).Max()
        });
    }

    [HttpGet("stats/timeseries")]
    public async Task<IActionResult> TimeSeries(int days = 14)
    {
        days = Math.Clamp(days, 1, 90);
        var start = DateTime.UtcNow.Date.AddDays(-(days - 1));

        var hh = await db.HouseholdSurveySubmissions
            .Where(x => x.SubmittedAtUtc >= start)
            .GroupBy(x => x.SubmittedAtUtc.Date)
            .Select(g => new { Date = g.Key, Count = g.Count() })
            .ToListAsync();

        var vv = await db.VillageSurveySubmissions
            .Where(x => x.SubmittedAtUtc >= start)
            .GroupBy(x => x.SubmittedAtUtc.Date)
            .Select(g => new { Date = g.Key, Count = g.Count() })
            .ToListAsync();

        var series = Enumerable.Range(0, days).Select(i =>
        {
            var date = start.AddDays(i);
            return new
            {
                date = date.ToString("yyyy-MM-dd"),
                household = hh.FirstOrDefault(x => x.Date == date)?.Count ?? 0,
                village = vv.FirstOrDefault(x => x.Date == date)?.Count ?? 0
            };
        });

        return Ok(series);
    }

    [HttpGet("stats/by-district")]
    public async Task<IActionResult> ByDistrict(int top = 8)
    {
        top = Math.Clamp(top, 1, 50);
        var data = await db.HouseholdSurveySubmissions
            .GroupBy(x => x.District)
            .Select(g => new { district = g.Key, count = g.Count() })
            .OrderByDescending(x => x.count)
            .Take(top)
            .ToListAsync();
        return Ok(data);
    }

    // ---------- Master data ----------

    [HttpGet("master")]
    [Microsoft.AspNetCore.Authorization.AllowAnonymous] // public: survey forms read master lists to populate dropdowns
    public async Task<IActionResult> GetMaster()
    {
        var data = await db.MasterData.OrderBy(x => x.Key).ToListAsync();
        return Ok(data.Select(d => new { d.Key, Values = JsonSerializer.Deserialize<string[]>(d.ValuesJson) }));
    }

    [HttpPost("master")]
    public async Task<IActionResult> UpsertMaster([FromBody] MasterUpsertRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Key)) return BadRequest("Key is required");

        var key = req.Key.Trim();
        var entry = await db.MasterData.FindAsync(key);
        var json = JsonSerializer.Serialize(req.Values ?? Array.Empty<string>());
        if (entry == null)
        {
            entry = new MasterData { Key = key, ValuesJson = json };
            db.MasterData.Add(entry);
        }
        else
        {
            entry.ValuesJson = json;
            db.MasterData.Update(entry);
        }

        await db.SaveChangesAsync();
        return Ok(new { key, values = req.Values });
    }

    [HttpDelete("master/{key}")]
    public async Task<IActionResult> DeleteMaster(string key)
    {
        var entry = await db.MasterData.FindAsync(key);
        if (entry == null) return NotFound();
        db.MasterData.Remove(entry);
        await db.SaveChangesAsync();
        return NoContent();
    }

    public record MasterUpsertRequest(string Key, string[]? Values);
}
