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
