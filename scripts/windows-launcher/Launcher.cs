using System;
using System.Diagnostics;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

internal static class Program
{
    internal const string AppName = "WebDAV Launcher";
    internal const string Url = "http://127.0.0.1:5173/";
    [DllImport("shell32.dll")] static extern int SetCurrentProcessExplicitAppUserModelID(string id);
    [STAThread] static int Main(string[] args)
    {
        try {
            if (args.Length > 0 && (args[0] == "--local-login-read" || args[0] == "--local-login-write" || args[0] == "--local-login-delete")) return LocalLoginStore.Bridge(args[0]);
            if (args.Length > 0 && args[0] == "--test-local-login") return LocalLoginStore.Test();
            SetCurrentProcessExplicitAppUserModelID("WebDAV.MDpro.DevLauncher");
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            if (args.Length > 0 && args[0] == "--self-test") {
                string root = Launcher.FindRoot();
                if (!File.Exists(Path.Combine(root, "start-dev.bat"))) throw new Exception("BAT missing");
                File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "self-test.txt"), "PASS: project=" + root + "\r\nBAT, EXE, WinForms initialization OK\r\n");
                return 0;
            }
            if (args.Length > 0 && args[0] == "--smoke-server") return Launcher.Smoke();
            bool created;
            using (Mutex mutex = new Mutex(true, "Local\\WebDAV.MDpro.DevLauncher", out created)) {
                if (!created) { Launcher.ActivateExisting(args.Length > 0 && args[0] == "--start"); return 0; }
                Application.Run(new Launcher(args.Length > 0 && args[0] == "--start"));
            }
            return 0;
        } catch (Exception ex) {
            if (args.Length > 0 && (args[0] == "--smoke-server" || args[0] == "--self-test")) File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "diagnostic-error.txt"), ex.ToString());
            else MessageBox.Show(ex.Message, AppName, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}

internal sealed partial class Launcher : Form
{
    static string Exe { get { return typeof(Launcher).Assembly.Location; } }
    static string Config { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "WebDAV-MDpro-Launcher", "project-path.txt"); } }
    static readonly string[] MenuKeys = { @"Software\Classes\Directory\Background\shell\WebDAVMDproDev", @"Software\Classes\Directory\shell\WebDAVMDproDev", @"Software\Classes\DesktopBackground\Shell\WebDAVMDproDev" };
    static readonly Dictionary<Process, ServerJob> jobs = new Dictionary<Process, ServerJob>();
    string root;
    Process server;
    DateTime started;
    bool ready;
    bool stopping;
    readonly RichTextBox log = new RichTextBox();
    readonly Label state = new Label();
    readonly Label location = new Label();
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    public static string FindRoot()
    {
        string adjacent = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, ".."));
        if (File.Exists(Config)) { string saved = File.ReadAllText(Config).Trim(); if (ValidRoot(saved)) return saved; }
        if (ValidRoot(adjacent)) return adjacent;
        return adjacent;
    }
    static bool ValidRoot(string path) { return File.Exists(Path.Combine(path, "package.json")) && File.Exists(Path.Combine(path, "start-dev.bat")); }
    public Launcher(bool autoStart) : this(autoStart, Path.Combine(Path.GetDirectoryName(Config), "background-enabled.txt")) { }
    internal Launcher(bool autoStart, string backgroundSettings)
    {
        root = FindRoot();
        backgroundConfig = backgroundSettings;
        BuildDesign();
        InitializeTray();
        Activated += delegate { UpdateLoginSummary(); };
        timer.Interval = 700; timer.Tick += Poll;
        FormClosing += HandleClosing;
        Shown += delegate { if (autoStart) Safe(StartServer); };
    }
    void Safe(Action action) { try { action(); } catch (Exception ex) { Note("오류: " + ex.Message); } }
    void Note(string text) { MessageBox.Show(this, text, Text, MessageBoxButtons.OK, MessageBoxIcon.Information); }
    static void Open(string path) { Process.Start(new ProcessStartInfo(path) { UseShellExecute = true }); }
    void SelectRoot()
    {
        if (server != null && !server.HasExited) throw new Exception("서버를 중지한 다음 폴더를 변경하세요.");
        using (var dialog = new FolderBrowserDialog { Description = "webdav-md 프로젝트 폴더 선택", SelectedPath = root }) {
            if (dialog.ShowDialog(this) != DialogResult.OK) return;
            if (!ValidRoot(dialog.SelectedPath)) throw new Exception("package.json과 start-dev.bat가 있는 폴더를 선택하세요.");
            root = dialog.SelectedPath; Directory.CreateDirectory(Path.GetDirectoryName(Config)); File.WriteAllText(Config, root); location.Text = root;
        }
    }
    static Process Spawn(string project)
    {
        if (!ValidRoot(project)) throw new Exception("프로젝트 폴더를 선택하세요. package.json과 start-dev.bat가 필요합니다.");
        // Do not reuse or terminate an unrelated listener on our fixed port.
        using (var socket = new Socket(AddressFamily.InterNetwork, SocketType.Stream, ProtocolType.Tcp)) {
            socket.ExclusiveAddressUse = true;
            try { socket.Bind(new IPEndPoint(IPAddress.Loopback, 5173)); }
            catch (SocketException ex) { throw new Exception("5173 포트를 사용할 수 없습니다. 기존 서버·포트 권한을 확인하세요. (" + ex.SocketErrorCode + ")"); }
        }
        var info = new ProcessStartInfo(Environment.GetEnvironmentVariable("COMSPEC") ?? "cmd.exe", "/d /s /c \"\"" + Path.Combine(project, "start-dev.bat") + "\"\"") {
            WorkingDirectory = project, UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        info.StandardOutputEncoding = System.Text.Encoding.UTF8;
        info.StandardErrorEncoding = System.Text.Encoding.UTF8;
        info.EnvironmentVariables["WEBDAV_DEV_ROOT"] = project;
        info.EnvironmentVariables["WEBDAV_LAUNCHER_EXE"] = Exe;
        return new Process { StartInfo = info, EnableRaisingEvents = true };
    }
    void StartServer()
    {
        if (server != null && !server.HasExited) { if (ready) { if (publishedWhenReady) LaunchPublishedWithLogin(); else Open(Program.Url); } return; }
        if (server != null) { Kill(server); server.Dispose(); server = null; }
        log.Clear(); ready = false; server = Spawn(root);
        server.OutputDataReceived += Output; server.ErrorDataReceived += Output;
        try { StartOwned(server); server.BeginOutputReadLine(); server.BeginErrorReadLine(); }
        catch { Kill(server); server.Dispose(); server = null; throw; }
        started = DateTime.UtcNow;
        state.Text = "서버 시작 중…"; timer.Start();
    }
    void Output(object sender, DataReceivedEventArgs e)
    {
        if (e.Data == null || IsDisposed || !IsHandleCreated) return;
        try { BeginInvoke((Action)delegate { if (log.TextLength > 60000) log.Clear(); log.AppendText(e.Data + Environment.NewLine); }); } catch (InvalidOperationException) { }
    }
    static bool Healthy()
    {
        try {
            var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:5173/@vite/client"); req.Timeout = 350; req.Proxy = null;
            using (var response = req.GetResponse()) using (var reader = new StreamReader(response.GetResponseStream())) return reader.ReadToEnd().Contains("WebSocket");
        } catch { return false; }
    }
    void Poll(object sender, EventArgs e)
    {
        if (server == null) return;
        if (server.HasExited) { timer.Stop(); ready = false; state.Text = "서버 종료 · 코드 " + server.ExitCode + " (아래 로그 확인)"; return; }
        if (ready) return;
        if (Healthy()) { ready = true; state.Text = "실행 중 · " + Program.Url; Safe(delegate { if (publishedWhenReady) LaunchPublishedWithLogin(); else Open(Program.Url); }); }
        else if ((DateTime.UtcNow - started).TotalSeconds > 60) { StopServer(); state.Text = "서버 준비 시간 초과 · 로그를 확인하세요."; }
    }
    static void Kill(Process process)
    {
        if (process == null) return;
        ServerJob job;
        if (jobs.TryGetValue(process, out job)) { job.Dispose(); jobs.Remove(process); }
        try { if (process.HasExited) return; } catch (InvalidOperationException) { return; }
        if (!process.WaitForExit(5000)) throw new Exception("서버 프로세스가 아직 실행 중입니다.");
    }
    static void StartOwned(Process process)
    {
        var job = new ServerJob();
        bool launched = false; try { process.Start(); launched = true; job.Assign(process); jobs.Add(process, job); }
        catch { job.Dispose(); if (launched && !process.HasExited) process.Kill(); throw; }
    }
    void StopServer()
    {
        publishedWhenReady = false;
        if (stopping) return; stopping = true;
        try { Kill(server); timer.Stop(); ready = false; if (server != null) { Kill(server); server.Dispose(); server = null; } state.Text = "서버 중지됨"; }
        finally { stopping = false; }
    }
    static void Shortcut(bool install)
    {
        string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "WebDAV");
        string link = Path.Combine(dir, "WebDAV 개발 서버.lnk");
        string legacy = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "WebDAV MDpro", "WebDAV MDpro 개발 서버.lnk");
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic shortcut = null;
        try {
            // Preserve old shortcuts to other installations; migrate only ours.
            if (File.Exists(legacy)) {
                dynamic old = shell.CreateShortcut(legacy);
                try { if (OwnedLauncher((string)old.TargetPath)) File.Delete(legacy); }
                finally { Marshal.FinalReleaseComObject(old); }
            }
            if (!install && !File.Exists(link)) return;
            if (install) Directory.CreateDirectory(dir);
            shortcut = shell.CreateShortcut(link);
            if (File.Exists(link) && !OwnedLauncher((string)shortcut.TargetPath)) throw new Exception("다른 위치의 실행 앱이 등록되어 있습니다. 기존 앱에서 먼저 등록 해제하세요.");
            if (install) { shortcut.TargetPath = Exe; shortcut.Arguments = "--start"; shortcut.WorkingDirectory = Path.GetDirectoryName(Exe); shortcut.IconLocation = Exe + ",0"; shortcut.Description = "WebDAV 폴더 트리와 문서 작업 공간 시작"; shortcut.Save(); }
            else File.Delete(link);
        } finally { if (shortcut != null) Marshal.FinalReleaseComObject(shortcut); Marshal.FinalReleaseComObject(shell); }
    }
    static bool OwnedLauncher(string path)
    {
        if (string.IsNullOrEmpty(path)) return false;
        return string.Equals(path, Exe, StringComparison.OrdinalIgnoreCase)
            || string.Equals(path, Path.Combine(Path.GetDirectoryName(Exe), "WebDAV-Launcher.exe"), StringComparison.OrdinalIgnoreCase)
            || string.Equals(path, Path.Combine(Path.GetDirectoryName(Exe), "WebDAV-MDpro-Launcher.exe"), StringComparison.OrdinalIgnoreCase);
    }
    static void RegisterContextMenu(bool install)
    {
        foreach (string path in MenuKeys) {
            using (RegistryKey existing = Registry.CurrentUser.OpenSubKey(path)) {
                if (existing != null && !OwnedLauncher((string)existing.GetValue("Owner", ""))) throw new Exception("다른 실행 앱의 우클릭 등록이 있습니다. 기존 앱에서 해제하세요.");
            }
        }
        foreach (string path in MenuKeys) {
            if (!install) { Registry.CurrentUser.DeleteSubKeyTree(path, false); continue; }
            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(path)) {
                key.SetValue("", "WebDAV 실행"); key.SetValue("Icon", Exe + ",0"); key.SetValue("Owner", Exe);
                using (RegistryKey command = key.CreateSubKey("command")) command.SetValue("", "\"" + Exe + "\" --start");
            }
        }
    }
    public static int Smoke()
    {
        string output = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "smoke-test.txt");
        Process process = null;
        try {
            process = Spawn(FindRoot()); StartOwned(process); process.BeginOutputReadLine(); process.BeginErrorReadLine();
            DateTime until = DateTime.UtcNow.AddSeconds(55);
            while (!Healthy()) { if (process.HasExited) throw new Exception("Server exited: " + process.ExitCode); if (DateTime.UtcNow > until) throw new Exception("Server timeout"); Thread.Sleep(400); }
            var request = (HttpWebRequest)WebRequest.Create(Program.Url); request.Timeout = 10000; request.Proxy = null;
            using (var response = request.GetResponse()) using (var reader = new StreamReader(response.GetResponseStream())) {
                string html = reader.ReadToEnd();
                if (!html.Contains("id=\"root\"") || !html.Contains("/src/main.tsx")) throw new Exception("WebDAV React entry missing (expected the root app, not /mdpro/)");
            }
            Kill(process);
            File.WriteAllText(output, "PASS: BAT -> npm run dev -> http://127.0.0.1:5173/ HTTP 200 + WebDAV React root/main.tsx -> owned process tree stopped\r\n"); return 0;
        } catch (Exception ex) { File.WriteAllText(output, "FAIL: " + ex + "\r\n"); return 1; }
        finally { if (process != null) { Kill(process); process.Dispose(); } }
    }
}

// Closing this job terminates only the cmd/npm/Vite processes owned by this launcher,
// including when the launcher exits unexpectedly. No WMI or taskkill dependency.
internal sealed class ServerJob : IDisposable
{
    [StructLayout(LayoutKind.Sequential)] struct BasicLimits { public long PerProcess, PerJob; public uint Flags; public UIntPtr Min, Max; public uint Active; public UIntPtr Affinity; public uint Priority, Scheduling; }
    [StructLayout(LayoutKind.Sequential)] struct IoCounters { public ulong ReadOps, WriteOps, OtherOps, ReadBytes, WriteBytes, OtherBytes; }
    [StructLayout(LayoutKind.Sequential)] struct ExtendedLimits { public BasicLimits Basic; public IoCounters Io; public UIntPtr ProcessMemory, JobMemory, PeakProcess, PeakJob; }
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr CreateJobObject(IntPtr attrs, string name);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr job, int type, ref ExtendedLimits info, uint length);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    IntPtr handle;
    public ServerJob() {
        handle = CreateJobObject(IntPtr.Zero, null);
        if (handle == IntPtr.Zero) throw new System.ComponentModel.Win32Exception();
        var limits = new ExtendedLimits(); limits.Basic.Flags = 0x2000;
        if (!SetInformationJobObject(handle, 9, ref limits, (uint)Marshal.SizeOf(limits))) { int error = Marshal.GetLastWin32Error(); Dispose(); throw new System.ComponentModel.Win32Exception(error); }
    }
    public void Assign(Process process) { if (!AssignProcessToJobObject(handle, process.Handle)) throw new System.ComponentModel.Win32Exception(); }
    public void Dispose() { if (handle != IntPtr.Zero) { CloseHandle(handle); handle = IntPtr.Zero; } }
}
