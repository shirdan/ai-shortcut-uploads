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
