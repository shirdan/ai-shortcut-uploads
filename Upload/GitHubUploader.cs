
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using AIShortcutUploads.Configuration;

namespace AIShortcutUploads.Upload;

public static class GitHubUploader
{
    private static readonly HttpClient Client = CreateClient();

    private static HttpClient CreateClient()
    {
        HttpClient client = new();

        client.DefaultRequestHeaders.UserAgent.ParseAdd(
            "AI-Shortcut-Uploads/1.0");

        client.DefaultRequestHeaders.Accept.Add(
            new MediaTypeWithQualityHeaderValue(
                "application/vnd.github+json"));

        return client;
    }

    public static async Task<string> UploadFileAsync(string filePath)
    {
        if (!File.Exists(filePath))
            throw new FileNotFoundException("File not found.", filePath);

        string token = GitHubConfig.GetToken();

        string filename = Path.GetFileName(filePath);

        // Create zero-based year/month/day destination.
        DateTime uploadDate = DateTime.Now;

        string monthFolder = uploadDate.ToString("yyyyMM");

        string dayFolder = (uploadDate.Day - 1).ToString("00");

        string relativePath =
            $"{GitHubConfig.UploadFolder}/uploads/{monthFolder}/{dayFolder}/{filename}";

        string encodedPath = string.Join(
            "/",
            relativePath.Split('/').Select(Uri.EscapeDataString));

        string apiUrl =
            $"{GitHubConfig.ApiBase}/repos/" +
            $"{GitHubConfig.Owner}/{GitHubConfig.Repository}/contents/" +
            encodedPath;

        using HttpRequestMessage getRequest =
            new(HttpMethod.Get, apiUrl);

        getRequest.Headers.Authorization =
            new AuthenticationHeaderValue("Bearer", token);

        string? existingSha = null;

        using HttpResponseMessage getResponse =
            await Client.SendAsync(getRequest);

        if (getResponse.IsSuccessStatusCode)
        {
            using JsonDocument document = JsonDocument.Parse(
                await getResponse.Content.ReadAsStringAsync());

            if (document.RootElement.TryGetProperty("sha", out var sha))
                existingSha = sha.GetString();
        }
        else if (getResponse.StatusCode != HttpStatusCode.NotFound)
        {
            string error = await getResponse.Content.ReadAsStringAsync();

            throw new Exception(
                $"GitHub lookup failed: {(int)getResponse.StatusCode} {error}");
        }

        byte[] fileBytes = await File.ReadAllBytesAsync(filePath);

        Dictionary<string, object> payload = new()
        {
            ["message"] = $"Upload {filename}",
            ["content"] = Convert.ToBase64String(fileBytes),
            ["branch"] = GitHubConfig.Branch
        };

        if (!string.IsNullOrEmpty(existingSha))
            payload["sha"] = existingSha;

        string json = JsonSerializer.Serialize(payload);

        using HttpRequestMessage putRequest =
            new(HttpMethod.Put, apiUrl);

        putRequest.Headers.Authorization =
            new AuthenticationHeaderValue("Bearer", token);

        putRequest.Content = new StringContent(
            json,
            Encoding.UTF8,
            "application/json");

        using HttpResponseMessage response =
            await Client.SendAsync(putRequest);

        string responseBody =
            await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            throw new Exception(
                $"GitHub upload failed: {(int)response.StatusCode} {responseBody}");
        }

        string encodedLinkPath = string.Join(
            "/",
            relativePath.Split('/').Select(Uri.EscapeDataString));

        return
            $"https://github.com/{GitHubConfig.Owner}/" +
            $"{GitHubConfig.Repository}/blob/" +
            $"{GitHubConfig.Branch}/{encodedLinkPath}";
    }
}
