using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Anthropic.Models.Beta.Messages;
using ReklamFiks.Api.Ai;

namespace ReklamFiks.Api.Endpoints;

/// <param name="Used">Headlines this shop already had.</param>
public record AiPackInput(JsonElement Brief, [Required, Length(3, 3)] string[] Designs, [MaxLength(20)] string[]? Used);

public record AiRewriteInput(JsonElement Brief, JsonElement Ad, [Required] string Design, [Required, StringLength(300, MinimumLength = 2)] string Wish);

public static class AiEndpoints
{
    private const int MaxImage = 5 * 1024 * 1024;
    private const int MaxDetails = 12_000;

    public static void MapAi(this RouteGroupBuilder studio)
    {
        var api = studio.MapGroup("/ai").AddEndpointFilter(async (context, next) =>
        {
            try
            {
                return await next(context);
            }
            catch (AiException e)
            {
                return Results.Json(new { reason = e.Message }, statusCode: e.Status);
            }
        });

        api.MapPost("/pack", async (AiPackInput input, AdWriter writer, CancellationToken stop) =>
        {
            if (!Array.TrueForAll(input.Designs, Prompts.Designs.ContainsKey) || LanguageOf(input.Brief) is not { } language || input.Used?.Sum(h => h.Length) > MaxDetails) return Results.BadRequest();
            return Results.Ok(await writer.WritePack(input.Brief, input.Designs, input.Used ?? [], language, stop));
        });

        api.MapPost("/rewrite", async (AiRewriteInput input, AdWriter writer, CancellationToken stop) =>
        {
            if (!Prompts.Designs.ContainsKey(input.Design) || LanguageOf(input.Brief) is not { } language || input.Ad.GetRawText().Length > MaxDetails) return Results.BadRequest();
            return Results.Ok(await writer.Rewrite(input.Brief, input.Ad, input.Design, input.Wish, language, stop));
        });

        api.MapPost("/read-image", async (HttpRequest request, AdWriter writer, CancellationToken stop) =>
        {
            MediaType? type = request.ContentType switch
            {
                "image/jpeg" => MediaType.ImageJpeg,
                "image/png" => MediaType.ImagePng,
                "image/webp" => MediaType.ImageWebP,
                _ => null,
            };
            if (type is null) return Results.StatusCode(StatusCodes.Status415UnsupportedMediaType);
            if (request.ContentLength is not (> 0 and <= MaxImage)) return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
            using var image = new MemoryStream();
            await request.Body.CopyToAsync(image, stop);
            return Results.Ok(await writer.ReadImage(image.ToArray(), type.Value, stop));
        });
    }

    /// <summary>The ad language from the shop details, or nothing if they can't be used.</summary>
    private static string? LanguageOf(JsonElement brief) =>
        brief.ValueKind == JsonValueKind.Object && brief.GetRawText().Length <= MaxDetails &&
        brief.TryGetProperty("language", out var code) && code.ValueKind == JsonValueKind.String && Prompts.KnowsLanguage(code.GetString())
            ? code.GetString()
            : null;
}
