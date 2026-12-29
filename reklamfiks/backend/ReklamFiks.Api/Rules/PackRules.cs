using ReklamFiks.Api.Models;

namespace ReklamFiks.Api.Rules;

/// <summary>The rules from docs/rules.md that decide what happens to a pack.</summary>
public static class PackRules
{
    /// <summary>A4</summary>
    public const int MaxFollowUps = 2;

    /// <summary>A7: an unpaid link ends 30 days after it was sent.</summary>
    public static bool IsExpired(Pack pack, DateTime now) =>
        pack.Status is not (PackStatus.Draft or PackStatus.Paid) && pack.SentAt <= now.AddDays(-30);

    /// <summary>Phones load the page again after every trip to another app. That is still the same visit.</summary>
    public static bool IsNewVisit(Pack pack, DateTime now) => !(now - pack.LastOpenedAt < TimeSpan.FromMinutes(30));

    /// <summary>A9: the shop has paid for today.</summary>
    public static bool IsMonthlyActive(Client client, DateTime now) => client.MonthlyPaidUntil >= now;

    /// <summary>Paying early must not cost the shop days, so a new month starts when the old one ends.</summary>
    public static DateTime ExtendMonth(DateTime? paidUntil, DateTime now) =>
        (paidUntil > now ? paidUntil.Value : now).AddMonths(1);

    /// <summary>A8: a shop that moves to the other currency gets your price in it. What is paid stays the way it was paid.</summary>
    public static void MoveTo(Currency currency, Client client, Settings settings)
    {
        if (client.Currency == currency) return;
        var (once, weekly) = settings.PricesIn(currency);
        client.Currency = currency;
        if (client.MonthlyPriceCents is not null) client.MonthlyPriceCents = weekly;
        foreach (var pack in client.Packs.Where(p => p.Status != PackStatus.Paid))
            (pack.Currency, pack.OnceCents, pack.WeeklyCents) = (currency, once, weekly);
    }

    /// <summary>A3: one free sample per shop. After a first payment, new offers are fine.</summary>
    public static bool SampleUsed(Client client, Pack pack) =>
        client.Packs.All(p => p.PaidAt is null) && client.Packs.Any(p => p != pack && p.SentAt is not null);
}
