
using System;
using System.Collections.Generic;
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

    private readonly List<UploadHistoryItem> uploadHistory = new();

    private readonly StatusPageWindow statusPage;

    private readonly NotifyIcon trayIcon;

    private readonly Icon trayAppIcon;

    public ShortcutService()
    {
        Text = "AI Shortcut Uploads";

        ShowInTaskbar = false;
        WindowState = FormWindowState.Minimized;
        FormBorderStyle = FormBorderStyle.FixedToolWindow;

        statusPage = new StatusPageWindow();

        statusPage.RefreshRequested += RefreshStatusPage;

        // Load custom application tray icon.
        string iconPath = Path.Combine(
            AppContext.BaseDirectory,
            "AIShortcutUploads.ico");

        trayAppIcon = new Icon(iconPath);

        ContextMenuStrip menu = new();

        menu.Items.Add(
            "Open Upload Status",
            null,
            (_, _) => ShowStatusPage());

        menu.Items.Add(
            "Exit",
            null,
            (_, _) => Application.Exit());

        trayIcon = new NotifyIcon
        {
            Icon = trayAppIcon,
            Text = "AI Shortcut Uploads",
            Visible = true,
            ContextMenuStrip = menu
        };

        trayIcon.MouseClick += (_, e) =>
        {
            if (e.Button == MouseButtons.Left)
                ShowStatusPage();
        };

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

    private void ShowStatusPage()
    {
        RefreshStatusPage();

        if (!statusPage.Visible)
            statusPage.Show();

        if (statusPage.WindowState == FormWindowState.Minimized)
            statusPage.WindowState = FormWindowState.Normal;

        statusPage.BringToFront();
        statusPage.Activate();
    }

    private void RefreshStatusPage()
    {
        statusPage.SetHistory(uploadHistory);
    }

    private void AddHistory(
        string filePath,
        string status,
        string url = "")
    {
        uploadHistory.Insert(
            0,
            new UploadHistoryItem(
                filePath,
                status,
                DateTime.Now,
                url));

        RefreshStatusPage();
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
            AddHistory("Screenshot", "FAILED");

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
                statusWindow.ShowStatus(file, "UPLOADING");

                string url =
                    await GitHubUploader.UploadFileAsync(file);

                AddHistory(file, "DONE", url);

                statusWindow.ShowStatus(file, "DONE", url);
            }
            catch (Exception ex)
            {
                AddHistory(file, "FAILED");

                statusWindow.ShowStatus(file, "FAILED");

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

        trayIcon.Visible = false;
        trayIcon.Dispose();

        statusWindow.Close();
        statusPage.Close();

        trayAppIcon.Dispose();

        base.OnFormClosed(e);
    }
}
