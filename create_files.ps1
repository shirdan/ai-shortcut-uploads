$Project = "C:\Users\sid\Desktop\opt\dev\ai-shortcut-uploads"

New-Item -ItemType Directory -Force -Path `
    "$Project\Upload",
    "$Project\UI",
    "$Project\Configuration",
    "$Project\Startup" | Out-Null

function Write-SourceFile {
    param (
        [string]$Path,
        [string]$Content
    )

    Set-Content -Path "$Project\$Path" -Value $Content -Encoding UTF8
    Write-Host "Created: $Path" -ForegroundColor Green
}

# ============================================================
# PROJECT FILE
# ============================================================

Write-SourceFile "ai-shortcut-uploads.csproj" @'
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net7.0-windows</TargetFramework>
    <UseWindowsForms>true</UseWindowsForms>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>

</Project>
'@

# ============================================================
# PROGRAM ENTRY POINT
# ============================================================

Write-SourceFile "Program.cs" @'
using System;
using System.Windows.Forms;
using AIShortcutUploads.Startup;

namespace AIShortcutUploads;

internal static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();

        StartupRegistration.Enable();

        Application.Run(new ShortcutService());
    }
}
'@

# ============================================================
# CONFIGURATION
# ============================================================

Write-SourceFile "Configuration\GitHubConfig.cs" @'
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
                "AI_SHORTCUT_UPLOADS_GITHUB_TOKEN",
                EnvironmentVariableTarget.User);

        if (string.IsNullOrWhiteSpace(token))
        {
            throw new InvalidOperationException(
                "GitHub token not configured. Set AI_SHORTCUT_UPLOADS_GITHUB_TOKEN.");
        }

        return token;
    }
}
'@

# ============================================================
# GLOBAL HOTKEY API
# ============================================================

Write-SourceFile "GlobalHotkey.cs" @'
using System;
using System.Runtime.InteropServices;

namespace AIShortcutUploads;

public static class GlobalHotkey
{
    public const uint MOD_ALT = 0x0001;
    public const uint MOD_CONTROL = 0x0002;
    public const uint MOD_NOREPEAT = 0x4000;

    public const int WM_HOTKEY = 0x0312;

    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool RegisterHotKey(
        IntPtr hWnd,
        int id,
        uint modifiers,
        uint virtualKey);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool UnregisterHotKey(
        IntPtr hWnd,
        int id);
}
'@

# ============================================================
# SHORTCUT REGISTRY
# ============================================================

Write-SourceFile "ShortcutRegistry.cs" @'
using System;
using System.Windows.Forms;

namespace AIShortcutUploads;

public static class ShortcutRegistry
{
    public const int MULTIPLE_FILES = 1;
    public const int SINGLE_FILE = 2;
    public const int SCREENSHOT = 3;

    public static void Register(IntPtr handle)
    {
        uint modifiers =
            GlobalHotkey.MOD_CONTROL |
            GlobalHotkey.MOD_ALT |
            GlobalHotkey.MOD_NOREPEAT;

        RegisterOne(handle, MULTIPLE_FILES, Keys.Y);
        RegisterOne(handle, SINGLE_FILE, Keys.U);
        RegisterOne(handle, SCREENSHOT, Keys.S);
    }

    private static void RegisterOne(
        IntPtr handle,
        int id,
        Keys key)
    {
        bool success = GlobalHotkey.RegisterHotKey(
            handle,
            id,
            GlobalHotkey.MOD_CONTROL |
            GlobalHotkey.MOD_ALT |
            GlobalHotkey.MOD_NOREPEAT,
            (uint)key);

        if (!success)
        {
            int error = System.Runtime.InteropServices.Marshal.GetLastWin32Error();

            MessageBox.Show(
                $"Could not register shortcut {key}.\nWindows error: {error}",
                "AI Shortcut Uploads",
                MessageBoxButtons.OK,
                MessageBoxIcon.Warning);
        }
    }

    public static void Unregister(IntPtr handle)
    {
        GlobalHotkey.UnregisterHotKey(handle, MULTIPLE_FILES);
        GlobalHotkey.UnregisterHotKey(handle, SINGLE_FILE);
        GlobalHotkey.UnregisterHotKey(handle, SCREENSHOT);
    }
}
'@

# ============================================================
# FILE PICKER
# ============================================================

Write-SourceFile "Upload\FilePicker.cs" @'
using System.Windows.Forms;

namespace AIShortcutUploads.Upload;

public static class FilePicker
{
    public static string[]? SelectFiles(bool multiple)
    {
        using OpenFileDialog dialog = new();

        dialog.Title = "Select files to upload";
        dialog.Multiselect = multiple;
        dialog.CheckFileExists = true;
        dialog.CheckPathExists = true;
        dialog.Filter = "All files (*.*)|*.*";

        if (dialog.ShowDialog() != DialogResult.OK)
            return null;

        return dialog.FileNames;
    }
}
'@

# ============================================================
# SCREENSHOT CAPTURE
# ============================================================

Write-SourceFile "Upload\ScreenshotCapture.cs" @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Windows.Forms;

namespace AIShortcutUploads.Upload;

public static class ScreenshotCapture
{
    public static string Capture()
    {
        string directory = Path.Combine(
            Path.GetTempPath(),
            "ai-shortcut-uploads");

        Directory.CreateDirectory(directory);

        string filename =
            $"Screenshot_{DateTime.Now:yyyyMMdd_HHmmss}.png";

        string path = Path.Combine(directory, filename);

        Rectangle bounds = Screen.PrimaryScreen?.Bounds
            ?? throw new InvalidOperationException(
                "Could not determine screen dimensions.");

        using Bitmap bitmap = new(
            bounds.Width,
            bounds.Height);

        using Graphics graphics = Graphics.FromImage(bitmap);

        graphics.CopyFromScreen(
            bounds.Location,
            Point.Empty,
            bounds.Size);

        bitmap.Save(path, ImageFormat.Png);

        return path;
    }
}
'@

# ============================================================
# GITHUB UPLOADER
# ============================================================

Write-SourceFile "Upload\GitHubUploader.cs" @'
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

        string relativePath =
            $"{GitHubConfig.UploadFolder}/{filename}";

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
'@

# ============================================================
# TRANSLUCENT STATUS WINDOW
# ============================================================

Write-SourceFile "UI\UploadStatusWindow.cs" @'
using System;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

namespace AIShortcutUploads.UI;

public class UploadStatusWindow : Form
{
    private readonly Label titleLabel;
    private readonly Label statusLabel;
    private readonly LinkLabel linkLabel;
    private readonly Button copyButton;
    private readonly System.Windows.Forms.Timer closeTimer;

    private string currentUrl = "";

    public UploadStatusWindow()
    {
        Text = "AI Shortcut Uploads";

        Width = 440;
        Height = 145;

        FormBorderStyle = FormBorderStyle.FixedToolWindow;
        StartPosition = FormStartPosition.Manual;

        ShowInTaskbar = false;
        TopMost = true;

        BackColor = Color.FromArgb(35, 38, 45);
        ForeColor = Color.White;

        Opacity = 0.94;

        titleLabel = new Label
        {
            Text = "AI SHORTCUT UPLOADS",
            ForeColor = Color.White,
            Font = new Font("Segoe UI", 9, FontStyle.Bold),
            Location = new Point(15, 10),
            AutoSize = true
        };

        statusLabel = new Label
        {
            Text = "Ready",
            ForeColor = Color.LightGreen,
            Font = new Font("Segoe UI", 10),
            Location = new Point(15, 38),
            AutoSize = true
        };

        linkLabel = new LinkLabel
        {
            Text = "",
            Location = new Point(15, 68),
            Width = 310,
            AutoSize = false,
            LinkColor = Color.LightBlue,
            ActiveLinkColor = Color.White
        };

        linkLabel.LinkClicked += (_, _) =>
        {
            if (!string.IsNullOrWhiteSpace(currentUrl))
            {
                Process.Start(new ProcessStartInfo(currentUrl)
                {
                    UseShellExecute = true
                });
            }
        };

        copyButton = new Button
        {
            Text = "COPY",
            Location = new Point(345, 65),
            Size = new Size(75, 28)
        };

        copyButton.Click += (_, _) =>
        {
            if (!string.IsNullOrWhiteSpace(currentUrl))
                Clipboard.SetText(currentUrl);
        };

        Controls.Add(titleLabel);
        Controls.Add(statusLabel);
        Controls.Add(linkLabel);
        Controls.Add(copyButton);

        closeTimer = new System.Windows.Forms.Timer
        {
            Interval = 10000
        };

        closeTimer.Tick += (_, _) =>
        {
            closeTimer.Stop();
            Hide();
        };
    }

    public void ShowStatus(string filename, string status, string? url = null)
    {
        currentUrl = url ?? "";

        statusLabel.Text = $"{status}: {filename}";

        statusLabel.ForeColor =
            status == "DONE" ? Color.LightGreen :
            status == "FAILED" ? Color.Salmon :
            Color.LightYellow;

        linkLabel.Text = currentUrl;

        copyButton.Enabled = !string.IsNullOrWhiteSpace(currentUrl);

        Rectangle area = Screen.PrimaryScreen?.WorkingArea
            ?? new Rectangle(0, 0, 1920, 1080);

        Location = new Point(
            area.Right - Width - 20,
            area.Bottom - Height - 20);

        if (!Visible)
            Show();

        BringToFront();

        closeTimer.Stop();
        closeTimer.Start();
    }
}
'@

# ============================================================
# STARTUP REGISTRATION
# ============================================================

Write-SourceFile "Startup\StartupRegistration.cs" @'
using Microsoft.Win32;
using System;
using System.Windows.Forms;

namespace AIShortcutUploads.Startup;

public static class StartupRegistration
{
    private const string AppName = "AI Shortcut Uploads";

    public static void Enable()
    {
        try
        {
            using RegistryKey? key = Registry.CurrentUser.OpenSubKey(
                @"Software\Microsoft\Windows\CurrentVersion\Run",
                true);

            if (key == null)
                return;

            string executable = Application.ExecutablePath;

            key.SetValue(
                AppName,
                $"\"{executable}\"");
        }
        catch
        {
            // Startup registration can be configured separately if needed.
        }
    }

    public static void Disable()
    {
        using RegistryKey? key = Registry.CurrentUser.OpenSubKey(
            @"Software\Microsoft\Windows\CurrentVersion\Run",
            true);

        key?.DeleteValue(AppName, false);
    }
}
'@

# ============================================================
# MAIN SHORTCUT SERVICE
# ============================================================

Write-SourceFile "ShortcutService.cs" @'
using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using AIShortcutUploads.UI;
using AIShortcutUploads.Upload;

namespace AIShortcutUploads;

public class ShortcutService : Form
{
    private readonly UploadStatusWindow statusWindow = new();

    public ShortcutService()
    {
        Text = "AI Shortcut Uploads";

        ShowInTaskbar = false;
        WindowState = FormWindowState.Minimized;
        FormBorderStyle = FormBorderStyle.FixedToolWindow;

        Load += (_, _) => Hide();
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);

        ShortcutRegistry.Register(Handle);
    }

    protected override void WndProc(ref Message message)
    {
        if (message.Msg == GlobalHotkey.WM_HOTKEY)
        {
            int id = message.WParam.ToInt32();

            switch (id)
            {
                case ShortcutRegistry.MULTIPLE_FILES:
                    _ = UploadMultipleFilesAsync();
                    break;

                case ShortcutRegistry.SINGLE_FILE:
                    _ = UploadSingleFileAsync();
                    break;

                case ShortcutRegistry.SCREENSHOT:
                    _ = UploadScreenshotAsync();
                    break;
            }
        }

        base.WndProc(ref message);
    }

    private async Task UploadMultipleFilesAsync()
    {
        string[]? files = FilePicker.SelectFiles(true);

        if (files == null || files.Length == 0)
            return;

        await UploadFilesAsync(files);
    }

    private async Task UploadSingleFileAsync()
    {
        string[]? files = FilePicker.SelectFiles(false);

        if (files == null || files.Length == 0)
            return;

        await UploadFilesAsync(files);
    }

    private async Task UploadScreenshotAsync()
    {
        try
        {
            string screenshot = ScreenshotCapture.Capture();

            await UploadFilesAsync(new[] { screenshot });
        }
        catch (Exception ex)
        {
            statusWindow.ShowStatus(
                "Screenshot",
                "FAILED");

            MessageBox.Show(
                ex.Message,
                "Screenshot error",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
        }
    }

    private async Task UploadFilesAsync(string[] files)
    {
        foreach (string file in files)
        {
            string filename = Path.GetFileName(file);

            try
            {
                statusWindow.ShowStatus(filename, "UPLOADING");

                string url = await GitHubUploader.UploadFileAsync(file);

                statusWindow.ShowStatus(filename, "DONE", url);
            }
            catch (Exception ex)
            {
                statusWindow.ShowStatus(filename, "FAILED");

                MessageBox.Show(
                    ex.Message,
                    $"Upload failed: {filename}",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        ShortcutRegistry.Unregister(Handle);

        statusWindow.Close();

        base.OnFormClosed(e);
    }
}
'@

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host " AI SHORTCUT UPLOADS - SOURCE FILES CREATED" -ForegroundColor Green
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Project: $Project"
Write-Host ""
Write-Host "Next: configure GitHub token and build the project."
Write-Host ""
