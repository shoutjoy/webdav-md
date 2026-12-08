using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;

internal sealed partial class Launcher
{
    static void Check(bool condition, string message)
    {
        if (!condition) throw new Exception(message);
        Console.WriteLine("PASS: " + message);
    }
    internal static void VerifyTray(string directory)
    {
        string settings = Path.Combine(directory, "background.txt");
        using (var form = new Launcher(false, settings)) {
            form.Show(); Application.DoEvents();
            Check(form.backgroundToggle.Checked, "default enabled without settings");
            Check(form.backgroundToggle.Visible && form.backgroundToggle.Bottom <= form.backgroundToggle.Parent.ClientSize.Height, "checkbox visible within card");
            using (var bitmap = new Bitmap(form.Width, form.Height)) {
                form.DrawToBitmap(bitmap, new Rectangle(Point.Empty, bitmap.Size));
                bitmap.Save(Path.Combine(directory, "tray-preview.png"));
            }
            form.server = new Process { StartInfo = new ProcessStartInfo(typeof(Launcher).Assembly.Location, "--child") { UseShellExecute = false, CreateNoWindow = true } };
            Process owned = form.server; StartOwned(owned);
            form.Close(); Application.DoEvents();
            Console.WriteLine("Close state: disposed=" + form.IsDisposed + ", visible=" + form.Visible + ", taskbar=" + form.ShowInTaskbar + ", tray=" + form.tray.Visible + ", childExited=" + owned.HasExited);
            Check(!form.IsDisposed && !form.Visible && !form.ShowInTaskbar && form.tray.Visible && !owned.HasExited, "X hides window, shows tray and preserves owned process");
            ((ToolStripMenuItem)form.trayMenu.Items[0]).PerformClick(); Application.DoEvents();
            Check(form.Visible && form.ShowInTaskbar && !form.tray.Visible, "tray open restores window");
            form.backgroundToggle.Checked = false;
            Check(File.ReadAllText(settings) == "false", "disabled setting saved");
            form.Close(); Application.DoEvents();
            Check(form.IsDisposed && form.server == null && !jobs.ContainsKey(owned), "disabled close disposes window and owned server job");
        }
        using (var form = new Launcher(false, settings)) {
            Check(!form.backgroundToggle.Checked, "disabled setting restored");
            form.backgroundToggle.Checked = true;
            Check(File.ReadAllText(settings) == "true", "enabled setting saved");
            form.Show(); form.Close(); Application.DoEvents();
            ((ToolStripMenuItem)form.trayMenu.Items[4]).PerformClick(); Application.DoEvents();
            Check(form.IsDisposed, "tray complete exit bypasses background setting");
        }
        using (var form = new Launcher(false, settings)) {
            Check(form.backgroundToggle.Checked, "enabled setting restored");
            form.Show();
            var closing = new FormClosingEventArgs(CloseReason.WindowsShutDown, false);
            form.HandleClosing(form, closing);
            Check(!closing.Cancel, "Windows shutdown is not intercepted");
            form.ExitFromTray();
        }
        File.WriteAllText(settings, "invalid");
        using (var form = new Launcher(false, settings)) {
            Check(form.backgroundToggle.Checked, "invalid setting falls back to enabled");
        }
    }
}
internal static class TrayChecks
{
    [STAThread] static int Main(string[] args)
    {
        try {
            if (args.Length > 0 && args[0] == "--child") { System.Threading.Thread.Sleep(60000); return 0; }
            Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
            Launcher.VerifyTray(args[0]); return 0;
        } catch (Exception ex) { Console.Error.WriteLine(ex); return 1; }
    }
}
