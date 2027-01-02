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
