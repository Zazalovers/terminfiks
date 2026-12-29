namespace ReklamFiks.Api.Models;

/// <summary>One row with everything about the seller.</summary>
public class Settings
{
    public int Id { get; set; } = 1;
    public string SellerName { get; set; } = "";

    /// <summary>Digits with country code.</summary>
    public string WhatsApp { get; set; } = "";

    /// <summary>Shown to the owner after "I want this", e.g. IBAN or TWINT number.</summary>
    public string PaymentInfo { get; set; } = "";
    public string PaymentLink { get; set; } = "";

    /// <summary>Who runs the site: name and address, required by law on a commercial page.</summary>
    public string Imprint { get; set; } = "";

    public int OnceChfCents { get; set; } = 99_00;
    public int WeeklyChfCents { get; set; } = 199_00;
    public int OnceEurCents { get; set; } = 39_00;
    public int WeeklyEurCents { get; set; } = 79_00;

    public Currency Currency { get; set; } = Currency.CHF;
    public int MonthlyGoalCents { get; set; } = 1000_00;

    public (int Once, int Weekly) PricesIn(Currency currency) =>
        currency == Currency.CHF ? (OnceChfCents, WeeklyChfCents) : (OnceEurCents, WeeklyEurCents);
}
