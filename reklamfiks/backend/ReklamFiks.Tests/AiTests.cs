using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;

namespace ReklamFiks.Tests;

/// <summary>An app that talks to a fake Claude.</summary>
public abstract class AiTest : ApiTest, IAsyncLifetime
{
    protected FakeClaude Claude { get; } = new();

    protected static readonly object Brief = new { name = "Kafe Rrapi", city = "Prizren", language = "sq", price = "€1.50", services = Array.Empty<object>() };

    protected static readonly object Text = new { headline = "Së pari kafja.", sub = "Pastaj të tjerat.", cta = "Eja te ne", caption = "Ulu pak.", hashtags = new[] { "#prizren" } };

    protected static readonly object Pack = new
    {
        ad1 = Text, ad2 = Text, ad3 = Text,
        chat = new[] { new { from = "customer", text = "A jeni hapur?" }, new { from = "shop", text = "Po, eja." } },
        tip = "Vendos vetëm vendin.",
    };

    public Task InitializeAsync() => Task.CompletedTask;
    async Task IAsyncLifetime.DisposeAsync() => await Claude.DisposeAsync();

    protected Task<HttpClient> SellerWithKey()
    {
        App.Config["ANTHROPIC_API_KEY"] = "test-key";
        App.Config["Ai:BaseUrl"] = Claude.Url;
        return App.Seller();
    }

    protected static async Task<(int Status, string Reason)> Try(HttpClient seller, string url, object body)
    {
        var response = await seller.PostAsJsonAsync(url, body);
        var text = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("secret detail", text);
        Assert.DoesNotContain("test-key", text);
        return ((int)response.StatusCode, JsonSerializer.Deserialize<JsonElement>(text).GetProperty("reason").GetString()!);
    }

    protected static readonly object PackInput = new { brief = Brief, designs = new[] { "poster", "receipt", "chat" } };
}

/// <summary>The AI writes texts and reads screenshots.</summary>
public class AiTests : AiTest
{
    [Fact]
    public async Task Writes_three_ads_for_the_chosen_designs()
    {
        Claude.Says(Pack);
        var seller = await SellerWithKey();
        Assert.True((await seller.Json("/api/session")).GetProperty("ai").GetBoolean());

        var answer = await seller.Post("/api/studio/ai/pack", PackInput);
        Assert.Equal(3, answer.GetProperty("ads").GetArrayLength());
        Assert.Equal("Së pari kafja.", answer.GetProperty("ads")[0].GetProperty("headline").GetString());
        Assert.Equal("shop", answer.GetProperty("chat")[1].GetProperty("from").GetString());
        Assert.Equal("Vendos vetëm vendin.", answer.GetProperty("tip").GetString());

        var sent = Assert.Single(Claude.Requests);
        Assert.Contains("server-side-fallback-2026-07-01", sent.Headers["anthropic-beta"]);
        Assert.Equal("claude-opus-5-6", sent.Body.GetProperty("model").GetString());
        Assert.Equal("default", sent.Body.GetProperty("fallbacks").GetString());
        var output = sent.Body.GetProperty("output_config");
        Assert.Equal("medium", output.GetProperty("effort").GetString());
        Assert.Equal("json_schema", output.GetProperty("format").GetProperty("type").GetString());
        Assert.False(output.GetProperty("format").GetProperty("schema").GetProperty("additionalProperties").GetBoolean());
        Assert.False(sent.Body.TryGetProperty("temperature", out _));

        var question = sent.Body.GetProperty("messages")[0].ToString();
        Assert.Contains("Kafe Rrapi", question);
        Assert.Contains("receipt", question);
        Assert.Contains("Albanian", sent.Body.GetProperty("system").ToString() + question);
        Assert.DoesNotContain("already had", question);
    }

    [Fact]
    public async Task Is_told_which_headlines_the_shop_already_had()
    {
        Claude.Says(Pack);
        await (await SellerWithKey()).Post("/api/studio/ai/pack", new { brief = Brief, designs = new[] { "neon", "receipt", "chat" }, used = new[] { "Kafja e parë, pastaj bota.", "Hapur" } });
        var question = Claude.Requests.Single().Body.GetProperty("messages")[0].ToString();
        Assert.Contains("already had", question);
        Assert.Contains("pastaj bota", question);
    }

    [Fact]
    public async Task Other_model_can_be_set()
    {
        Claude.Says(Pack);
        App.Config["Ai:Model"] = "claude-sonnet-5-6";
        await (await SellerWithKey()).Post("/api/studio/ai/pack", PackInput);
        Assert.Equal("claude-sonnet-5-6", Claude.Requests.Single().Body.GetProperty("model").GetString());
    }

    [Fact]
    public async Task Rewrites_one_ad_the_way_the_seller_asks()
    {
        Claude.Says(new { headline = "Kafe. Tani.", sub = "", cta = "Eja", caption = "Shkurt.", hashtags = Array.Empty<string>(), chat = Array.Empty<object>() });
        var seller = await SellerWithKey();
        var ad = await seller.Post("/api/studio/ai/rewrite", new { brief = Brief, ad = Text, design = "poster", wish = "kürzer und frecher" });
        Assert.Equal("Kafe. Tani.", ad.GetProperty("headline").GetString());
        Assert.Contains("frecher", Claude.Requests.Single().Body.GetProperty("messages")[0].ToString());
    }

    [Fact]
    public async Task Reads_the_details_from_a_screenshot()
    {
        Claude.Says(new { name = "Berber Shala", category = "barber", city = "Winterthur", address = "", phone = "+41 79 000 12 34", instagram = "berber.shala", hours = "", services = new[] { new { label = "Schnitt", price = "CHF 30" } }, details = "", accent = "#112233" });
        var seller = await SellerWithKey();

        var image = new ByteArrayContent(Encoding.ASCII.GetBytes("not really a picture"));
        image.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        var response = await seller.PostAsync("/api/studio/ai/read-image", image);
        response.EnsureSuccessStatusCode();
        var shop = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("CHF 30", shop.GetProperty("services")[0].GetProperty("price").GetString());

        var picture = Claude.Requests.Single().Body.GetProperty("messages")[0].GetProperty("content")[0].GetProperty("source");
        Assert.Equal("image/png", picture.GetProperty("media_type").GetString());
        Assert.Equal("not really a picture", Encoding.ASCII.GetString(picture.GetProperty("data").GetBytesFromBase64()));
    }

    [Fact]
    public async Task Only_pictures_can_be_read()
    {
        var seller = await SellerWithKey();
        Assert.Equal(415, (int)(await seller.PostAsync("/api/studio/ai/read-image", new StringContent("hello"))).StatusCode);
        Assert.Empty(Claude.Requests);
    }
}

/// <summary>If the AI can't help, the seller gets a clear reason and can go on without it.</summary>
public class AiProblemTests : AiTest
{
    [Fact]
    public async Task Without_a_key_it_says_so()
    {
        var seller = await App.Seller();
        Assert.False((await seller.Json("/api/session")).GetProperty("ai").GetBoolean());
        Assert.Equal((503, "ai_not_configured"), await Try(seller, "/api/studio/ai/pack", PackInput));
    }

    [Fact]
    public async Task Tries_once_more_when_the_answer_has_the_wrong_form()
    {
        Claude.Writes("", "schema_enforcement_failed").Says(Pack);
        var answer = await (await SellerWithKey()).Post("/api/studio/ai/pack", PackInput);
        Assert.Equal(3, answer.GetProperty("ads").GetArrayLength());
        Assert.Equal(2, Claude.Requests.Count);
    }

    [Theory]
    [InlineData("refusal", 422, "ai_refused")]
    [InlineData("max_tokens", 502, "ai_failed")]
    [InlineData("schema_enforcement_failed", 502, "ai_failed")]
    public async Task Never_uses_half_an_answer(string stop, int status, string reason)
    {
        Claude.Says(Pack, stop);
        Assert.Equal((status, reason), await Try(await SellerWithKey(), "/api/studio/ai/pack", PackInput));
    }

    [Theory]
    [InlineData(401, "authentication_error", 502, "ai_key_invalid")]
    [InlineData(402, "billing_error", 502, "ai_no_credit")]
    [InlineData(404, "not_found_error", 502, "ai_failed")]
    [InlineData(529, "overloaded_error", 503, "ai_busy")]
    [InlineData(429, "rate_limit_error", 503, "ai_busy")]
    public async Task Says_what_is_wrong_without_details_from_upstream(int upstream, string type, int status, string reason)
    {
        Claude.Fails(upstream, type);
        Assert.Equal((status, reason), await Try(await SellerWithKey(), "/api/studio/ai/pack", PackInput));
    }

    [Fact]
    public async Task Unknown_designs_are_refused()
    {
        var seller = await SellerWithKey();
        Assert.Equal(400, await seller.Status(HttpMethod.Post, "/api/studio/ai/pack", new { brief = Brief, designs = new[] { "poster", "hologram", "chat" } }));
        Assert.Equal(400, await seller.Status(HttpMethod.Post, "/api/studio/ai/pack", new { brief = Brief, designs = new[] { "poster" } }));
        Assert.Empty(Claude.Requests);
    }
}
