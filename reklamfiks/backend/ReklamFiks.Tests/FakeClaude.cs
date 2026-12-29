using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace ReklamFiks.Tests;

/// <summary>Answers like the Claude API, so the tests need no key and cost nothing.</summary>
public sealed class FakeClaude : IAsyncDisposable
{
    public record Request(Dictionary<string, string> Headers, JsonElement Body);

    private readonly WebApplication server;
    private readonly ConcurrentQueue<(int Status, string Body)> answers = new();

    public ConcurrentQueue<Request> Requests { get; } = new();
    public string Url => server.Urls.First();

    public FakeClaude()
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.Logging.ClearProviders();
        server = builder.Build();
        server.Urls.Add("http://127.0.0.1:0");
        server.Run(async http =>
        {
            // A copy, because the server reuses its header list for the next request.
            var headers = http.Request.Headers.ToDictionary(h => h.Key, h => h.Value.ToString(), StringComparer.OrdinalIgnoreCase);
            Requests.Enqueue(new(headers, await JsonSerializer.DeserializeAsync<JsonElement>(http.Request.Body)));
            // The last answer stays, for calls that are repeated.
            var (status, body) = answers.Count > 1 && answers.TryDequeue(out var next) ? next : answers.First();
            http.Response.StatusCode = status;
            http.Response.ContentType = "application/json";
            await http.Response.WriteAsync(body);
        });
        server.Start();
    }

    public FakeClaude Says(object json, string stop = "end_turn") => Writes(JsonSerializer.Serialize(json), stop);

    public FakeClaude Writes(string text, string stop = "end_turn")
    {
        answers.Enqueue((200, JsonSerializer.Serialize(new
        {
            id = "msg_1", type = "message", role = "assistant", model = "claude-opus-5-6",
            content = new object[] { new { type = "thinking", thinking = "", signature = "sig" }, new { type = "text", text } },
            stop_reason = stop, stop_sequence = (string?)null, usage = new { input_tokens = 900, output_tokens = 700 },
        })));
        return this;
    }

    public FakeClaude Fails(int status, string type)
    {
        answers.Enqueue((status, JsonSerializer.Serialize(new { type = "error", error = new { type, message = "secret detail from upstream" } })));
        return this;
    }

    public ValueTask DisposeAsync() => server.DisposeAsync();
}
