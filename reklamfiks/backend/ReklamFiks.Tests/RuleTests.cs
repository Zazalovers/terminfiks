using ReklamFiks.Api.Models;
using ReklamFiks.Api.Rules;

namespace ReklamFiks.Tests;

public class RuleTests
{
    private static readonly DateTime Now = new(2027, 3, 10, 12, 0, 0, DateTimeKind.Utc);

    private static DateTime DaysAgo(double days) => Now.AddDays(-days);

    private static Client Shop(params Pack[] packs) => new() { Name = "Berber Shala", CreatedAt = DaysAgo(60), Packs = [.. packs] };

    private static Pack Sent(double daysAgo, int followUps = 0, double lastFollowUp = 0) => new()
    {
        Token = "t", Status = PackStatus.Sent, CreatedAt = DaysAgo(daysAgo), SentAt = DaysAgo(daysAgo),
        FollowUps = followUps, LastFollowUpAt = followUps > 0 ? DaysAgo(lastFollowUp) : null,
    };

    private static Pack Paid(double daysAgo) => new()
    {
        Token = "t", Status = PackStatus.Paid, CreatedAt = DaysAgo(daysAgo), SentAt = DaysAgo(daysAgo), PaidAt = DaysAgo(daysAgo),
    };

    private static Pack Draft(double daysAgo = 0) => new() { Token = "t", Status = PackStatus.Draft, CreatedAt = DaysAgo(daysAgo) };

    private static TodoKind? Todo(Client client) => TodoRules.For(client, Now)?.Kind;

    // ---------- to-do list ----------

    [Fact]
    public void Interested_owner_comes_first()
    {
        var pack = Sent(5);
        pack.Status = PackStatus.Interested;
        pack.AnsweredAt = DaysAgo(1);
        var client = Shop(pack, Draft());
        client.MonthlyPaidUntil = DaysAgo(1);
        Assert.Equal(TodoKind.CollectPayment, Todo(client));
        Assert.Equal(DaysAgo(1), TodoRules.For(client, Now)!.Since);
    }

    [Fact]
    public void Request_from_the_landing_page_needs_a_sample_until_one_is_sent()
    {
        var client = Shop();
        client.Source = ClientSource.Landing;
        Assert.Equal(TodoKind.MakeSample, Todo(client));
        client.Packs.Add(Draft());
        Assert.Equal(TodoKind.MakeSample, Todo(client));
        client.Packs[0] = Sent(0);
        Assert.Null(Todo(client));
    }

    [Fact]
    public void Shop_added_by_hand_without_a_pack_has_no_todo() => Assert.Null(Todo(Shop()));

    [Theory]
    [InlineData(1.9, 0, 0, null)]
    [InlineData(2.0, 0, 0, TodoKind.FollowUp)]
    [InlineData(6.0, 1, 4.9, null)]
    [InlineData(7.0, 1, 5.0, TodoKind.LastFollowUp)]
    [InlineData(13.0, 2, 6.9, null)]
    [InlineData(14.0, 2, 7.0, TodoKind.Close)]
    [InlineData(31.0, 0, 0, TodoKind.Close)] // link is dead (A7), a follow-up would be embarrassing
    public void Two_follow_ups_then_it_is_closed(double sentDaysAgo, int followUps, double lastFollowUp, TodoKind? expected) =>
        Assert.Equal(expected, Todo(Shop(Sent(sentDaysAgo, followUps, lastFollowUp))));

    [Fact]
    public void A_paid_pack_that_was_never_sent_is_not_forgotten()
    {
        var pack = Paid(20);
        pack.SentAt = null;
        Assert.Equal(TodoKind.FinishPack, Todo(Shop(pack)));
    }

    [Fact]
    public void Not_interested_stops_everything()
    {
        var pack = Sent(20);
        pack.Status = PackStatus.Lost;
        Assert.Null(Todo(Shop(pack)));
    }

    [Fact]
    public void Monthly_shop_gets_a_new_pack_every_seven_days()
    {
        var client = Shop(Paid(7));
        client.MonthlyPaidUntil = Now.AddDays(20);
        Assert.Equal(TodoKind.NewWeeklyPack, Todo(client));
        client.Packs.Add(Draft());
        Assert.Equal(TodoKind.FinishPack, Todo(client));
        client.Packs[1] = Paid(1);
        Assert.Null(Todo(client));
    }

    [Theory]
    [InlineData(3.1, null)]
    [InlineData(3.0, TodoKind.CollectMonth)]
    [InlineData(-2.0, TodoKind.CollectMonth)]
    public void Monthly_payment_is_due_three_days_before_the_end(double daysLeft, TodoKind? expected)
    {
        var client = Shop(Paid(1));
        client.MonthlyPaidUntil = Now.AddDays(daysLeft);
        Assert.Equal(expected, Todo(client));
    }

    [Fact]
    public void Asks_once_how_it_went_two_weeks_after_a_single_payment()
    {
        var pack = Paid(13.9);
        Assert.Null(Todo(Shop(pack)));
        pack.PaidAt = DaysAgo(14);
        Assert.Equal(TodoKind.AskResult, Todo(Shop(pack)));
        pack.ResultAsked = true;
        Assert.Null(Todo(Shop(pack)));
    }

    [Fact]
    public void Somebody_who_ended_the_subscription_is_not_offered_one()
    {
        var pack = Paid(20);
        pack.ChosenPlan = Plan.Weekly;
        Assert.Null(Todo(Shop(pack)));
    }

    // ---------- packs ----------

    [Fact]
    public void Unpaid_link_ends_after_30_days_and_a_paid_one_never()
    {
        Assert.False(PackRules.IsExpired(Sent(29.9), Now));
        Assert.True(PackRules.IsExpired(Sent(30), Now));
        Assert.False(PackRules.IsExpired(Paid(300), Now));
        Assert.False(PackRules.IsExpired(Draft(300), Now));
    }

    [Fact]
    public void Paying_early_or_late_never_costs_the_shop_days()
    {
        // Early: the new month starts when the old one ends.
        Assert.Equal(new DateTime(2027, 4, 12, 0, 0, 0), PackRules.ExtendMonth(new DateTime(2027, 3, 12), Now));
        // Late or first time: it starts now.
        Assert.Equal(Now.AddMonths(1), PackRules.ExtendMonth(DaysAgo(5), Now));
        Assert.Equal(Now.AddMonths(1), PackRules.ExtendMonth(null, Now));
    }

    [Fact]
    public void One_free_sample_per_shop()
    {
        var second = Draft();
        Assert.False(PackRules.SampleUsed(Shop(second), second));
        Assert.True(PackRules.SampleUsed(Shop(Sent(10), second), second));
        var closed = Sent(40);
        closed.Status = PackStatus.Lost;
        Assert.True(PackRules.SampleUsed(Shop(closed, second), second));
        // Whoever has paid before may get a new offer.
        Assert.False(PackRules.SampleUsed(Shop(Paid(40), Sent(10), second), second));
        // Sending the same pack again is not a second sample.
        var same = Sent(3);
        Assert.False(PackRules.SampleUsed(Shop(same), same));
    }
}
