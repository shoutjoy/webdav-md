using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;

internal sealed partial class Launcher
{
    readonly CheckBox backgroundToggle = new CheckBox();
    readonly string backgroundConfig;
    NotifyIcon tray;
    ContextMenuStrip trayMenu;
    bool explicitExit;
    bool loadingBackground;
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterWindowMessage(string name);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd, uint message, IntPtr wParam, IntPtr lParam);
    static readonly uint restoreMessage = RegisterWindowMessage("WebDAV.MDpro.DevLauncher.Restore");

    internal static void ActivateExisting(bool start)
    {
        if (restoreMessage != 0) PostMessage(new IntPtr(0xffff), restoreMessage, start ? new IntPtr(1) : IntPtr.Zero, IntPtr.Zero);
    }
    protected override void WndProc(ref Message m)
    {
        if (restoreMessage != 0 && m.Msg == restoreMessage) {
            RestoreWindow();
            if (m.WParam != IntPtr.Zero) Safe(StartServer);
            return;
        }
        base.WndProc(ref m);
    }
    void InitializeTray()
    {
        loadingBackground = true;
        // Missing, unreadable or invalid settings retain the requested default: on.
        try { backgroundToggle.Checked = !File.Exists(backgroundConfig) || File.ReadAllText(backgroundConfig).Trim() != "false"; }
        catch (IOException) { backgroundToggle.Checked = true; }
        catch (UnauthorizedAccessException) { backgroundToggle.Checked = true; }
        loadingBackground = false;
        backgroundToggle.CheckedChanged += delegate {
            if (loadingBackground) return;
            try {
                Directory.CreateDirectory(Path.GetDirectoryName(backgroundConfig));
                File.WriteAllText(backgroundConfig, backgroundToggle.Checked ? "true" : "false");
            } catch (Exception ex) {
                loadingBackground = true; backgroundToggle.Checked = !backgroundToggle.Checked; loadingBackground = false;
                Note("백그라운드 실행 설정을 저장하지 못했습니다: " + ex.Message);
            }
        };
        trayMenu = new ContextMenuStrip();
        trayMenu.Items.Add("작업 공간 열기", null, delegate { RestoreWindow(); });
        trayMenu.Items.Add("브라우저 열기", null, delegate { RestoreWindow(); Safe(delegate { if (!ready) throw new Exception("먼저 WebDAV를 시작하세요."); Open(Program.Url); }); });
        trayMenu.Items.Add("서버 중지", null, delegate { Safe(StopServer); });
        trayMenu.Items.Add(new ToolStripSeparator());
        trayMenu.Items.Add("완전 종료", null, delegate { ExitFromTray(); });
        tray = new NotifyIcon { Icon = Icon, Text = "WebDAV · 작업 공간", ContextMenuStrip = trayMenu };
        tray.DoubleClick += delegate { RestoreWindow(); };
        FormClosed += delegate { timer.Dispose(); };
    }
    void RestoreWindow()
    {
        Show(); ShowInTaskbar = true;
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Activate();
        if (tray != null) tray.Visible = false;
    }
    void ExitFromTray()
    {
        explicitExit = true;
        Close();
        if (!IsDisposed) explicitExit = false;
    }
    void HandleClosing(object sender, FormClosingEventArgs e)
    {
        // OS shutdown and Application.Exit must still release our owned server job.
        if (e.CloseReason == CloseReason.UserClosing && !explicitExit && backgroundToggle.Checked) {
            try {
                tray.Visible = true;
                e.Cancel = true; ShowInTaskbar = false; Hide();
            } catch (Exception ex) {
                e.Cancel = true; RestoreWindow(); Note("시스템 트레이로 숨기지 못했습니다: " + ex.Message);
            }
            return;
        }
        try { StopServer(); }
        catch (Exception ex) { e.Cancel = true; RestoreWindow(); Note("서버 종료 실패: " + ex.Message); }
    }
    protected override void Dispose(bool disposing)
    {
        if (disposing) {
            if (tray != null) { tray.Visible = false; tray.Dispose(); }
            if (trayMenu != null) trayMenu.Dispose();
        }
        base.Dispose(disposing);
    }
}
