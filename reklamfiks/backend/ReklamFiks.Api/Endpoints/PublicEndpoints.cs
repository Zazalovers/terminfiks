using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using ReklamFiks.Api.Data;
using ReklamFiks.Api.Models;
using ReklamFiks.Api.Rules;

namespace ReklamFiks.Api.Endpoints;

/// <summary>What people without a login can do: read the landing page, ask for a sample, open their own link.</summary>
public static class PublicEndpoints
{
    public static void MapPublic(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api/public");

        api.MapGet("/site", async (AppDbContext db) =>
        {
            var s = await db.Settings.AsNoTracking().SingleAsync();
            return new
            {
                s.SellerName, s.WhatsApp, s.Imprint,
                prices = new Dictionary<string, object>
                {
                    [nameof(Currency.CHF)] = new { onceCents = s.OnceChfCents, weeklyCents = s.WeeklyChfCents },
                    [nameof(Currency.EUR)] = new { onceCents = s.OnceEurCents, weeklyCents = s.WeeklyEurCents },
                },
            };
        });

        api.MapPost("/leads", async (LeadInput input, AppDbContext db, TimeProvider clock) =>
        {
            if (input.WhatsApp.Length == 0 && input.Instagram.Length == 0)
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["whatsApp"] = ["A WhatsApp number or an Instagram name is needed."] });
            var brief = input.Brief.GetRawText();
            if (brief.Length > 8_000) return Results.BadRequest();

            // Same answer in every case: nobody learns whether a shop is already in the list.
            if (!string.IsNullOrEmpty(input.Website)) return Results.Accepted();
            var (name, city) = (input.Name.Trim(), input.City.Trim());
            var known = await db.Clients.AnyAsync(c =>
                (c.Name == name && c.City == city) ||
                (input.WhatsApp != "" && c.WhatsApp == input.WhatsApp) ||
                (input.Instagram != "" && c.Instagram == input.Instagram));
            if (!known)
            {
                db.Clients.Add(new Client
                {
                    Name = name, City = city, Category = input.Category, WhatsApp = input.WhatsApp, Instagram = input.Instagram,
                    Currency = input.Currency, BriefJson = brief, Source = ClientSource.Landing, CreatedAt = clock.GetUtcNow().UtcDateTime,
                });
                await db.SaveChangesAsync();
            }
            return Results.Accepted();
        }).RequireRateLimiting(Limits.Leads);

        api.MapGet("/packs/{token}", async (string token, HttpContext http, AppDbContext db, TimeProvider clock) =>
        {
            var now = clock.GetUtcNow().UtcDateTime;
            var pack = await Find(db, token);
            if (pack is null) return Results.NotFound();

            var settings = await db.Settings.AsNoTracking().SingleAsync();
            var status = StatusOf(pack, now);
            if (http.User.Identity?.IsAuthenticated != true)
            {
                if (PackRules.IsNewVisit(pack, now)) pack.OpenCount++;
                pack.FirstOpenedAt ??= now;
                pack.LastOpenedAt = now;
                await db.SaveChangesAsync();
            }

            // Only what the page shows. The full design would let anybody draw the clean ads themselves (A6).
            var design = JsonNode.Parse(pack.DesignJson)!;
            var ads = design["ads"]?.AsArray().Select(ad => new
            {
                headline = (string?)ad?["headline"], caption = (string?)ad?["caption"],
                hashtags = ad?["hashtags"]?.AsArray().Select(tag => (string?)tag),
            });
            var readable = status is "unlocked" ? FileVariant.Final : FileVariant.Preview;
            return Results.Ok(new
            {
                shop = pack.Client!.Name,
                status,
                language = (string?)design["brief"]?["language"],
                accent = (string?)design["brief"]?["accent"],
                ads,
                plan = status is "unlocked" ? design["plan"] : null,
                files = status is "expired" ? [] : pack.Files.Where(f => f.Variant == readable).Select(f => new { f.Variant, f.Name, f.Size }),
                pack.Currency, pack.OnceCents, pack.WeeklyCents, pack.ChosenPlan,
                expiresAt = status is "open" or "interested" ? pack.SentAt?.AddDays(30) : null,
                seller = new
                {
                    name = settings.SellerName, settings.WhatsApp,
                    paymentInfo = status is "interested" ? settings.PaymentInfo : "",
                    paymentLink = status is "interested" ? settings.PaymentLink : "",
                },
            });
        });

        api.MapPost("/packs/{token}/answer", async (string token, AnswerInput input, AppDbContext db, TimeProvider clock) =>
        {
            var now = clock.GetUtcNow().UtcDateTime;
            var pack = await Find(db, token);
            if (pack is null) return Results.NotFound();
            if (PackRules.IsExpired(pack, now)) return Results.StatusCode(StatusCodes.Status410Gone);
            if (pack.Status == PackStatus.Paid) return Results.Conflict();

            pack.AnsweredAt = now;
            pack.Status = input.Answer == Answer.No ? PackStatus.Lost : PackStatus.Interested;
            pack.ChosenPlan = input.Answer switch { Answer.Once => Plan.Once, Answer.Weekly => Plan.Weekly, _ => null };
            await db.SaveChangesAsync();
            return Results.NoContent();
        }).RequireRateLimiting(Limits.Answers);

        api.MapGet("/packs/{token}/files/{folder}/{name}", async (string token, string folder, string name, bool? download, HttpContext http, AppDbContext db, PackStorage storage, TimeProvider clock) =>
        {
            if (!PackStorage.TryRead(folder, name, out var variant) || variant == FileVariant.Source) return Results.NotFound();
            if (await Find(db, token) is not { } pack) return Results.NotFound();
            if (PackRules.IsExpired(pack, clock.GetUtcNow().UtcDateTime)) return Results.StatusCode(StatusCodes.Status410Gone);
            if (variant == FileVariant.Final && pack.Status != PackStatus.Paid) return Results.StatusCode(StatusCodes.Status403Forbidden);
            var file = pack.Files.Find(f => f.Variant == variant && f.Name == name);
            if (file is null) return Results.NotFound();
            http.Response.Headers.CacheControl = "private, no-cache";
            return Results.File(
                storage.PathOf(pack.Id, variant, name), PackStorage.ContentType(name), download == true ? name : null,
                lastModified: file.SavedAt, enableRangeProcessing: true);
        });
    }

    /// <summary>A pack exists for others only once it was sent.</summary>
    private static Task<Pack?> Find(AppDbContext db, string token) =>
        db.Packs.Include(p => p.Client).Include(p => p.Files).SingleOrDefaultAsync(p => p.Token == token && p.SentAt != null);

    private static string StatusOf(Pack pack, DateTime now) =>
        PackRules.IsExpired(pack, now) ? "expired" : pack.Status switch
        {
            PackStatus.Paid => "unlocked",
            PackStatus.Interested => "interested",
            PackStatus.Lost => "closed",
            _ => "open",
        };
}
