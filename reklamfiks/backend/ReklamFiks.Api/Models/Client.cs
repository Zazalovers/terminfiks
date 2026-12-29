namespace ReklamFiks.Api.Models;

/// <summary>A local business we make ads for.</summary>
public class Client
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public string City { get; set; } = "";
    public string Category { get; set; } = "other";

    /// <summary>Digits with country code, e.g. 41790001234. Only used to open WhatsApp.</summary>
    public string WhatsApp { get; set; } = "";

    /// <summary>Without the @.</summary>
    public string Instagram { get; set; } = "";

    /// <summary>The front end's Brief as JSON, so the next pack starts with the same details.</summary>
    public string BriefJson { get; set; } = "{}";

    public Currency Currency { get; set; }
    public ClientSource Source { get; set; }
    public string Note { get; set; } = "";
    public DateTime CreatedAt { get; set; }

    /// <summary>Set while the shop pays every month (A9).</summary>
    public int? MonthlyPriceCents { get; set; }
    public DateTime? MonthlyPaidUntil { get; set; }

    public List<Pack> Packs { get; set; } = [];
    public List<Payment> Payments { get; set; } = [];
}
