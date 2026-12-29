namespace ReklamFiks.Api.Models;

/// <summary>Money that arrived. Entered by hand, the app doesn't take payments itself.</summary>
public class Payment
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public Client? Client { get; set; }
    public int? PackId { get; set; }
    public Plan Plan { get; set; }
    public int AmountCents { get; set; }
    public Currency Currency { get; set; }
    public DateTime PaidAt { get; set; }
}
