
using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;

namespace AIShortcutUploads.UI;

public class UploadStatusWindow : Form
{
    private readonly Label pathLabel;
    private readonly Label statusLabel;
    private readonly Button copyButton;
    private readonly ToolTip toolTip;
    private readonly System.Windows.Forms.Timer closeTimer;

    private string currentUrl = "";

    public UploadStatusWindow()
    {
        Width = 850;
        Height = 58;

        FormBorderStyle = FormBorderStyle.None;
        StartPosition = FormStartPosition.Manual;
        ShowInTaskbar = false;
        TopMost = true;

        BackColor = Color.FromArgb(35, 38, 45);
        Opacity = 0.75;

        pathLabel = new Label
        {
            Location = new Point(15, 18),
            Size = new Size(660, 25),
            ForeColor = Color.White,
            Font = new Font("Segoe UI", 9),
            AutoEllipsis = true,
            TextAlign = ContentAlignment.MiddleLeft
        };

        statusLabel = new Label
        {
            Location = new Point(680, 17),
            Size = new Size(75, 25),
            ForeColor = Color.LightGreen,
            Font = new Font("Segoe UI", 9, FontStyle.Bold),
            TextAlign = ContentAlignment.MiddleCenter
        };

        copyButton = new Button
        {
            Text = "COPY",
            Location = new Point(765, 12),
            Size = new Size(70, 34),
            FlatStyle = FlatStyle.Flat,
            BackColor = Color.FromArgb(65, 75, 90),
            ForeColor = Color.White,
            Font = new Font("Segoe UI", 8, FontStyle.Bold),
            Cursor = Cursors.Hand
        };

        copyButton.FlatAppearance.BorderSize = 0;

        copyButton.Click += (_, _) =>
        {
            if (!string.IsNullOrWhiteSpace(currentUrl))
                Clipboard.SetText(currentUrl);
        };

        toolTip = new ToolTip();

        Controls.Add(pathLabel);
        Controls.Add(statusLabel);
        Controls.Add(copyButton);

        closeTimer = new System.Windows.Forms.Timer
        {
            Interval = 12000
        };

        closeTimer.Tick += (_, _) =>
        {
            closeTimer.Stop();
            Hide();
        };
    }

    public void ShowStatus(
        string filePath,
        string status,
        string? url = null)
    {
        currentUrl = url ?? "";

        pathLabel.Text = filePath;
        toolTip.SetToolTip(pathLabel, filePath);

        statusLabel.Text = status;

        statusLabel.ForeColor =
            status == "DONE" ? Color.LightGreen :
            status == "FAILED" ? Color.Salmon :
            Color.LightYellow;

        copyButton.Enabled =
            !string.IsNullOrWhiteSpace(currentUrl);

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

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        closeTimer.Dispose();
        toolTip.Dispose();

        base.OnFormClosed(e);
    }
}
