using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ReklamFiks.Tests;

/// <summary>From the sample to the money (A6, A8, A9).</summary>
public class PaymentTests : ApiTest
{
    [Fact]
    public async Task Clean_files_only_after_payment()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var client = await NewShop(seller);
        var (pack, token) = await NewPack(seller, client);
        var page = $"/api/public/packs/{token}";

        // Not sent yet: nobody can see anything.
        Assert.Equal(404, await owner.Status(page));
        Assert.Equal(404, await owner.Status($"{page}/files/preview/ad-1-feed.jpg"));

        await seller.Post($"/api/studio/packs/{pack}/sent");
        var sample = await owner.Json(page);
        Assert.Equal("open", sample.GetProperty("status").GetString());
        Assert.Equal("Berber Shala", sample.GetProperty("shop").GetString());
        Assert.Equal(9900, sample.GetProperty("onceCents").GetInt32());
        Assert.Equal("small", await owner.GetStringAsync($"{page}/files/preview/ad-1-feed.jpg"));

        // The clean file stays locked and the page doesn't give away more than it should.
        Assert.Equal(403, await owner.Status($"{page}/files/final/ad-1-feed.jpg"));
        Assert.Equal(404, await owner.Status($"{page}/files/source/photo.jpg"));
        Assert.DoesNotContain("only for the studio", sample.GetRawText());
        Assert.Equal(["preview"], sample.GetProperty("files").EnumerateArray().Select(f => f.GetProperty("variant").GetString()).Distinct());

        await owner.Post($"{page}/answer", new { answer = "once" });
        Assert.Equal("collectPayment", await TodoOf(seller));
        Assert.Equal(403, await owner.Status($"{page}/files/final/ad-1-feed.jpg"));

        await seller.Post($"/api/studio/clients/{client}/payments", new { plan = "once", packId = pack, amountCents = 9900 });
        Assert.Equal("unlocked", (await owner.Json(page)).GetProperty("status").GetString());
        Assert.Equal("clean", await owner.GetStringAsync($"{page}/files/final/ad-1-feed.jpg"));
        Assert.Equal(404, await owner.Status($"{page}/files/source/photo.jpg"));

        var money = (await seller.Json("/api/studio/dashboard")).GetProperty("money")[0];
        Assert.Equal(9900, money.GetProperty("monthCents").GetInt32());
        Assert.Equal(0, money.GetProperty("openCents").GetInt32());
    }

    /// <summary>The form says "Your price depends on it", so correcting the country must correct the offer too.</summary>
    [Fact]
    public async Task A_shop_that_moves_to_another_currency_gets_the_price_in_that_currency()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var client = await NewShop(seller);
        var (paid, _) = await NewPack(seller, client);
        await seller.Post($"/api/studio/clients/{client}/payments", new { plan = "once", packId = paid, amountCents = 9900 });
        var (open, token) = await NewPack(seller, client);
        await seller.Put($"/api/studio/packs/{open}", new { design = Design, onceCents = 5000 });
        await seller.Post($"/api/studio/packs/{open}/sent");

        // Any other change leaves the special price alone.
        await seller.Put($"/api/studio/clients/{client}", Shop(name: "Barber Shala"));
        Assert.Equal(("CHF", 5000, 19900), Offer(await seller.Json($"/api/studio/packs/{open}")));

        await seller.Put($"/api/studio/clients/{client}", Shop(currency: "EUR"));
        Assert.Equal(("EUR", 3900, 7900), Offer(await seller.Json($"/api/studio/packs/{open}")));
        Assert.Equal(("EUR", 3900, 7900), Offer(await owner.Json($"/api/public/packs/{token}")));
        // What is paid stays the way it was paid.
        Assert.Equal(("CHF", 9900, 19900), Offer(await seller.Json($"/api/studio/packs/{paid}")));

        static (string?, int, int) Offer(JsonElement pack) =>
            (pack.GetProperty("currency").GetString(), pack.GetProperty("onceCents").GetInt32(), pack.GetProperty("weeklyCents").GetInt32());
    }

    [Fact]
    public async Task The_monthly_price_moves_to_the_other_currency_too()
    {
        var seller = await App.Seller();
        var client = await NewShop(seller);
        await seller.Post($"/api/studio/clients/{client}/payments", new { plan = "weekly", amountCents = 19900 });

        await seller.Put($"/api/studio/clients/{client}", Shop(currency: "EUR"));

        var shop = await seller.Json($"/api/studio/clients/{client}");
        Assert.Equal(7900, shop.GetProperty("monthlyPriceCents").GetInt32());
        var payment = shop.GetProperty("payments")[0];
        Assert.Equal(("CHF", 19900), (payment.GetProperty("currency").GetString(), payment.GetProperty("amountCents").GetInt32()));
    }

    [Fact]
    public async Task Payment_details_are_shown_only_after_the_owner_said_yes()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var settings = await seller.Json("/api/studio/settings");
        var changed = JsonSerializer.Deserialize<Dictionary<string, object>>(settings.GetRawText())!;
        changed["paymentInfo"] = "TWINT 079 000 00 00";
        await seller.Put("/api/studio/settings", changed);
        var (pack, token) = await NewPack(seller, await NewShop(seller));
        await seller.Post($"/api/studio/packs/{pack}/sent");
        Assert.DoesNotContain("TWINT", (await owner.Json($"/api/public/packs/{token}")).GetRawText());
        await owner.Post($"/api/public/packs/{token}/answer", new { answer = "weekly" });
        Assert.Contains("TWINT", (await owner.Json($"/api/public/packs/{token}")).GetRawText());
    }

    [Fact]
    public async Task Wrong_payment_can_be_taken_back_and_locks_the_files_again()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var client = await NewShop(seller);
        var (pack, token) = await NewPack(seller, client);
        await seller.Post($"/api/studio/packs/{pack}/sent");
        var payment = await seller.Post($"/api/studio/clients/{client}/payments", new { plan = "weekly", packId = pack, amountCents = 19900 });
        Assert.Equal(200, await owner.Status($"/api/public/packs/{token}/files/final/ad-1-feed.jpg"));

        await seller.Send(HttpMethod.Delete, $"/api/studio/payments/{payment.GetProperty("id").GetInt32()}");
        Assert.Equal(403, await owner.Status($"/api/public/packs/{token}/files/final/ad-1-feed.jpg"));
        Assert.Equal(JsonValueKind.Null, (await seller.Json($"/api/studio/clients/{client}")).GetProperty("monthlyPaidUntil").ValueKind);
    }

    [Fact]
    public async Task A_pack_that_is_paid_before_it_is_sent_goes_out_unlocked()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var client = await NewShop(seller);
        var (sample, _) = await NewPack(seller, client);
        await seller.Post($"/api/studio/packs/{sample}/sent");

        // The owner says on the phone: "Make me another one, I'll pay now."
        var (pack, token) = await NewPack(seller, client);
        var pay = new { plan = "once", packId = pack, amountCents = 9900 };
        var payment = await seller.Post($"/api/studio/clients/{client}/payments", pay);
        await seller.Send(HttpMethod.Delete, $"/api/studio/payments/{payment.GetProperty("id").GetInt32()}");
        Assert.Equal("draft", (await seller.Json($"/api/studio/packs/{pack}")).GetProperty("status").GetString());

        await seller.Post($"/api/studio/clients/{client}/payments", pay);
        Assert.Equal(404, await owner.Status($"/api/public/packs/{token}")); // not sent yet
        await seller.Post($"/api/studio/packs/{pack}/sent");
        Assert.Equal("clean", await owner.GetStringAsync($"/api/public/packs/{token}/files/final/ad-1-feed.jpg"));
    }

    [Fact]
    public async Task A_new_pack_knows_what_the_shop_already_had()
    {
        var seller = await App.Seller();
        var client = await NewShop(seller);
        async Task<int> PackWith(params string[] headlines)
        {
            App.Clock.Advance(TimeSpan.FromMinutes(1));
            var id = (await seller.Post($"/api/studio/clients/{client}/packs")).GetProperty("id").GetInt32();
            await seller.Put($"/api/studio/packs/{id}", new { design = new { ads = headlines.Select(headline => new { design = "neon", headline }) } });
            return id;
        }
        var first = await PackWith("Offen", "Der Stuhl wartet auf dich.");
        await PackWith("Zum Mitnehmen.");
        var empty = await seller.Post($"/api/studio/clients/{client}/packs");

        var earlier = empty.GetProperty("earlier").EnumerateArray().Select(pack => string.Join("|", pack.EnumerateArray().Select(ad => ad.GetProperty("headline").GetString())));
        Assert.Equal(["Zum Mitnehmen.", "Offen|Der Stuhl wartet auf dich."], earlier); // the latest one first
        Assert.Equal("neon", empty.GetProperty("earlier")[0][0].GetProperty("design").GetString());
        Assert.Equal(0, (await seller.Json($"/api/studio/packs/{first}")).GetProperty("earlier").GetArrayLength());
    }

    [Fact]
    public async Task Monthly_shop_gets_new_packs_unlocked_straight_away()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var client = await NewShop(seller);
        var (first, _) = await NewPack(seller, client);
        await seller.Post($"/api/studio/packs/{first}/sent");
        await seller.Post($"/api/studio/clients/{client}/payments", new { plan = "weekly", packId = first, amountCents = 19900 });

        App.Clock.Advance(TimeSpan.FromDays(7));
        Assert.Equal("newWeeklyPack", await TodoOf(seller));
        var (second, token) = await NewPack(seller, client);
        await seller.Post($"/api/studio/packs/{second}/sent");
        Assert.Equal("clean", await owner.GetStringAsync($"/api/public/packs/{token}/files/final/ad-1-feed.jpg"));

        // The month ends: old packs stay open, a new one is a normal offer again.
        App.Clock.Advance(TimeSpan.FromDays(30));
        seller = await App.Seller(); // the login ends after 30 days
        Assert.Equal("collectMonth", await TodoOf(seller));
        var (third, late) = await NewPack(seller, client);
        await seller.Post($"/api/studio/packs/{third}/sent");
        Assert.Equal(403, await owner.Status($"/api/public/packs/{late}/files/final/ad-1-feed.jpg"));
        Assert.Equal(200, await owner.Status($"/api/public/packs/{token}/files/final/ad-1-feed.jpg"));
    }
}

/// <summary>What may happen to an offer that is not paid (A3, A4, A7).</summary>
public class OfferTests : ApiTest
{
    [Fact]
    public async Task Unpaid_link_stops_working_after_30_days()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var (pack, token) = await NewPack(seller, await NewShop(seller));
        await seller.Post($"/api/studio/packs/{pack}/sent");
        App.Clock.Advance(TimeSpan.FromDays(30));
        var page = $"/api/public/packs/{token}";
        Assert.Equal("expired", (await owner.Json(page)).GetProperty("status").GetString());
        Assert.Equal(410, await owner.Status($"{page}/files/preview/ad-1-feed.jpg"));
        Assert.Equal(410, await owner.Status(HttpMethod.Post, $"{page}/answer", new { answer = "once" }));
    }

    [Fact]
    public async Task Not_interested_ends_it_but_the_owner_may_change_their_mind()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var (pack, token) = await NewPack(seller, await NewShop(seller));
        await seller.Post($"/api/studio/packs/{pack}/sent");
        await owner.Post($"/api/public/packs/{token}/answer", new { answer = "no" });
        App.Clock.Advance(TimeSpan.FromDays(5));
        Assert.Null(await TodoOf(seller));
        Assert.Equal(409, await seller.Status(HttpMethod.Post, $"/api/studio/packs/{pack}/follow-up"));
        await owner.Post($"/api/public/packs/{token}/answer", new { answer = "once" });
        Assert.Equal("collectPayment", await TodoOf(seller));
    }

    [Fact]
    public async Task No_third_follow_up()
    {
        var seller = await App.Seller();
        var (pack, _) = await NewPack(seller, await NewShop(seller));
        await seller.Post($"/api/studio/packs/{pack}/sent");
        await seller.Post($"/api/studio/packs/{pack}/follow-up");
        await seller.Post($"/api/studio/packs/{pack}/follow-up");
        Assert.Equal(409, await seller.Status(HttpMethod.Post, $"/api/studio/packs/{pack}/follow-up"));
    }

    [Fact]
    public async Task One_free_sample_per_shop()
    {
        var seller = await App.Seller();
        var client = await NewShop(seller);
        var (first, _) = await NewPack(seller, client);
        var (second, _) = await NewPack(seller, client);
        async Task<bool> NeedsPayment(int pack) => (await seller.Json($"/api/studio/packs/{pack}")).GetProperty("needsPayment").GetBoolean();
        Assert.False(await NeedsPayment(second));

        await seller.Post($"/api/studio/packs/{first}/sent");
        Assert.Equal(409, await seller.Status(HttpMethod.Post, $"/api/studio/packs/{second}/sent"));
        Assert.True(await NeedsPayment(second));
        Assert.True((await seller.Post($"/api/studio/clients/{client}/packs")).GetProperty("needsPayment").GetBoolean());
        Assert.False(await NeedsPayment(first));
    }

    [Fact]
    public async Task New_prices_do_not_change_an_offer_that_is_already_made()
    {
        var seller = await App.Seller();
        var client = await NewShop(seller);
        var (pack, _) = await NewPack(seller, client);
        var settings = JsonSerializer.Deserialize<Dictionary<string, object>>((await seller.Json("/api/studio/settings")).GetRawText())!;
        settings["onceChfCents"] = 14900;
        await seller.Put("/api/studio/settings", settings);
        Assert.Equal(9900, (await seller.Json($"/api/studio/packs/{pack}")).GetProperty("onceCents").GetInt32());
        var next = await seller.Post($"/api/studio/clients/{client}/packs");
        Assert.Equal(14900, next.GetProperty("onceCents").GetInt32());
    }

    [Fact]
    public async Task A_pack_without_a_sample_cannot_be_sent()
    {
        var seller = await App.Seller();
        var pack = await seller.Post($"/api/studio/clients/{await NewShop(seller)}/packs");
        Assert.Equal(409, await seller.Status(HttpMethod.Post, $"/api/studio/packs/{pack.GetProperty("id").GetInt32()}/sent"));
    }

    [Fact]
    public async Task Counts_visits_by_the_owner_but_not_every_page_load_and_not_the_seller()
    {
        var (seller, owner) = (await App.Seller(), App.Visitor());
        var client = await NewShop(seller);
        var (pack, token) = await NewPack(seller, client);
        await seller.Post($"/api/studio/packs/{pack}/sent");
        async Task<int> Opened() => (await seller.Json($"/api/studio/clients/{client}")).GetProperty("packs")[0].GetProperty("openCount").GetInt32();

        await owner.Json($"/api/public/packs/{token}");
        App.Clock.Advance(TimeSpan.FromMinutes(20));
        await owner.Json($"/api/public/packs/{token}"); // back from another app
        App.Clock.Advance(TimeSpan.FromMinutes(20));
        await owner.Json($"/api/public/packs/{token}");
        Assert.Equal(1, await Opened());

        App.Clock.Advance(TimeSpan.FromHours(5)); // in the evening, at home
        await owner.Json($"/api/public/packs/{token}");
        Assert.Equal(2, await Opened());

        // The seller looking at it doesn't count.
        App.Clock.Advance(TimeSpan.FromHours(5));
        await seller.Json($"/api/public/packs/{token}");
        Assert.Equal(2, await Opened());
    }


}
