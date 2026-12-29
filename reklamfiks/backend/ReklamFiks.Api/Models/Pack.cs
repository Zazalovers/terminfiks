namespace ReklamFiks.Api.Models;

/// <summary>3 ads and 1 Reel for one shop, behind one private link.</summary>
public class Pack
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public Client? Client { get; set; }

    /// <summary>128 random bits. Whoever has the link can see the sample.</summary>
    public required string Token { get; set; }

    public PackStatus Status { get; set; }

    /// <summary>The front end's AdPack as JSON.</summary>
    public string DesignJson { get; set; } = "{}";

    // Prices are copied when the pack is made (A8).
    public Currency Currency { get; set; }
    public int OnceCents { get; set; }
    public int WeeklyCents { get; set; }
    public Plan? ChosenPlan { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? SentAt { get; set; }
    public DateTime? FirstOpenedAt { get; set; }
    public DateTime? LastOpenedAt { get; set; }

    /// <summary>Visits by the shop, not page loads (see PackRules.IsNewVisit).</summary>
    public int OpenCount { get; set; }
    public DateTime? AnsweredAt { get; set; }
    public DateTime? PaidAt { get; set; }

    public int FollowUps { get; set; }
    public DateTime? LastFollowUpAt { get; set; }

    /// <summary>"Ask how it went" is done, or not wanted.</summary>
    public bool ResultAsked { get; set; }

    public List<PackFile> Files { get; set; } = [];
}

/// <summary>A file on disk. The path is made from pack, variant and name, never from user input alone.</summary>
public class PackFile
{
    public int Id { get; set; }
    public int PackId { get; set; }
    public FileVariant Variant { get; set; }
    public required string Name { get; set; }
    public long Size { get; set; }
    public DateTime SavedAt { get; set; }
}
