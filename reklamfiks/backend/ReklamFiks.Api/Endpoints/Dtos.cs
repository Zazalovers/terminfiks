using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using ReklamFiks.Api.Models;
using ReklamFiks.Api.Rules;

namespace ReklamFiks.Api.Endpoints;

// ---------- in ----------

public record LoginInput([MaxLength(200)] string? Password);

public record ClientInput(
    [Required, StringLength(80, MinimumLength = 1)] string Name,
    [Required(AllowEmptyStrings = true), MaxLength(60)] string City,
    [Required, MaxLength(20)] string Category,
    [Required(AllowEmptyStrings = true), RegularExpression(@"\d{8,15}")] string WhatsApp,
    [Required(AllowEmptyStrings = true), RegularExpression(@"[A-Za-z0-9._]{1,30}")] string Instagram,
    Currency Currency,
    [MaxLength(1000)] string? Note,
    JsonElement Brief);

/// <param name="Website">Hidden field on the form. People leave it empty, bots don't.</param>
public record LeadInput(
    [Required, StringLength(80, MinimumLength = 1)] string Name,
    [Required(AllowEmptyStrings = true), MaxLength(60)] string City,
    [Required, MaxLength(20)] string Category,
    [Required(AllowEmptyStrings = true), RegularExpression(@"\d{8,15}")] string WhatsApp,
    [Required(AllowEmptyStrings = true), RegularExpression(@"[A-Za-z0-9._]{1,30}")] string Instagram,
    Currency Currency,
    JsonElement Brief,
    string? Website);

public record PackInput(JsonElement Design, [Range(0, 100_000_00)] int? OnceCents = null, [Range(0, 100_000_00)] int? WeeklyCents = null);

public record PaymentInput(Plan Plan, int? PackId, [Range(1, 100_000_00)] int AmountCents);

public enum Answer
{
    Once,
    Weekly,
    No
}

public record AnswerInput(Answer Answer);

public record SettingsDto(
    [Required(AllowEmptyStrings = true), MaxLength(80)] string SellerName,
    [Required(AllowEmptyStrings = true), RegularExpression(@"\d{8,15}")] string WhatsApp,
    [Required(AllowEmptyStrings = true), MaxLength(500)] string PaymentInfo,
    [Required(AllowEmptyStrings = true), MaxLength(300), RegularExpression(@"https://\S+")] string PaymentLink,
    [Required(AllowEmptyStrings = true), MaxLength(500)] string Imprint,
    [Range(1, 100_000_00)] int OnceChfCents, [Range(1, 100_000_00)] int WeeklyChfCents,
    [Range(1, 100_000_00)] int OnceEurCents, [Range(1, 100_000_00)] int WeeklyEurCents,
    Currency Currency,
    [Range(0, 100_000_000)] int MonthlyGoalCents);

// ---------- out ----------

public record TodoDto(TodoKind Kind, int ClientId, string ClientName, string WhatsApp, string Instagram, int? PackId, string? Token, DateTime Since);

public record MoneyDto(Currency Currency, int MonthCents, int RecurringCents, int OpenCents);

public record DashboardDto(
    IEnumerable<TodoDto> Todos, IEnumerable<MoneyDto> Money, Currency GoalCurrency, int GoalCents, FunnelDto Last30Days, int Clients);

public record FunnelDto(int Sent, int Opened, int Interested, int Paid);

public record ClientRow(
    int Id, string Name, string City, string Category, ClientSource Source, bool Monthly, PackStatus? PackStatus, DateTime? LastSentAt, TodoKind? Todo);

public record PackRow(
    int Id, PackStatus Status, string Token, Currency Currency, int OnceCents, int WeeklyCents, Plan? ChosenPlan,
    DateTime CreatedAt, DateTime? SentAt, DateTime? FirstOpenedAt, int OpenCount, DateTime? AnsweredAt, DateTime? PaidAt, int FollowUps, bool Expired);

public record PaymentRow(int Id, Plan Plan, int? PackId, int AmountCents, Currency Currency, DateTime PaidAt);

public record ClientDto(
    int Id, string Name, string City, string Category, string WhatsApp, string Instagram, Currency Currency, string Note, ClientSource Source,
    DateTime CreatedAt, int? MonthlyPriceCents, DateTime? MonthlyPaidUntil, JsonElement Brief,
    IEnumerable<PackRow> Packs, IEnumerable<PaymentRow> Payments, TodoDto? Todo);

public record FileRow(FileVariant Variant, string Name, long Size, DateTime SavedAt);

public record EarlierAd(string Design, string Headline);

/// <param name="NeedsPayment">The free sample is used (A3), so this one only goes out once it is paid.</param>
/// <param name="Earlier">The ads of the packs before this one, latest pack first. A weekly shop must not get the same again.</param>
public record PackDto(
    int Id, int ClientId, string ClientName, string WhatsApp, string Instagram, PackStatus Status, string Token, Currency Currency,
    int OnceCents, int WeeklyCents, Plan? ChosenPlan, DateTime CreatedAt, DateTime? SentAt, DateTime? FirstOpenedAt, int OpenCount,
    DateTime? PaidAt, int FollowUps, bool Expired, bool Monthly, bool NeedsPayment, JsonElement Design, JsonElement Brief, IEnumerable<FileRow> Files,
    IEnumerable<IEnumerable<EarlierAd>> Earlier);
