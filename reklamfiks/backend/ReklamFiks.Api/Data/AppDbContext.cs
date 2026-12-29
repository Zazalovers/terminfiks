using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using ReklamFiks.Api.Models;

namespace ReklamFiks.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Client> Clients => Set<Client>();
    public DbSet<Pack> Packs => Set<Pack>();
    public DbSet<PackFile> PackFiles => Set<PackFile>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Settings> Settings => Set<Settings>();

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        // Store every enum as text so the SQLite file is readable.
        builder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(20);
        // SQLite forgets that a time is UTC (A12). Without this, browsers would show it as local time.
        builder.Properties<DateTime>().HaveConversion<UtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Client>(e =>
        {
            // NOCASE: "KAFE RRAPI" and "Kafe Rrapi" are the same shop (A3).
            e.Property(x => x.Name).HasMaxLength(80).UseCollation("NOCASE");
            e.Property(x => x.City).HasMaxLength(60).UseCollation("NOCASE");
            e.Property(x => x.Instagram).HasMaxLength(30).UseCollation("NOCASE");
            e.Property(x => x.WhatsApp).HasMaxLength(15);
            e.Property(x => x.Category).HasMaxLength(20);
            e.Property(x => x.Note).HasMaxLength(1000);
        });

        b.Entity<Pack>(e =>
        {
            e.HasIndex(x => x.Token).IsUnique();
            e.Property(x => x.Token).HasMaxLength(32);
            e.HasOne(x => x.Client).WithMany(c => c.Packs).HasForeignKey(x => x.ClientId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<PackFile>(e =>
        {
            e.HasIndex(x => new { x.PackId, x.Variant, x.Name }).IsUnique();
            e.Property(x => x.Name).HasMaxLength(50);
            e.HasOne<Pack>().WithMany(p => p.Files).HasForeignKey(x => x.PackId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Payment>(e =>
        {
            e.HasIndex(x => x.PaidAt);
            e.HasOne(x => x.Client).WithMany(c => c.Payments).HasForeignKey(x => x.ClientId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<Pack>().WithMany().HasForeignKey(x => x.PackId).OnDelete(DeleteBehavior.SetNull);
        });

        b.Entity<Settings>(e =>
        {
            e.Property(x => x.SellerName).HasMaxLength(80);
            e.Property(x => x.WhatsApp).HasMaxLength(15);
            e.Property(x => x.PaymentInfo).HasMaxLength(500);
            e.Property(x => x.PaymentLink).HasMaxLength(300);
            e.Property(x => x.Imprint).HasMaxLength(500);
            e.HasData(new Settings());
        });
    }

    private class UtcConverter() : ValueConverter<DateTime, DateTime>(v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
}
