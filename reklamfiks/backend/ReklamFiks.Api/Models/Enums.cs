namespace ReklamFiks.Api.Models;

// Enums are stored as text in SQLite (see AppDbContext) so the database stays readable.

public enum Currency
{
    CHF,
    EUR
}

public enum ClientSource
{
    Manual,  // added in the studio
    Landing  // asked for a free sample on the landing page
}

public enum PackStatus
{
    Draft,       // still being made
    Sent,        // link is with the owner, no answer yet
    Interested,  // owner tapped "I want this", not paid yet
    Paid,        // clean files are unlocked (A6)
    Lost         // "not interested", or closed after two follow-ups (A4)
}

public enum Plan
{
    Once,
    Weekly  // paid per month, one new pack every week (A9)
}

public enum FileVariant
{
    Source,   // the owner's own photo, only for the studio
    Preview,  // small, with watermark
    Final     // clean, only after payment (A6)
}
