using System.Buffers.Text;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using ReklamFiks.Api.Data;
using ReklamFiks.Api.Models;
using ReklamFiks.Api.Rules;

namespace ReklamFiks.Api.Endpoints;

/// <summary>Everything the seller does. Needs the login.</summary>
public static class StudioEndpoints
{
    private const int MaxDesignLength = 60_000;

    /// <summary>"This month" on the dashboard follows the seller's calendar. Switzerland and Kosovo share this one.</summary>
    private static readonly TimeZoneInfo Zone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Zurich");

    public static RouteGroupBuilder MapStudio(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api/studio").RequireAuthorization(LoginEndpoints.SellerPolicy);

        api.MapGet("/dashboard", Dashboard);

        api.MapGet("/settings", async (AppDbContext db) => (await db.Settings.SingleAsync()).ToDto());
        api.MapPut("/settings", async (SettingsDto input, AppDbContext db) =>
        {
            db.Entry(await db.Settings.SingleAsync()).CurrentValues.SetValues(input);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapGet("/clients", async (AppDbContext db, TimeProvider clock) =>
        {
            var now = Now(clock);
            var clients = await db.Clients.AsNoTracking().Include(c => c.Packs).AsSplitQuery().ToListAsync();
            return clients.OrderByDescending(c => c.Packs.Select(p => p.SentAt ?? p.CreatedAt).Append(c.CreatedAt).Max()).Select(c =>
            {
                var latest = c.Packs.MaxBy(p => p.CreatedAt);
                return new ClientRow(c.Id, c.Name, c.City, c.Category, c.Source, PackRules.IsMonthlyActive(c, now),
                    latest?.Status, c.Packs.Max(p => p.SentAt), TodoRules.For(c, now)?.Kind);
            });
        });

        api.MapPost("/clients", async (ClientInput input, AppDbContext db, TimeProvider clock) =>
        {
            var client = new Client { Name = input.Name, CreatedAt = Now(clock) };
            Apply(client, input);
            db.Clients.Add(client);
            await db.SaveChangesAsync();
            return Results.Ok(client.ToDto(Now(clock)));
        });

        api.MapGet("/clients/{id:int}", async (int id, AppDbContext db, TimeProvider clock) =>
            await FullClient(db, id) is { } client ? Results.Ok(client.ToDto(Now(clock))) : Results.NotFound());

        api.MapPut("/clients/{id:int}", async (int id, ClientInput input, AppDbContext db, TimeProvider clock) =>
        {
            if (await FullClient(db, id) is not { } client) return Results.NotFound();
            PackRules.MoveTo(input.Currency, client, await db.Settings.SingleAsync());
            Apply(client, input);
            await db.SaveChangesAsync();
            return Results.Ok(client.ToDto(Now(clock)));
        });

        // A11: packs, payments and files go too.
        api.MapDelete("/clients/{id:int}", async (int id, AppDbContext db, PackStorage storage) =>
        {
            if (await FullClient(db, id) is not { } client) return Results.NotFound();
            var packs = client.Packs.Select(p => p.Id).ToList();
            db.Clients.Remove(client);
            await db.SaveChangesAsync();
            packs.ForEach(storage.DeletePack);
            return Results.NoContent();
        });

        api.MapPost("/clients/{id:int}/packs", async (int id, AppDbContext db, TimeProvider clock) =>
        {
            if (await FullClient(db, id) is not { } client) return Results.NotFound();
            var (once, weekly) = (await db.Settings.SingleAsync()).PricesIn(client.Currency);
            var pack = new Pack
            {
                Client = client, Token = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(16)), CreatedAt = Now(clock),
                Currency = client.Currency, OnceCents = once, WeeklyCents = weekly, // A8
            };
            db.Packs.Add(pack);
            await db.SaveChangesAsync();
            return Results.Ok(pack.ToDto(Now(clock)));
        });

        api.MapPost("/clients/{id:int}/payments", async (int id, PaymentInput input, AppDbContext db, TimeProvider clock) =>
        {
            var now = Now(clock);
            if (await FullClient(db, id) is not { } client) return Results.NotFound();
            var pack = client.Packs.Find(p => p.Id == input.PackId);
            if (pack is null && (input.PackId is not null || input.Plan == Plan.Once)) return Results.NotFound();

            if (pack is not null)
            {
                pack.Status = PackStatus.Paid;
                pack.PaidAt = now;
                pack.ChosenPlan = input.Plan;
            }
            if (input.Plan == Plan.Weekly)
            {
                client.MonthlyPriceCents = input.AmountCents;
                client.MonthlyPaidUntil = PackRules.ExtendMonth(client.MonthlyPaidUntil, now);
            }
            var payment = new Payment
            {
                ClientId = id, PackId = pack?.Id, Plan = input.Plan, AmountCents = input.AmountCents, Currency = client.Currency, PaidAt = now,
            };
            db.Payments.Add(payment);
            await db.SaveChangesAsync();
            return Results.Ok(new { payment.Id });
        });

        // For a wrong tap. Locks the files again.
        api.MapDelete("/payments/{id:int}", async (int id, AppDbContext db) =>
        {
            if (await db.Payments.FindAsync(id) is not { } payment) return Results.NotFound();
            var client = (await FullClient(db, payment.ClientId))!;
            db.Payments.Remove(payment);
            if (client.Packs.Find(p => p.Id == payment.PackId) is { } pack)
            {
                pack.Status = pack.SentAt is null ? PackStatus.Draft : PackStatus.Interested;
                pack.PaidAt = null;
            }
            if (payment.Plan == Plan.Weekly)
            {
                var before = client.Payments.Where(p => p != payment && p.Plan == Plan.Weekly).MaxBy(p => p.PaidAt);
                client.MonthlyPriceCents = before?.AmountCents;
                client.MonthlyPaidUntil = before is null ? null : client.MonthlyPaidUntil?.AddMonths(-1);
            }
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/clients/{id:int}/stop-monthly", async (int id, AppDbContext db) =>
        {
            if (await db.Clients.FindAsync(id) is not { } client) return Results.NotFound();
            (client.MonthlyPaidUntil, client.MonthlyPriceCents) = (null, null);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        MapPacks(api);
        return api;
    }

    private static void MapPacks(RouteGroupBuilder api)
    {
        api.MapGet("/packs/{id:int}", async (int id, AppDbContext db, TimeProvider clock) =>
            await FullPack(db, id) is { } pack ? Results.Ok(pack.ToDto(Now(clock))) : Results.NotFound());

        api.MapPut("/packs/{id:int}", async (int id, PackInput input, AppDbContext db) =>
        {
            if (await db.Packs.FindAsync(id) is not { } pack) return Results.NotFound();
            var design = input.Design.GetRawText();
            if (design.Length > MaxDesignLength) return Results.BadRequest();
            pack.DesignJson = design;
            pack.OnceCents = input.OnceCents ?? pack.OnceCents;
            pack.WeeklyCents = input.WeeklyCents ?? pack.WeeklyCents;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapDelete("/packs/{id:int}", async (int id, AppDbContext db, PackStorage storage) =>
        {
            if (await db.Packs.FindAsync(id) is not { } pack) return Results.NotFound();
            db.Packs.Remove(pack);
            await db.SaveChangesAsync();
            storage.DeletePack(id);
            return Results.NoContent();
        });

        api.MapPut("/packs/{id:int}/files/{folder}/{name}", async (int id, string folder, string name, HttpRequest request, AppDbContext db, PackStorage storage, TimeProvider clock) =>
        {
            if (!PackStorage.TryRead(folder, name, out var variant)) return Results.BadRequest();
            if (await FullPack(db, id) is not { } pack) return Results.NotFound();
            var size = await storage.Save(id, variant, name, request.Body, request.HttpContext.RequestAborted);
            var file = pack.Files.Find(f => f.Variant == variant && f.Name == name);
            if (file is null) pack.Files.Add(file = new PackFile { Name = name, Variant = variant });
            (file.Size, file.SavedAt) = (size, Now(clock));
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapGet("/packs/{id:int}/files/{folder}/{name}", async (int id, string folder, string name, AppDbContext db, PackStorage storage) =>
            PackStorage.TryRead(folder, name, out var variant) && await db.PackFiles.AnyAsync(f => f.PackId == id && f.Variant == variant && f.Name == name)
                ? Results.File(storage.PathOf(id, variant, name), PackStorage.ContentType(name), enableRangeProcessing: true)
                : Results.NotFound());

        api.MapPost("/packs/{id:int}/sent", async (int id, AppDbContext db, TimeProvider clock) =>
        {
            var now = Now(clock);
            if (await FullPack(db, id) is not { } pack) return Results.NotFound();
            if (pack.SentAt is not null) return Refuse("already_sent");
            if (pack.Files.TrueForAll(f => f.Variant != FileVariant.Preview)) return Refuse("no_files");
            var client = (await FullClient(db, pack.ClientId))!;
            if (pack.PaidAt is null && PackRules.IsMonthlyActive(client, now))
                (pack.PaidAt, pack.ChosenPlan) = (now, Plan.Weekly); // A9: a paying monthly shop gets the clean files straight away.
            if (pack.PaidAt is null && PackRules.SampleUsed(client, pack)) return Refuse("sample_used"); // A3
            pack.SentAt = now;
            pack.Status = pack.PaidAt is null ? PackStatus.Sent : PackStatus.Paid;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/packs/{id:int}/follow-up", async (int id, AppDbContext db, TimeProvider clock) =>
        {
            if (await db.Packs.FindAsync(id) is not { } pack) return Results.NotFound();
            if (pack.Status != PackStatus.Sent || pack.FollowUps >= PackRules.MaxFollowUps) return Refuse("no_follow_up"); // A4
            pack.FollowUps++;
            pack.LastFollowUpAt = Now(clock);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/packs/{id:int}/close", async (int id, AppDbContext db) =>
        {
            if (await db.Packs.FindAsync(id) is not { } pack) return Results.NotFound();
            if (pack.Status is not (PackStatus.Sent or PackStatus.Interested)) return Refuse("not_open");
            pack.Status = PackStatus.Lost;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/packs/{id:int}/result-asked", async (int id, AppDbContext db) =>
        {
            if (await db.Packs.FindAsync(id) is not { } pack) return Results.NotFound();
            pack.ResultAsked = true;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }

    private static async Task<DashboardDto> Dashboard(AppDbContext db, TimeProvider clock)
    {
        var now = Now(clock);
        var settings = await db.Settings.AsNoTracking().SingleAsync();
        var clients = await db.Clients.AsNoTracking().Include(c => c.Packs).AsSplitQuery().ToListAsync();
        var packs = clients.SelectMany(c => c.Packs).ToList();

        var local = TimeZoneInfo.ConvertTimeFromUtc(now, Zone);
        var monthStart = TimeZoneInfo.ConvertTimeToUtc(new DateTime(local.Year, local.Month, 1), Zone);
        var payments = await db.Payments.AsNoTracking().Where(p => p.PaidAt >= monthStart).ToListAsync();

        var money = Enum.GetValues<Currency>()
            .Select(currency => new MoneyDto(
                currency,
                payments.Where(p => p.Currency == currency).Sum(p => p.AmountCents),
                clients.Where(c => c.Currency == currency && PackRules.IsMonthlyActive(c, now)).Sum(c => c.MonthlyPriceCents ?? 0),
                packs.Where(p => p.Currency == currency && p.Status == PackStatus.Interested)
                    .Sum(p => p.ChosenPlan == Plan.Weekly ? p.WeeklyCents : p.OnceCents)))
            // Always the seller's own currency, the other one only if there is money in it.
            .Where(m => m.Currency == settings.Currency || m.MonthCents + m.RecurringCents + m.OpenCents > 0)
            .OrderByDescending(m => m.Currency == settings.Currency);

        var recent = packs.Where(p => p.SentAt > now.AddDays(-30)).ToList();
        var funnel = new FunnelDto(
            recent.Count,
            recent.Count(p => p.OpenCount > 0),
            recent.Count(p => p.Status is PackStatus.Interested or PackStatus.Paid),
            recent.Count(p => p.Status is PackStatus.Paid));

        var todos = clients
            .Select(c => (Client: c, Todo: TodoRules.For(c, now)))
            .Where(x => x.Todo is not null)
            // Money first (the enum is in order of the rules), then the oldest.
            .OrderBy(x => x.Todo!.Kind).ThenBy(x => x.Todo!.Since)
            .Select(x => x.Todo!.ToDto(x.Client));

        return new DashboardDto(todos, money, settings.Currency, settings.MonthlyGoalCents, funnel, clients.Count);
    }

    private static DateTime Now(TimeProvider clock) => clock.GetUtcNow().UtcDateTime;

    private static IResult Refuse(string reason) => Results.Conflict(new { reason });

    private static void Apply(Client client, ClientInput input)
    {
        client.Name = input.Name.Trim();
        client.City = input.City.Trim();
        client.Category = input.Category;
        client.WhatsApp = input.WhatsApp;
        client.Instagram = input.Instagram;
        client.Currency = input.Currency;
        client.Note = input.Note?.Trim() ?? "";
        client.BriefJson = input.Brief.GetRawText();
    }

    private static Task<Client?> FullClient(AppDbContext db, int id) =>
        db.Clients.Include(c => c.Packs).Include(c => c.Payments).AsSplitQuery().SingleOrDefaultAsync(c => c.Id == id);

    private static Task<Pack?> FullPack(AppDbContext db, int id) =>
        db.Packs.Include(p => p.Client!.Packs).Include(p => p.Files).AsSplitQuery().SingleOrDefaultAsync(p => p.Id == id);
}
