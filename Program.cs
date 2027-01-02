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
