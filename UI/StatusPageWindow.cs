
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

namespace AIShortcutUploads.UI;

public record UploadHistoryItem(
    string FilePath,
    string Status,
    DateTime Time,
    string Url
);

public class StatusPageWindow : Form
{
    private readonly ListView historyList;
    private readonly Label heading;

    public StatusPageWindow()
    {
        Text = "AI Shortcut Uploads - Status";

        Width = 850;
        Height = 450;

        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(650, 300);

        heading = new Label
        {
            Text = "AI SHORTCUT UPLOADS - HISTORY",
            Font = new Font("Segoe UI", 12, FontStyle.Bold),
            Location = new Point(15, 15),
            AutoSize = true
        };

        historyList = new ListView
        {
            Location = new Point(15, 55),
            Size = new Size(805, 290),
            View = View.Details,
            FullRowSelect = true,
            GridLines = true,
            MultiSelect = false,
            Anchor = AnchorStyles.Top |
                     AnchorStyles.Bottom |
                     AnchorStyles.Left |
                     AnchorStyles.Right
        };

        historyList.Columns.Add("File", 260);
        historyList.Columns.Add("Status", 90);
        historyList.Columns.Add("Time", 100);
        historyList.Columns.Add("GitHub Link", 330);

        historyList.DoubleClick += (_, _) => OpenSelectedLink();

        Button copyButton = new()
        {
            Text = "COPY LINK",
            Location = new Point(15, 350),
            Size = new Size(110, 32),
            Anchor = AnchorStyles.Bottom | AnchorStyles.Left
        };

        copyButton.Click += (_, _) => CopySelectedLink();

        Button openButton = new()
        {
            Text = "OPEN LINK",
            Location = new Point(135, 350),
            Size = new Size(110, 32),
            Anchor = AnchorStyles.Bottom | AnchorStyles.Left
        };

        openButton.Click += (_, _) => OpenSelectedLink();

        Button refreshButton = new()
        {
            Text = "REFRESH",
            Location = new Point(255, 350),
            Size = new Size(100, 32),
            Anchor = AnchorStyles.Bottom | AnchorStyles.Left
        };

        refreshButton.Click += (_, _) =>
        {
            // History is refreshed by the main service.
            RefreshRequested?.Invoke();
        };

        Controls.Add(heading);
        Controls.Add(historyList);
        Controls.Add(copyButton);
        Controls.Add(openButton);
        Controls.Add(refreshButton);
    }
	
	
	protected override void OnFormClosing(FormClosingEventArgs e)
	{
		if (e.CloseReason == CloseReason.UserClosing)
		{
			e.Cancel = true;
			Hide();
			return;
		}

		base.OnFormClosing(e);
	}

    public event Action? RefreshRequested;

    public void SetHistory(IEnumerable<UploadHistoryItem> items)
    {
        if (InvokeRequired)
        {
            BeginInvoke(() => SetHistory(items));
            return;
        }

        historyList.BeginUpdate();
        historyList.Items.Clear();

        foreach (UploadHistoryItem item in items)
        {
            ListViewItem row = new(
                System.IO.Path.GetFileName(item.FilePath));

            row.SubItems.Add(item.Status);
            row.SubItems.Add(item.Time.ToString("HH:mm:ss"));
            row.SubItems.Add(
                string.IsNullOrWhiteSpace(item.Url)
                    ? "-"
                    : item.Url);

            row.Tag = item;

            if (item.Status == "DONE")
                row.ForeColor = Color.DarkGreen;
            else if (item.Status == "FAILED")
                row.ForeColor = Color.DarkRed;

            historyList.Items.Add(row);
        }

        historyList.EndUpdate();
    }

    private UploadHistoryItem? GetSelectedItem()
    {
        if (historyList.SelectedItems.Count == 0)
            return null;

        return historyList.SelectedItems[0].Tag
            as UploadHistoryItem;
    }

    private void CopySelectedLink()
    {
        UploadHistoryItem? item = GetSelectedItem();

        if (item == null || string.IsNullOrWhiteSpace(item.Url))
            return;

        Clipboard.SetText(item.Url);
    }

    private void OpenSelectedLink()
    {
        UploadHistoryItem? item = GetSelectedItem();

        if (item == null || string.IsNullOrWhiteSpace(item.Url))
            return;

        Process.Start(new ProcessStartInfo(item.Url)
        {
            UseShellExecute = true
        });
    }
}
