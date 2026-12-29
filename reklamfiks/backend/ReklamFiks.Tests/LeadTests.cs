using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ReklamFiks.Tests;

/// <summary>The form on the landing page.</summary>
public class LeadTests : ApiTest
{
    private static object Lead(string name = "Kafe Rrapi", string whatsApp = "38344000123", string website = "") => new
    {
        name, city = "Prizren", category = "cafe", whatsApp, instagram = "", currency = "EUR", website,
        brief = new { name, language = "sq" },
    };

    [Fact]
    public async Task Request_from_the_landing_page_lands_in_the_todo_list_once()
    {
        var (seller, visitor) = (await App.Seller(), App.Visitor());
        Assert.Equal(202, await visitor.Status(HttpMethod.Post, "/api/public/leads", Lead()));
        Assert.Equal("makeSample", await TodoOf(seller));
        // Same shop again, other spelling: nothing new, and the answer doesn't say so.
        Assert.Equal(202, await visitor.Status(HttpMethod.Post, "/api/public/leads", Lead("KAFE RRAPI", "38349999999")));
        Assert.Equal(202, await visitor.Status(HttpMethod.Post, "/api/public/leads", Lead("Another name")));
        Assert.Equal(1, (await seller.Json("/api/studio/clients")).GetArrayLength());
    }

    [Fact]
    public async Task Bots_that_fill_every_field_are_ignored()
    {
        Assert.Equal(202, await App.Visitor().Status(HttpMethod.Post, "/api/public/leads", Lead(website: "http://spam.example")));
        Assert.Equal(0, (await (await App.Seller()).Json("/api/studio/clients")).GetArrayLength());
    }

    [Fact]
    public async Task A_request_needs_a_name_and_a_way_to_answer()
    {
        var visitor = App.Visitor();
        Assert.Equal(400, await visitor.Status(HttpMethod.Post, "/api/public/leads", Lead(name: "")));
        Assert.Equal(400, await visitor.Status(HttpMethod.Post, "/api/public/leads", Lead(whatsApp: "")));
        Assert.Equal(400, await visitor.Status(HttpMethod.Post, "/api/public/leads", Lead(whatsApp: "call me")));
    }

    [Fact]
    public async Task Too_many_requests_from_one_address_are_stopped()
    {
        var visitor = App.Visitor();
        var codes = new List<int>();
        for (var i = 0; i < 12; i++) codes.Add(await visitor.Status(HttpMethod.Post, "/api/public/leads", Lead($"Shop {i}", $"3834400{i:0000}")));
        Assert.Contains(429, codes);
    }

    [Fact]
    public async Task Currencies_keep_their_capital_letters()
    {
        var seller = await App.Seller();
        var id = await NewShop(seller);

        Assert.Equal("CHF", (await seller.Json($"/api/studio/clients/{id}")).GetProperty("currency").GetString());
        Assert.Equal("CHF", (await seller.Json("/api/studio/settings")).GetProperty("currency").GetString());
        Assert.Equal("CHF", (await seller.Json("/api/studio/dashboard")).GetProperty("goalCurrency").GetString());
    }

    [Fact]
    public async Task Times_are_sent_as_utc()
    {
        var seller = await App.Seller();
        var client = await seller.Json($"/api/studio/clients/{await NewShop(seller)}");
        Assert.Equal("2027-03-10T12:00:00Z", client.GetProperty("createdAt").GetString());
    }
}
