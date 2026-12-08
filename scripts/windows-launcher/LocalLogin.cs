using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Web.Script.Serialization;
using System.Drawing;
using System.Windows.Forms;

internal sealed class LocalLogin
{
    public string url { get; set; }
    public string username { get; set; }
    public string password { get; set; }
    public bool autoConnect { get; set; }
    public LocalLogin() { autoConnect = true; }
}
internal static class LocalLoginStore
{
    internal static readonly string FilePath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "WebDAV-MDpro-Launcher", "login.dpapi");
    static readonly byte[] Entropy = Encoding.UTF8.GetBytes("WebDAV.LocalLogin.v1");
    internal static LocalLogin Validate(LocalLogin login)
    {
        Uri uri;
        if (login == null || !Uri.TryCreate(login.url, UriKind.Absolute, out uri) || (uri.Scheme != "https" && uri.Scheme != "http") || !string.IsNullOrEmpty(uri.UserInfo) || !string.IsNullOrEmpty(uri.Fragment)) throw new Exception("올바른 WebDAV 서버 주소를 입력하세요.");
        if (string.IsNullOrWhiteSpace(login.username) || string.IsNullOrEmpty(login.password)) throw new Exception("아이디와 비밀번호를 입력하세요.");
        if (login.url.Length > 4096 || login.username.Length > 1024 || login.password.Length > 8192) throw new Exception("입력한 접속 정보가 너무 깁니다.");
        login.url = login.url.Trim().TrimEnd('/'); login.username = login.username.Trim(); return login;
    }
    internal static LocalLogin Load(string path = null)
    {
        path = path ?? FilePath; if (!File.Exists(path)) return null;
        byte[] clear = ProtectedData.Unprotect(File.ReadAllBytes(path), Entropy, DataProtectionScope.CurrentUser);
        try { return Validate(new JavaScriptSerializer().Deserialize<LocalLogin>(Encoding.UTF8.GetString(clear))); }
        finally { Array.Clear(clear, 0, clear.Length); }
    }
    internal static void Save(LocalLogin login, string path = null)
    {
        path = path ?? FilePath; Validate(login);
        byte[] clear = Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(login));
        byte[] encrypted;
        try { encrypted = ProtectedData.Protect(clear, Entropy, DataProtectionScope.CurrentUser); }
        finally { Array.Clear(clear, 0, clear.Length); }
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        string pending = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try { File.WriteAllBytes(pending, encrypted); if (File.Exists(path)) File.Replace(pending, path, null); else File.Move(pending, path); }
        finally { if (File.Exists(pending)) File.Delete(pending); }
    }
    internal static void Delete(string path = null) { path = path ?? FilePath; if (File.Exists(path)) File.Delete(path); }
    internal static int Bridge(string command)
    {
        // Credentials travel through redirected stdin/stdout, never command args or logs.
        try {
            if (command == "--local-login-write") {
                using (var input = new StreamReader(Console.OpenStandardInput(), Encoding.UTF8)) {
                    string json = input.ReadToEnd(); if (json.Length > 32768) return 1;
                    Save(new JavaScriptSerializer().Deserialize<LocalLogin>(json));
                }
            } else if (command == "--local-login-delete") Delete();
            using (var output = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false))) {
                output.Write(command == "--local-login-read" ? new JavaScriptSerializer().Serialize(new { available = true, credentials = Load() }) : "{\"ok\":true}");
            }
            return 0;
        } catch { return 1; }
    }
    internal static int Test()
    {
        string path = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "local-login-test-" + Guid.NewGuid().ToString("N") + ".dpapi");
        try {
            var sample = new LocalLogin { url = "https://example.invalid/dav", username = "test-user", password = "test-only-credential-한글-123" };
            Save(sample, path);
            if (Encoding.UTF8.GetString(File.ReadAllBytes(path)).Contains(sample.password)) throw new Exception("Plaintext found");
            var read = Load(path); if (read.password != sample.password || !read.autoConnect || read.username != sample.username) throw new Exception("Roundtrip failed");
            sample.autoConnect = false; Save(sample, path); if (Load(path).autoConnect) throw new Exception("Update failed");
            Delete(path); if (Load(path) != null) throw new Exception("Delete failed");
            File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "local-login-test.txt"), "PASS: DPAPI CurrentUser encrypt/read/update/delete + Unicode roundtrip; production credentials untouched\r\n"); return 0;
        } finally { Delete(path); }
    }
}

internal sealed partial class Launcher
{
    readonly Label loginSummary = new Label();
    void UpdateLoginSummary()
    {
        try { var login = LocalLoginStore.Load(); loginSummary.Text = login == null ? "저장된 정보 없음 · 접속 정보를 한 번 저장하세요" : login.username + " · Windows 암호화 저장 · " + (login.autoConnect ? "자동 접속 켜짐" : "자동 접속 꺼짐"); }
        catch { loginSummary.Text = "저장 정보를 읽을 수 없습니다 · 설정에서 다시 저장하세요"; }
    }
    void EditLocalLogin()
    {
        using (var dialog = new Form { Text = "WebDAV 접속 정보", ClientSize = new Size(540, 445), StartPosition = FormStartPosition.CenterParent, FormBorderStyle = FormBorderStyle.FixedDialog, MaximizeBox = false, MinimizeBox = false, Font = Font, BackColor = Canvas, ForeColor = Ink }) {
            LabelAt(dialog, "접속 정보를 이 컴퓨터에 저장", 26, 22, 480, 31, 16, Ink, true);
            LabelAt(dialog, "비밀번호는 현재 Windows 사용자 계정으로 암호화합니다.", 27, 62, 490, 26, 9, Muted, false);
            LabelAt(dialog, "WebDAV 서버 주소", 27, 105, 450, 23, 9, Ink, true);
            var address = new TextBox { Bounds = new Rectangle(28, 132, 480, 30), Text = "https://webdav.freemath.synology.me" }; dialog.Controls.Add(address);
            LabelAt(dialog, "아이디", 27, 177, 450, 23, 9, Ink, true);
            var user = new TextBox { Bounds = new Rectangle(28, 204, 480, 30) }; dialog.Controls.Add(user);
            LabelAt(dialog, "비밀번호", 27, 249, 450, 23, 9, Ink, true);
            var secret = new TextBox { Bounds = new Rectangle(28, 276, 480, 30), UseSystemPasswordChar = true }; dialog.Controls.Add(secret);
            var auto = new CheckBox { Text = "앱 실행 시 저장된 정보로 자동 접속", Bounds = new Rectangle(28, 324, 480, 28), Checked = true }; dialog.Controls.Add(auto);
            try { var saved = LocalLoginStore.Load(); if (saved != null) { address.Text = saved.url; user.Text = saved.username; secret.Text = saved.password; auto.Checked = saved.autoConnect; } }
            catch { LabelAt(dialog, "저장 정보를 읽지 못했습니다. 새 정보로 다시 저장하세요.", 28, 355, 480, 20, 8, Color.Firebrick, false); }
            var save = new ModernButton { Text = "저장하기", Primary = true, Bounds = new Rectangle(388, 386, 120, 38) };
            save.Click += delegate {
                try { LocalLoginStore.Save(new LocalLogin { url = address.Text, username = user.Text, password = secret.Text, autoConnect = auto.Checked }); dialog.DialogResult = DialogResult.OK; dialog.Close(); }
                catch (Exception ex) { MessageBox.Show(dialog, ex.Message, "저장 실패"); }
            }; dialog.Controls.Add(save); dialog.AcceptButton = save;
            var remove = new ModernButton { Text = "저장 정보 삭제", Bounds = new Rectangle(28, 386, 140, 38) };
            remove.Click += delegate { try { LocalLoginStore.Delete(); dialog.DialogResult = DialogResult.No; dialog.Close(); } catch { MessageBox.Show(dialog, "저장 정보를 삭제하지 못했습니다."); } }; dialog.Controls.Add(remove);
            var result = dialog.ShowDialog(this); UpdateLoginSummary();
            if (result == DialogResult.OK && ready) Open(Program.Url);
        }
    }
}
