using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Windows.Forms;

internal sealed partial class Launcher
{
    static readonly Color Ink = Color.FromArgb(30, 41, 59);
    static readonly Color Muted = Color.FromArgb(100, 116, 139);
    static readonly Color Accent = Color.FromArgb(79, 70, 229);
    static readonly Color Canvas = Color.FromArgb(248, 250, 252);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);
    void BuildDesign()
    {
        Text = "WebDAV · 작업 공간";
        Font = new Font("Malgun Gothic", 9F);
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(1110, 810); MinimumSize = new Size(1040, 650);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Canvas; ForeColor = Ink; DoubleBuffered = true;
        Icon = Icon.ExtractAssociatedIcon(Exe);
        Shown += delegate { try { int caption = 0x00FAF8F8; DwmSetWindowAttribute(Handle, 35, ref caption, 4); } catch (DllNotFoundException) { } };

        var shell = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1, Margin = Padding.Empty, Padding = Padding.Empty, BackColor = Canvas };
        shell.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 204)); shell.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100)); Controls.Add(shell);
        var sidebar = new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty, BackColor = Color.FromArgb(15, 23, 42) }; shell.Controls.Add(sidebar, 0, 0);
        var brand = new BrandMark { Location = new Point(26, 30), Size = new Size(38, 38), BackColor = sidebar.BackColor }; sidebar.Controls.Add(brand);
        LabelAt(sidebar, "WebDAV", 75, 29, 126, 32, 17, Color.White, true);
        LabelAt(sidebar, "WEBDAV WORKSPACE", 27, 83, 170, 20, 8, Color.FromArgb(148, 163, 184), true);
        var nav = new RoundedSurface { Location = new Point(16, 136), Size = new Size(172, 48), Fill = Color.FromArgb(49, 46, 129), Border = Color.FromArgb(67, 56, 160), Radius = 10 }; sidebar.Controls.Add(nav);
        LabelAt(nav, "◈   실행 대시보드", 16, 13, 150, 24, 10, Color.FromArgb(224, 231, 255), true);
        LabelAt(sidebar, "내 컴퓨터에서 실행하는\nWebDAV 문서 작업 공간", 28, 208, 162, 54, 10, Color.FromArgb(148, 163, 184), false);
        var foot = LabelAt(sidebar, "LOCAL WORKSPACE\nDesktop launcher  /  1.0", 27, 742, 175, 42, 8, Color.FromArgb(100, 116, 139), false);
        foot.Anchor = AnchorStyles.Bottom | AnchorStyles.Left;

        var viewport = new Panel { Dock = DockStyle.Fill, AutoScroll = true, Margin = Padding.Empty, BackColor = Canvas }; shell.Controls.Add(viewport, 1, 0);
        var content = new TableLayoutPanel { Location = Point.Empty, Padding = new Padding(30, 20, 30, 24), RowCount = 7, ColumnCount = 1, Margin = Padding.Empty };
        viewport.Controls.Add(content);
        viewport.SizeChanged += delegate { content.Size = new Size(viewport.ClientSize.Width, Math.Max(852, viewport.ClientSize.Height)); };
        content.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        foreach (int height in new int[] { 64, 242, 40, 176, 82, 82 }) content.RowStyles.Add(new RowStyle(SizeType.Absolute, height));
        content.RowStyles.Add(new RowStyle(SizeType.Percent, 100));

        var heading = new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty }; content.Controls.Add(heading, 0, 0);
        LabelAt(heading, "작업 공간", 0, 0, 220, 31, 19, Ink, true);
        LabelAt(heading, "문서 작업을 시작하는 가장 가까운 곳", 1, 36, 430, 22, 9, Muted, false);
        var badge = new RoundedSurface { Size = new Size(114, 28), Fill = Color.FromArgb(236, 253, 245), Border = Color.FromArgb(209, 250, 229), Radius = 14, Anchor = AnchorStyles.Top | AnchorStyles.Right };
        heading.Controls.Add(badge); heading.Resize += delegate { badge.Location = new Point(heading.Width - 114, 8); };
        LabelAt(badge, "●  LOCAL ONLY", 13, 6, 101, 18, 8, Color.FromArgb(5, 150, 105), true);

        var hero = new RoundedSurface { Dock = DockStyle.Fill, Margin = new Padding(0, 8, 0, 0), Fill = Color.White, Border = Color.FromArgb(226, 232, 240), Radius = 18 }; content.Controls.Add(hero, 0, 1);
        state.SetBounds(26, 21, 510, 23); state.Font = new Font(Font.FontFamily, 9, FontStyle.Bold); state.ForeColor = Accent; state.BackColor = Color.White; state.Text = "●  준비됨 · 로컬 작업 공간"; hero.Controls.Add(state);
        LabelAt(hero, "WebDAV 작업 공간을 시작하세요", 24, 56, 565, 43, 20, Ink, true);
        LabelAt(hero, "WebDAV 폴더 트리와 문서 편집기를 함께 엽니다.", 27, 106, 530, 25, 10, Muted, false);
        ButtonAt(hero, "WebDAV 시작하기", "서버 시작 + 앱 열기", 27, 137, 180, 43, StartServer, true);
        ButtonAt(hero, "브라우저 열기", "브라우저 열기", 219, 137, 128, 43, delegate { if (!ready) throw new Exception("먼저 WebDAV를 시작하세요."); Open(Program.Url); }, false);
        ButtonAt(hero, "서버 중지", "서버 중지", 359, 137, 102, 43, StopServer, false);
        ButtonAt(hero, "배포 사이트 열기  ↗", "배포 사이트 열기", 27, 184, 180, 35, OpenPublishedSite, false);
        backgroundToggle.SetBounds(219, 191, 500, 27);
        backgroundToggle.Text = "창을 닫아도 시스템 트레이에서 백그라운드 실행";
        backgroundToggle.AccessibleName = backgroundToggle.Text;
        backgroundToggle.BackColor = Color.White; backgroundToggle.ForeColor = Ink;
        hero.Controls.Add(backgroundToggle);
        var art = new DocumentArt { Size = new Size(170, 138), Anchor = AnchorStyles.Top | AnchorStyles.Right, BackColor = Color.White };
        hero.Controls.Add(art); hero.Resize += delegate { art.Location = new Point(hero.Width - 186, 28); };

        var integrationTitle = new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty }; content.Controls.Add(integrationTitle, 0, 2);
        LabelAt(integrationTitle, "더 빠르게 접근하기", 0, 15, 400, 25, 11, Ink, true);
        var cards = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 3, RowCount = 1, Margin = Padding.Empty };
        for (int i = 0; i < 3; i++) cards.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 33.333F)); content.Controls.Add(cards, 0, 3);
        AddIntegration(cards, 0, "시작 메뉴", "Windows 시작 메뉴에서\nWebDAV를 바로 실행하세요.", "start", delegate { Shortcut(true); Note("시작 메뉴의 모든 앱에 등록했습니다."); }, delegate { Shortcut(false); Note("시작 메뉴 등록을 해제했습니다."); });
        AddIntegration(cards, 1, "우클릭 메뉴", "폴더나 바탕 화면에서\n오른쪽 클릭으로 실행하세요.", "context", delegate { RegisterContextMenu(true); Note("폴더·바탕 화면 우클릭 메뉴에 등록했습니다. Windows 11에서는 '더 많은 옵션 표시'를 확인하세요."); }, delegate { RegisterContextMenu(false); Note("우클릭 메뉴 등록을 해제했습니다."); });
        AddIntegration(cards, 2, "작업 표시줄", "자주 쓰는 작업 공간을\n작업 표시줄에 고정하세요.", "pin", delegate { Note("작업 표시줄의 이 실행 앱 아이콘을 오른쪽 클릭 → '작업 표시줄에 고정'을 선택하세요. 고정 해제도 같은 메뉴에서 할 수 있습니다."); Activate(); }, null);

        var loginCard = new RoundedSurface { Dock = DockStyle.Fill, Margin = new Padding(0, 12, 0, 0), Fill = Color.White, Border = Color.FromArgb(226, 232, 240), Radius = 12 }; content.Controls.Add(loginCard, 0, 4);
        LabelAt(loginCard, "WebDAV 접속 정보", 17, 11, 460, 21, 9, Ink, true);
        loginSummary.SetBounds(17, 35, 510, 22); loginSummary.AutoEllipsis = true; loginSummary.ForeColor = Muted; loginSummary.BackColor = Color.White; loginCard.Controls.Add(loginSummary); UpdateLoginSummary();
        var loginButton = ButtonAt(loginCard, "접속 정보 설정", "접속 정보 설정", 0, 17, 136, 35, EditLocalLogin, false);
        loginCard.Resize += delegate { loginButton.Left = loginCard.Width - 153; loginSummary.Width = Math.Max(100, loginCard.Width - 188); };

        var project = new RoundedSurface { Dock = DockStyle.Fill, Margin = new Padding(0, 10, 0, 8), Fill = Color.White, Border = Color.FromArgb(226, 232, 240), Radius = 12 }; content.Controls.Add(project, 0, 5);
        LabelAt(project, "프로젝트 폴더", 17, 11, 460, 21, 9, Ink, true);
        location.SetBounds(17, 34, 520, 22); location.Text = root; location.AutoEllipsis = true; location.ForeColor = Muted; location.Anchor = AnchorStyles.Left | AnchorStyles.Right | AnchorStyles.Top; project.Controls.Add(location);
        var browse = ButtonAt(project, "폴더 변경", "프로젝트 폴더 선택", 0, 15, 100, 35, SelectRoot, false);
        browse.Anchor = AnchorStyles.Right | AnchorStyles.Top;
        project.Resize += delegate { browse.Left = project.Width - 117; location.Width = Math.Max(100, project.Width - 155); };

        var terminal = new RoundedSurface { Dock = DockStyle.Fill, Margin = new Padding(0, 2, 0, 0), Fill = Color.FromArgb(15, 23, 42), Border = Color.FromArgb(30, 41, 59), Radius = 12 }; content.Controls.Add(terminal, 0, 6);
        LabelAt(terminal, "실행 로그", 18, 13, 220, 24, 9, Color.FromArgb(203, 213, 225), true);
        var endpoint = LabelAt(terminal, "127.0.0.1:5173", 0, 15, 170, 22, 9, Color.FromArgb(100, 116, 139), false);
        endpoint.TextAlign = ContentAlignment.TopRight; endpoint.Anchor = AnchorStyles.Right | AnchorStyles.Top;
        log.Multiline = true; log.ReadOnly = true; log.BorderStyle = BorderStyle.None; log.ScrollBars = RichTextBoxScrollBars.Vertical;
        log.Font = new Font("Consolas", 9); log.BackColor = terminal.Fill; log.ForeColor = Color.FromArgb(148, 163, 184);
        log.Text = "서버가 대기 중입니다. 시작하면 실행 기록이 여기에 표시됩니다.\r\n백그라운드 실행이 켜져 있으면 창을 닫아도 서버가 유지됩니다. 완전 종료는 트레이 메뉴를 사용하세요."; log.AccessibleName = "서버 실행 로그";
        log.SetBounds(18, 45, 600, 100); log.Anchor = AnchorStyles.Left | AnchorStyles.Right | AnchorStyles.Top | AnchorStyles.Bottom; terminal.Controls.Add(log);
        terminal.Resize += delegate { endpoint.Left = terminal.Width - 190; log.Size = new Size(Math.Max(100, terminal.Width - 36), Math.Max(30, terminal.Height - 60)); };
        // These controls are positioned from their final card bounds. Initial
        // WinForms anchor distances are based on the pre-layout default size.
        foreach (Control control in new Control[] { badge, art, browse, location, endpoint, log }) control.Anchor = AnchorStyles.Left | AnchorStyles.Top;
        Shown += delegate {
            content.Size = new Size(viewport.ClientSize.Width, Math.Max(852, viewport.ClientSize.Height));
            content.PerformLayout();
            loginButton.Left = loginCard.Width - 153;
            loginSummary.Width = Math.Max(100, loginCard.Width - 188);
            badge.Location = new Point(heading.Width - 114, 8);
            art.Location = new Point(hero.Width - 186, 28);
            browse.Left = project.Width - 117;
            location.Width = Math.Max(100, project.Width - 155);
            endpoint.Left = terminal.Width - 190;
            log.Size = new Size(Math.Max(100, terminal.Width - 36), Math.Max(30, terminal.Height - 60));
        };
    }
    Label LabelAt(Control parent, string text, int x, int y, int width, int height, float size, Color color, bool bold)
    {
        var label = new Label { Text = text, Location = new Point(x, y), Size = new Size(width, height), Font = new Font("Malgun Gothic", size, bold ? FontStyle.Bold : FontStyle.Regular), ForeColor = color, BackColor = Color.Transparent };
        parent.Controls.Add(label); return label;
    }
    ModernButton ButtonAt(Control parent, string text, string accessible, int x, int y, int width, int height, Action action, bool primary)
    {
        var button = new ModernButton { Text = text, AccessibleName = accessible, Location = new Point(x, y), Size = new Size(width, height), Primary = primary, Font = new Font("Malgun Gothic", 9, primary ? FontStyle.Bold : FontStyle.Regular) };
        button.Click += delegate { Safe(action); }; parent.Controls.Add(button); return button;
    }
    void AddIntegration(TableLayoutPanel grid, int column, string title, string description, string symbol, Action install, Action uninstall)
    {
        var card = new RoundedSurface { Dock = DockStyle.Fill, Margin = new Padding(column == 0 ? 0 : 7, 7, column == 2 ? 0 : 7, 0), Fill = Color.White, Border = Color.FromArgb(226, 232, 240), Radius = 14 }; grid.Controls.Add(card, column, 0);
        card.Controls.Add(new LineIcon { Kind = symbol, Location = new Point(18, 18), Size = new Size(31, 31), BackColor = Color.White });
        LabelAt(card, title, 59, 21, 175, 27, 12, Ink, true);
        LabelAt(card, description, 18, 64, 230, 47, 9, Muted, false);
        var register = ButtonAt(card, uninstall == null ? "고정 방법 보기  ↗" : "등록하기", title + (uninstall == null ? " 등록 안내" : " 등록"), 18, 115, uninstall == null ? 160 : 100, 35, install, false);
        if (uninstall != null) { var remove = ButtonAt(card, "해제", title + " 등록 해제", 126, 115, 70, 35, uninstall, false); remove.Quiet = true; }
    }
}

internal static class Shapes
{
    internal static GraphicsPath Round(RectangleF r, float radius)
    {
        var p = new GraphicsPath(); float d = Math.Min(radius * 2, Math.Min(r.Width, r.Height));
        p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
        p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90); p.CloseFigure(); return p;
    }
}
internal class RoundedSurface : Panel
{
    internal Color Fill = Color.White, Border = Color.FromArgb(226, 232, 240);
    internal int Radius = 14;
    public RoundedSurface() { DoubleBuffered = true; BackColor = Color.Transparent; }
    protected override void OnPaint(PaintEventArgs e) {
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        using (var path = Shapes.Round(new RectangleF(.5F, .5F, Width - 1, Height - 1), Radius))
        using (var brush = new SolidBrush(Fill)) using (var pen = new Pen(Border)) { e.Graphics.FillPath(brush, path); e.Graphics.DrawPath(pen, path); }
        base.OnPaint(e);
    }
}
internal sealed class ModernButton : Button
{
    internal bool Primary, Quiet;
    bool hover, down;
    public ModernButton() { FlatStyle = FlatStyle.Flat; FlatAppearance.BorderSize = 0; Cursor = Cursors.Hand; SetStyle(ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.AllPaintingInWmPaint, true); }
    protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
    protected override void OnMouseLeave(EventArgs e) { hover = false; down = false; Invalidate(); base.OnMouseLeave(e); }
    protected override void OnMouseDown(MouseEventArgs e) { down = true; Invalidate(); base.OnMouseDown(e); }
    protected override void OnMouseUp(MouseEventArgs e) { down = false; Invalidate(); base.OnMouseUp(e); }
    protected override void OnGotFocus(EventArgs e) { Invalidate(); base.OnGotFocus(e); }
    protected override void OnLostFocus(EventArgs e) { Invalidate(); base.OnLostFocus(e); }
    protected override void OnPaint(PaintEventArgs e) {
        var g = e.Graphics; var surface = Parent as RoundedSurface; g.Clear(surface != null ? surface.Fill : Parent.BackColor); g.SmoothingMode = SmoothingMode.AntiAlias;
        Color bg = Primary ? (down ? Color.FromArgb(55, 48, 163) : hover ? Color.FromArgb(67, 56, 202) : Color.FromArgb(79, 70, 229)) : (hover ? Color.FromArgb(238, 242, 255) : Color.White);
        if (Quiet && !hover) bg = Color.White;
        using (var path = Shapes.Round(new RectangleF(1, 1, Width - 3, Height - 3), 9))
        using (var fill = new SolidBrush(bg)) using (var border = new Pen(Primary || Quiet ? bg : Color.FromArgb(226, 232, 240))) { g.FillPath(fill, path); g.DrawPath(border, path); }
        TextRenderer.DrawText(g, Text, Font, ClientRectangle, Primary ? Color.White : Quiet ? Color.FromArgb(100, 116, 139) : Color.FromArgb(51, 65, 85), TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine);
        if (Focused && ShowFocusCues) using (var p = new Pen(Color.FromArgb(165, 180, 252))) using (var path = Shapes.Round(new RectangleF(3, 3, Width - 7, Height - 7), 7)) { p.DashStyle = DashStyle.Dot; g.DrawPath(p, path); }
    }
}
internal sealed class BrandMark : Control
{
    public BrandMark() { SetStyle(ControlStyles.SupportsTransparentBackColor | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true); }
    protected override void OnPaint(PaintEventArgs e) {
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        using (var b = new SolidBrush(Color.FromArgb(99, 102, 241))) using (var path = Shapes.Round(new RectangleF(0, 0, Width - 1, Height - 1), 10)) e.Graphics.FillPath(b, path);
        using (var pen = new Pen(Color.White, 2.8F)) { pen.StartCap = pen.EndCap = LineCap.Round; e.Graphics.DrawLines(pen, new PointF[] { new PointF(8, 12), new PointF(13, 27), new PointF(19, 17), new PointF(25, 27), new PointF(30, 12) }); }
    }
}
internal sealed class LineIcon : Control
{
    internal string Kind;
    protected override void OnPaint(PaintEventArgs e) {
        var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias;
        using (var bg = new SolidBrush(Color.FromArgb(238, 242, 255))) using (var path = Shapes.Round(new RectangleF(0, 0, 30, 30), 8)) g.FillPath(bg, path);
        using (var p = new Pen(Color.FromArgb(99, 102, 241), 1.5F)) {
            if (Kind == "start") { g.DrawRectangle(p, 8, 8, 6, 6); g.DrawRectangle(p, 18, 8, 6, 6); g.DrawRectangle(p, 8, 18, 6, 6); g.DrawRectangle(p, 18, 18, 6, 6); }
            else if (Kind == "context") { g.DrawLines(p, new Point[] { new Point(10, 7), new Point(10, 23), new Point(14, 19), new Point(18, 25), new Point(21, 23), new Point(17, 17), new Point(23, 17), new Point(10, 7) }); }
            else { g.DrawRectangle(p, 7, 9, 18, 15); g.DrawLine(p, 7, 19, 25, 19); g.DrawLine(p, 11, 22, 15, 22); g.DrawLine(p, 18, 22, 22, 22); }
        }
    }
}
internal sealed class DocumentArt : Control
{
    protected override void OnPaint(PaintEventArgs e) {
        var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias;
        using (var b = new SolidBrush(Color.FromArgb(245, 243, 255))) g.FillEllipse(b, 4, 4, 146, 127);
        using (var path = Shapes.Round(new RectangleF(47, 14, 83, 106), 9)) using (var b = new SolidBrush(Color.FromArgb(224, 231, 255))) g.FillPath(b, path);
        using (var path = Shapes.Round(new RectangleF(32, 24, 83, 106), 9)) using (var b = new SolidBrush(Color.White)) using (var p = new Pen(Color.FromArgb(199, 210, 254))) { g.FillPath(b, path); g.DrawPath(p, path); }
        using (var p = new Pen(Color.FromArgb(165, 180, 252), 4)) { p.StartCap = p.EndCap = LineCap.Round; g.DrawLine(p, 48, 48, 83, 48); g.DrawLine(p, 48, 62, 98, 62); g.DrawLine(p, 48, 76, 91, 76); }
        using (var b = new SolidBrush(Color.FromArgb(99, 102, 241))) g.FillEllipse(b, 95, 88, 37, 37);
        using (var p = new Pen(Color.White, 2.5F)) { p.StartCap = p.EndCap = LineCap.Round; g.DrawLines(p, new Point[] { new Point(105, 107), new Point(112, 113), new Point(123, 101) }); }
    }
}
