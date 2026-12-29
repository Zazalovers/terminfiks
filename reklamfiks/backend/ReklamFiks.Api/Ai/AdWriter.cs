using System.Text.Json;
using System.Text.Json.Nodes;
using Anthropic;
using Anthropic.Exceptions;
using Anthropic.Models.Beta.Messages;

namespace ReklamFiks.Api.Ai;

/// <summary>Why there is no answer. The front end has a sentence for each reason.</summary>
public class AiException(string reason, int status, Exception? inner = null) : Exception(reason, inner)
{
    public int Status => status;
}

/// <summary>
/// Lets Claude write the ad texts and read screenshots. The key stays on the server.
/// Prices and services never come from here: the front end takes them from the shop's details (rule A1).
/// </summary>
public class AdWriter(IConfiguration config, ILogger<AdWriter> log)
{
    private readonly string model = config["Ai:Model"] is { Length: > 0 } name ? name : "claude-opus-5-6";
    private readonly AnthropicClient? client = CreateClient(config);

    public bool Available => client is not null;

    private static AnthropicClient? CreateClient(IConfiguration config)
    {
        if (config["ANTHROPIC_API_KEY"] is not { Length: > 0 } key) return null;
        var timeout = TimeSpan.FromMinutes(3);
        return config["Ai:BaseUrl"] is { Length: > 0 } url
            ? new AnthropicClient { ApiKey = key, Timeout = timeout, BaseUrl = url }
            : new AnthropicClient { ApiKey = key, Timeout = timeout };
    }

    /// <summary>Texts for three ads, one chat for all of them, and one tip for running the ad.</summary>
    public async Task<JsonObject> WritePack(JsonElement brief, string[] designs, string[] used, string language, CancellationToken stop)
    {
        var answer = await Ask(Prompts.Write(language), Prompts.PackSchema, [Words(Prompts.PackRequest(brief, designs, used))], stop);
        return new JsonObject
        {
            ["ads"] = new JsonArray(answer["ad1"]!.DeepClone(), answer["ad2"]!.DeepClone(), answer["ad3"]!.DeepClone()),
            ["chat"] = answer["chat"]!.DeepClone(),
            ["tip"] = answer["tip"]!.DeepClone(),
        };
    }

    public Task<JsonObject> Rewrite(JsonElement brief, JsonElement ad, string design, string wish, string language, CancellationToken stop) =>
        Ask(Prompts.Write(language), Prompts.AdWithChatSchema, [Words(Prompts.RewriteRequest(brief, ad, design, wish))], stop);

    public Task<JsonObject> ReadImage(byte[] image, MediaType type, CancellationToken stop) =>
        Ask(Prompts.Read, Prompts.ShopSchema,
        [
            new BetaImageBlockParam { Source = new BetaBase64ImageSource { Data = Convert.ToBase64String(image), MediaType = type } },
            Words("Fill in what you can read in this picture."),
        ], stop);

    private static BetaContentBlockParam Words(string text) => new BetaTextBlockParam { Text = text };

    private async Task<JsonObject> Ask(string system, IReadOnlyDictionary<string, JsonElement> schema, List<BetaContentBlockParam> content, CancellationToken stop)
    {
        if (client is null) throw new AiException("ai_not_configured", StatusCodes.Status503ServiceUnavailable);

        var request = new MessageCreateParams
        {
            Model = model,
            MaxTokens = 16_000,
            System = system,
            Messages = [new BetaUserMessageParam { Content = content }],
            OutputConfig = new BetaOutputConfig { Effort = Effort.Medium, Format = new BetaJsonOutputFormat { Schema = schema } },
            // If the model declines a harmless request, a second model answers inside the same call.
            Betas = ["server-side-fallback-2026-07-01"],
            Fallbacks = new Default(),
        };

        // An answer in the wrong form can be right the second time.
        for (var attempt = 1; ; attempt++)
        {
            var answer = await Send(request, stop);
            var reason = answer.StopReason?.Raw();
            if (reason == "refusal") throw new AiException("ai_refused", StatusCodes.Status422UnprocessableEntity);
            // Anything but a normal end can be cut in the middle, so it is not even looked at.
            if (reason == "end_turn" && Read(answer) is { } result) return result;
            log.LogWarning("The AI answer ended with {Reason} (attempt {Attempt})", reason, attempt);
            if (reason == "max_tokens" || attempt == 2) throw new AiException("ai_failed", StatusCodes.Status502BadGateway);
        }
    }

    private async Task<BetaMessage> Send(MessageCreateParams request, CancellationToken stop)
    {
        try
        {
            return await client!.Beta.Messages.Create(request, stop);
        }
        catch (AnthropicUnauthorizedException e) { throw Problem("ai_key_invalid", StatusCodes.Status502BadGateway, e); }
        catch (AnthropicPaymentRequiredException e) { throw Problem("ai_no_credit", StatusCodes.Status502BadGateway, e); }
        catch (AnthropicRateLimitException e) { throw Problem("ai_busy", StatusCodes.Status503ServiceUnavailable, e); }
        catch (Anthropic5xxException e) { throw Problem("ai_busy", StatusCodes.Status503ServiceUnavailable, e); }
        catch (AnthropicIOException e) { throw Problem("ai_busy", StatusCodes.Status503ServiceUnavailable, e); }
        catch (TaskCanceledException e) when (!stop.IsCancellationRequested) { throw Problem("ai_busy", StatusCodes.Status503ServiceUnavailable, e); }
        catch (AnthropicServiceException e) { throw Problem("ai_failed", StatusCodes.Status502BadGateway, e); }
    }

    /// <summary>The details go to the server log only, never to the browser.</summary>
    private AiException Problem(string reason, int status, Exception e)
    {
        log.LogWarning(e, "The AI call failed: {Reason}", reason);
        return new AiException(reason, status, e);
    }

    /// <summary>The answer is the last text block. Earlier ones can hold unfinished JSON.</summary>
    private static JsonObject? Read(BetaMessage answer)
    {
        var text = answer.Content.Select(block => block.Value).OfType<BetaTextBlock>().LastOrDefault()?.Text;
        try
        {
            return text is null ? null : JsonNode.Parse(text) as JsonObject;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
