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
