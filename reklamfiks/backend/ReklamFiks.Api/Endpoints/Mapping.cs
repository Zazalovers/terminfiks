using System.Text.Json;
using System.Text.Json.Nodes;
using ReklamFiks.Api.Models;
using ReklamFiks.Api.Rules;

namespace ReklamFiks.Api.Endpoints;

public static class Mapping
{
    public static JsonElement Json(string text) => JsonSerializer.Deserialize<JsonElement>(text);

    public static TodoDto ToDto(this Todo todo, Client c) =>
        new(todo.Kind, c.Id, c.Name, c.WhatsApp, c.Instagram, todo.Pack?.Id, todo.Pack?.Token, todo.Since);

    public static PackRow ToRow(this Pack p, DateTime now) => new(
        p.Id, p.Status, p.Token, p.Currency, p.OnceCents, p.WeeklyCents, p.ChosenPlan, p.CreatedAt, p.SentAt, p.FirstOpenedAt,
        p.OpenCount, p.AnsweredAt, p.PaidAt, p.FollowUps, PackRules.IsExpired(p, now));

    public static ClientDto ToDto(this Client c, DateTime now) => new(
        c.Id, c.Name, c.City, c.Category, c.WhatsApp, c.Instagram, c.Currency, c.Note, c.Source, c.CreatedAt,
        c.MonthlyPriceCents, c.MonthlyPaidUntil, Json(c.BriefJson),
        c.Packs.OrderByDescending(p => p.CreatedAt).Select(p => p.ToRow(now)),
        c.Payments.OrderByDescending(p => p.PaidAt).Select(p => new PaymentRow(p.Id, p.Plan, p.PackId, p.AmountCents, p.Currency, p.PaidAt)),
        TodoRules.For(c, now)?.ToDto(c));

    public static PackDto ToDto(this Pack p, DateTime now) => new(
        p.Id, p.ClientId, p.Client!.Name, p.Client.WhatsApp, p.Client.Instagram, p.Status, p.Token, p.Currency,
        p.OnceCents, p.WeeklyCents, p.ChosenPlan, p.CreatedAt, p.SentAt, p.FirstOpenedAt, p.OpenCount, p.PaidAt, p.FollowUps,
        PackRules.IsExpired(p, now), PackRules.IsMonthlyActive(p.Client, now),
        p.SentAt is null && p.PaidAt is null && !PackRules.IsMonthlyActive(p.Client, now) && PackRules.SampleUsed(p.Client, p), Json(p.DesignJson), Json(p.Client.BriefJson),
        p.Files.Select(f => new FileRow(f.Variant, f.Name, f.Size, f.SavedAt)),
        p.Client.Packs.Where(other => other.Id < p.Id).OrderByDescending(other => other.Id).Take(4).Select(AdsOf));

    private static IEnumerable<EarlierAd> AdsOf(Pack pack) =>
        (JsonNode.Parse(pack.DesignJson)?["ads"] as JsonArray ?? []).Select(ad => new EarlierAd((string?)ad?["design"] ?? "", (string?)ad?["headline"] ?? ""));

    public static SettingsDto ToDto(this Settings s) => new(
        s.SellerName, s.WhatsApp, s.PaymentInfo, s.PaymentLink, s.Imprint,
        s.OnceChfCents, s.WeeklyChfCents, s.OnceEurCents, s.WeeklyEurCents, s.Currency, s.MonthlyGoalCents);
}
