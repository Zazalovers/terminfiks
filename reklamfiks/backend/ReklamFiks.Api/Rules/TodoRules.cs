using ReklamFiks.Api.Models;

namespace ReklamFiks.Api.Rules;

public enum TodoKind
{
    CollectPayment,
    MakeSample,
    CollectMonth,
    NewWeeklyPack,
    FollowUp,
    LastFollowUp,
    Close,
    AskResult,
    FinishPack
}

/// <param name="Since">When this became due. The oldest comes first in the list.</param>
public record Todo(TodoKind Kind, Pack? Pack, DateTime Since);

/// <summary>"What the to-do list says" in docs/rules.md. Top to bottom, the first match wins.</summary>
public static class TodoRules
{
    public static Todo? For(Client client, DateTime now)
    {
        var packs = client.Packs.OrderByDescending(p => p.CreatedAt).ToList();
        bool Passed(DateTime? start, int days) => start?.AddDays(days) <= now;

        if (packs.Find(p => p.Status == PackStatus.Interested) is { } wanted)
            return new Todo(TodoKind.CollectPayment, wanted, wanted.AnsweredAt ?? wanted.CreatedAt);

        if (client.Source == ClientSource.Landing && packs.TrueForAll(p => p.SentAt is null))
            return new Todo(TodoKind.MakeSample, packs.FirstOrDefault(), client.CreatedAt);

        if (client.MonthlyPaidUntil is { } paidUntil)
        {
            if (paidUntil <= now.AddDays(3))
                return new Todo(TodoKind.CollectMonth, null, paidUntil.AddDays(-3));

            var newest = packs.FirstOrDefault();
            if (newest is null)
                return new Todo(TodoKind.NewWeeklyPack, null, now);
            if (Passed(newest.SentAt, 7))
                return new Todo(TodoKind.NewWeeklyPack, null, newest.SentAt!.Value.AddDays(7));
        }

        if (packs.Find(p => p.Status == PackStatus.Sent) is { } sent)
        {
            if (PackRules.IsExpired(sent, now))
                return new Todo(TodoKind.Close, sent, sent.SentAt!.Value.AddDays(30));
            if (sent.FollowUps == 0 && Passed(sent.SentAt, 2))
                return new Todo(TodoKind.FollowUp, sent, sent.SentAt!.Value.AddDays(2));
            if (sent.FollowUps == 1 && Passed(sent.LastFollowUpAt, 5))
                return new Todo(TodoKind.LastFollowUp, sent, sent.LastFollowUpAt!.Value.AddDays(5));
            if (sent.FollowUps >= PackRules.MaxFollowUps && Passed(sent.LastFollowUpAt, 7))
                return new Todo(TodoKind.Close, sent, sent.LastFollowUpAt!.Value.AddDays(7));
        }

        if (client.MonthlyPaidUntil is null && packs.Find(p => p is { Status: PackStatus.Paid, SentAt: not null }) is { ResultAsked: false, ChosenPlan: not Plan.Weekly } paid && Passed(paid.PaidAt, 14))
            return new Todo(TodoKind.AskResult, paid, paid.PaidAt!.Value.AddDays(14));

        if (packs.Find(p => p.SentAt is null) is { } draft)
            return new Todo(TodoKind.FinishPack, draft, draft.CreatedAt);

        return null;
    }
}
