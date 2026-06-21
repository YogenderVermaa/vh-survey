using Microsoft.EntityFrameworkCore;
using SurveyApi.Models;

namespace SurveyApi.Data;

public class SurveyDbContext(DbContextOptions<SurveyDbContext> options) : DbContext(options)
{
    public DbSet<HouseholdSurveySubmission> HouseholdSurveySubmissions => Set<HouseholdSurveySubmission>();
    public DbSet<VillageSurveySubmission> VillageSurveySubmissions => Set<VillageSurveySubmission>();
    public DbSet<SurveyApi.Models.MasterData> MasterData => Set<SurveyApi.Models.MasterData>();
    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<HouseholdSurveySubmission>(entity =>
        {
            entity.ToTable("HouseholdSurveySubmissions");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Village).HasMaxLength(120).IsRequired();
            entity.Property(x => x.GramPanchayat).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Block).HasMaxLength(120).IsRequired();
            entity.Property(x => x.District).HasMaxLength(120).IsRequired();
            entity.Property(x => x.State).HasMaxLength(120).IsRequired();
            entity.Property(x => x.RespondentName).HasMaxLength(150).IsRequired();
            entity.Property(x => x.HeadName).HasMaxLength(150).IsRequired();
            entity.Property(x => x.Contact).HasMaxLength(20).IsRequired();
            entity.Property(x => x.FilledBy).HasMaxLength(150).IsRequired();
            entity.Property(x => x.ClientIp).HasMaxLength(64);
            entity.Property(x => x.UserAgent).HasMaxLength(512);
            entity.HasIndex(x => new { x.State, x.District, x.Block, x.Village });
            entity.HasIndex(x => x.SubmittedAtUtc);
        });

        modelBuilder.Entity<VillageSurveySubmission>(entity =>
        {
            entity.ToTable("VillageSurveySubmissions");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.VillageId).HasMaxLength(80);
            entity.Property(x => x.VillageName).HasMaxLength(120).IsRequired();
            entity.Property(x => x.GramPanchayat).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Block).HasMaxLength(120).IsRequired();
            entity.Property(x => x.District).HasMaxLength(120).IsRequired();
            entity.Property(x => x.State).HasMaxLength(120).IsRequired();
            entity.Property(x => x.FilledBy).HasMaxLength(150).IsRequired();
            entity.Property(x => x.ContactNumber).HasMaxLength(20);
            entity.Property(x => x.ClientIp).HasMaxLength(64);
            entity.Property(x => x.UserAgent).HasMaxLength(512);
            entity.HasIndex(x => new { x.State, x.District, x.Block, x.VillageName });
            entity.HasIndex(x => x.SubmittedAtUtc);
        });

        modelBuilder.Entity<SurveyApi.Models.MasterData>(entity =>
        {
            entity.ToTable("MasterData");
            entity.HasKey(x => x.Key);
            entity.Property(x => x.Key).HasMaxLength(120).IsRequired();
            entity.Property(x => x.ValuesJson).IsRequired();
        });

        modelBuilder.Entity<AdminUser>(entity =>
        {
            entity.ToTable("AdminUsers");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Username).HasMaxLength(80).IsRequired();
            entity.Property(x => x.PasswordHash).HasMaxLength(400).IsRequired();
            entity.Property(x => x.DisplayName).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Role).HasMaxLength(40).IsRequired();
            entity.HasIndex(x => x.Username).IsUnique();
        });
    }
}
