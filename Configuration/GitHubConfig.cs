namespace AIShortcutUploads.Configuration;

public static class GitHubConfig
{
    public const string Owner = "shirdan";
    public const string Repository = "ai-shortcut-uploads";

    public const string Branch = "main";

    public const string UploadFolder = "input/aiuploadmodule";

    public const string ApiBase = "https://api.github.com";

    public static string GetToken()
    {
        string? token =
            Environment.GetEnvironmentVariable(
                "AI_UPLOAD_TOKEN",
                EnvironmentVariableTarget.User);

        if (string.IsNullOrWhiteSpace(token))
        {
            throw new InvalidOperationException(
                "GitHub token not configured. Set AI_UPLOAD_TOKEN.");
        }

        return token;
    }
}
