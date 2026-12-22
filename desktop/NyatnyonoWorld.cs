// The village in a window of its own. WebView2, which comes with Windows 10 and 11, draws
// the web edition; pages, pictures and models travel inside this one file.
//
// The same file is the installer. Started from anywhere else it offers to install itself for
// this user, which needs no administrator:
//   --main     play without installing
//   --pasang   install without asking (--tanpa-ikon: no icon on the desktop)
//   --hapus    remove the game (--diam: without asking, saved games stay)
//
// Built by the C# 5 compiler that every Windows carries. See build-pc.mjs.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Nyatnyono World")]
[assembly: AssemblyProduct("Nyatnyono World")]
[assembly: AssemblyDescription("Jelajahi Desa Nyatnyono, Ungaran Barat")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace NyatnyonoWorld {

static class Program {
 public const string Name = "Nyatnyono World";
 public static readonly Color Village = Color.FromArgb(0x13, 0x4b, 0x3b);
 public static Icon Badge { get { return new Icon(Assembly.GetExecutingAssembly().GetManifestResourceStream("nyatnyono.ico")); } }

 [STAThread]
 static void Main(string[] args) {
  Application.EnableVisualStyles();
  Application.SetCompatibleTextRenderingDefault(false);
  try {
   if (args.Contains("--hapus")) Setup.Remove(args.Contains("--diam"));
   else if (args.Contains("--pasang")) Setup.Install(!args.Contains("--tanpa-ikon"));
   else if (args.Contains("--main") || Setup.IsInstalledCopy) Play();
   else {
    var setup = new SetupWindow();
    Application.Run(setup);
    if (setup.PlayNow) Play();
   }
  } catch (Exception error) {
   MessageBox.Show(error.Message, Name, MessageBoxButtons.OK, MessageBoxIcon.Warning);
  }
 }

 public static void Play() {
  bool first;
  using (var only = new Mutex(true, "NyatnyonoWorld", out first)) {
   if (first) Application.Run(new GameWindow());
   else {
    // Already open: bring that window to the front.
    IntPtr window = FindWindow(null, Name);
    if (window == IntPtr.Zero) return;
    if (IsIconic(window)) ShowWindow(window, 9);
    SetForegroundWindow(window);
   }
   GC.KeepAlive(only);
  }
 }

 [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string type, string title);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr window);
 [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window, int how);
 [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
}

// ------------------------------------------------------------------ the game

sealed class GameWindow : Form {
 readonly Engine engine;
 bool full, saved;
 FormWindowState before = FormWindowState.Maximized;

 public GameWindow() {
  Text = Program.Name;
  Icon = Program.Badge;
  BackColor = Program.Village;
  StartPosition = FormStartPosition.CenterScreen;
  ClientSize = new Size(1280, 720);
  MinimumSize = new Size(640, 400);
  WindowState = FormWindowState.Maximized;
  engine = new Engine(this);
 }

 protected override void OnShown(EventArgs e) {
  base.OnShown(e);
  if (engine.Start()) return;
  var answer = MessageBox.Show(this, "Game ini digambar oleh Microsoft Edge WebView2, dan komponen itu belum ada di komputer ini. Buka halaman unduhan resminya?",
   Program.Name, MessageBoxButtons.YesNo, MessageBoxIcon.Information);
  if (answer == DialogResult.Yes) Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
  saved = true;
  Close();
 }

 protected override void WndProc(ref Message message) {
  base.WndProc(ref message);
  if (message.Msg != 5 || engine == null) return;
  // WM_SIZE carries the new size, which ClientRectangle does not know yet. A minimised window
  // reports 1: out of sight the game saves, falls silent and stops drawing.
  long size = message.LParam.ToInt64();
  engine.Fit(new Rectangle(0, 0, (int)(size & 0xffff), (int)(size >> 16 & 0xffff)), message.WParam != (IntPtr)1);
 }

 protected override void OnMove(EventArgs e) {
  base.OnMove(e);
  if (engine != null) engine.Moved();
 }

 protected override void OnActivated(EventArgs e) {
  base.OnActivated(e);
  engine.Focus();
 }

 public bool Full {
  get { return full; }
  set {
   if (full == value) return;
   full = value;
   if (full) {
    before = WindowState;
    // Only a window that is maximised without a border also covers the taskbar.
    FormBorderStyle = FormBorderStyle.None;
    WindowState = FormWindowState.Normal;
    WindowState = FormWindowState.Maximized;
   } else {
    FormBorderStyle = FormBorderStyle.Sizable;
    WindowState = before;
   }
  }
 }

 protected override void OnFormClosing(FormClosingEventArgs e) {
  base.OnFormClosing(e);
  if (saved || !engine.Ready || e.CloseReason == CloseReason.WindowsShutDown) return;
  // Let the page write the saved game first, but never hang on it.
  e.Cancel = true;
  Hide();
  var limit = new System.Windows.Forms.Timer { Interval = 1500 };
  Action leave = () => {
   if (saved) return;
   saved = true;
   limit.Stop();
   Close();
  };
  limit.Tick += (sender, tick) => leave();
  limit.Start();
  engine.Save(() => BeginInvoke(leave));
 }

 protected override void OnFormClosed(FormClosedEventArgs e) {
  engine.Close();
  base.OnFormClosed(e);
 }
}

/// <summary>WebView2 for this window, and the files it asks for.</summary>
sealed class Engine : IEnvironmentReady, IControllerReady, IResourceHandler, INewWindowHandler, IMessageHandler, IFullScreenHandler, IKeyHandler, IFailureHandler {
 // Never leaves this computer: every request for it is answered from inside this file.
 const string Origin = "https://nyatnyono.world.invalid";
 static readonly Assembly Me = Assembly.GetExecutingAssembly();
 static readonly HashSet<string> Files = new HashSet<string>(Me.GetManifestResourceNames());

 readonly GameWindow window;
 IEnvironment environment;
 IController controller;
 ICore core;

 public Engine(GameWindow window) { this.window = window; }
 public bool Ready { get { return core != null; } }

 /// <summary>False when this computer has no WebView2.</summary>
 public bool Start() {
  string library = Library();
  if (library == null) return false;
  IntPtr module = LoadLibraryEx(library, IntPtr.Zero, 8);
  IntPtr entry = module == IntPtr.Zero ? IntPtr.Zero : GetProcAddress(module, "CreateWebViewEnvironmentWithOptionsInternal");
  if (entry == IntPtr.Zero) return false;
  // The colour behind the page, so the window never flashes white.
  Environment.SetEnvironmentVariable("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "0xFF134B3B");
  var create = (Create)Marshal.GetDelegateForFunctionPointer(entry, typeof(Create));
  Marshal.ThrowExceptionForHR(create(true, 0, Setup.Saves, IntPtr.Zero, this));
  return true;
 }

 // Edge's updater notes where the current version lives.
 static string Library() {
  const string note = @"SOFTWARE\Microsoft\EdgeUpdate\ClientState\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
  string cpu = Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") == "ARM64" ? "arm64" : IntPtr.Size == 8 ? "x64" : "x86";
  foreach (var hive in new[] { RegistryHive.LocalMachine, RegistryHive.CurrentUser })
   using (var root = RegistryKey.OpenBaseKey(hive, RegistryView.Registry32))
   using (var key = root.OpenSubKey(note)) {
    var folder = key == null ? null : key.GetValue("EBWebView") as string;
    if (folder == null) continue;
    string file = Path.Combine(folder, "EBWebView", cpu, "EmbeddedBrowserWebView.dll");
    if (File.Exists(file)) return file;
   }
  return null;
 }

 public void Invoke(int error, IEnvironment made) {
  if (Failed(error)) return;
  environment = made;
  environment.CreateController(window.Handle, this);
 }

 public void Invoke(int error, IController made) {
  if (Failed(error)) return;
  controller = made;
  core = controller.Core();
  var settings = (ISettings)core.Settings();
  settings.SetStatusBar(0);
  settings.SetContextMenus(0);
  settings.SetZoomControl(0);
  settings.SetBrowserKeys(0);
  if (!Debugger.IsAttached) settings.SetDevTools(0);
  core.AddResourceHandler(this);
  core.AddResourceFilter(Origin + "/*", 0);
  core.AddNewWindowHandler(this);
  core.AddMessageHandler(this);
  core.AddFullScreenHandler(this);
  core.AddFailureHandler(this);
  controller.AddKeyHandler(this);
  // The pause menu offers a way out when it finds this.
  core.AddStartScript("window.NyatnyonoApp={keluar:function(){chrome.webview.postMessage('keluar')}}",
   new Answer(() => core.Navigate(Origin + "/")));
  Fit(window.ClientRectangle, true);
  Focus();
 }

 bool Failed(int error) {
  if (error >= 0) return false;
  MessageBox.Show(window, "Mesin game tidak bisa dibuka (0x" + error.ToString("X8") + "). Mulai ulang komputer, lalu coba lagi.", Program.Name, MessageBoxButtons.OK, MessageBoxIcon.Warning);
  window.Close();
  return true;
 }

 /// <summary>Every page, picture and model comes from inside this file.</summary>
 public void Invoke(ICore sender, IResourceArgs args) {
  string name = new Uri(args.Request().Uri()).AbsolutePath.TrimStart('/');
  if (name == "") name = "index.html";
  // Addresses carry no extension: /peta is peta.html.
  if (name.IndexOf('.') < 0) name += ".html";
  if (!Files.Contains(name)) {
   args.SetResponse(environment.CreateResponse(null, 404, "Not Found", ""));
   return;
  }
  using (var data = (UnmanagedMemoryStream)Me.GetManifestResourceStream(name)) {
   IStream copy;
   unsafe { copy = SHCreateMemStream((IntPtr)data.PositionPointer, (uint)data.Length); }
   args.SetResponse(environment.CreateResponse(copy, 200, "OK", "Content-Type: " + Type(name)));
   Marshal.ReleaseComObject(copy);
  }
 }

 static string Type(string name) {
  switch (Path.GetExtension(name)) {
   case ".html": return "text/html; charset=utf-8";
   case ".js": return "text/javascript; charset=utf-8";
   case ".jpg": return "image/jpeg";
   case ".png": return "image/png";
   case ".svg": return "image/svg+xml";
   case ".woff2": return "font/woff2";
   case ".glb": return "model/gltf-binary";
   case ".txt": return "text/plain; charset=utf-8";
   default: return "application/octet-stream";
  }
 }

 // Street View and the map credits open in the player's own browser.
 public void Invoke(ICore sender, INewWindowArgs args) {
  args.SetHandled(1);
  Uri address;
  if (Uri.TryCreate(args.Uri(), UriKind.Absolute, out address) && (address.Scheme == "https" || address.Scheme == "http"))
   Process.Start(address.AbsoluteUri);
 }

 public void Invoke(ICore sender, IMessageArgs args) {
  if (args.Json() == "\"keluar\"") window.BeginInvoke(new Action(window.Close));
 }

 public void Invoke(ICore sender, IntPtr nothing) {
  window.Full = core.HasFullScreen() != 0;
 }

 // F11 and Alt+Enter, as in other games.
 public void Invoke(IController sender, IKeyArgs args) {
  int kind = args.Kind();
  uint key = args.Key();
  if (key == 0x7a && kind == 0 || key == 0x0d && kind == 2) {
   args.SetHandled(1);
   window.BeginInvoke(new Action(() => window.Full = !window.Full));
  }
 }

 public void Invoke(ICore sender, IFailureArgs args) {
  // The page itself went down. Open it again: the game continues from its last save.
  if (args.Kind() == 1) core.Reload();
 }

 public void Fit(Rectangle area, bool visible) {
  if (controller == null) return;
  if (visible) controller.SetBounds(new Rect { Left = area.Left, Top = area.Top, Right = area.Right, Bottom = area.Bottom });
  controller.SetVisible(visible ? 1 : 0);
 }

 public void Moved() { if (controller != null) controller.Moved(); }
 public void Focus() { if (controller != null) controller.MoveFocus(0); }

 public void Save(Action done) {
  core.Run("dispatchEvent(new Event('pagehide'))", new Answer(done));
 }

 public void Close() {
  if (controller != null) controller.Close();
  controller = null;
  core = null;
 }

 sealed class Answer : IScriptDone, IStartScriptDone {
  readonly Action done;
  public Answer(Action done) { this.done = done; }
  public void Invoke(int error, string json) { done(); }
 }

 [UnmanagedFunctionPointer(CallingConvention.StdCall, CharSet = CharSet.Unicode)]
 delegate int Create([MarshalAs(UnmanagedType.I1)] bool share, int kind, string saves, IntPtr options, IEnvironmentReady done);
 [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr LoadLibraryEx(string file, IntPtr none, uint how);
 [DllImport("kernel32.dll", CharSet = CharSet.Ansi)] static extern IntPtr GetProcAddress(IntPtr module, string name);
 [DllImport("shlwapi.dll")] static extern IStream SHCreateMemStream(IntPtr data, uint length);
}

// ------------------------------------------------------- installing and removing

static class Setup {
 static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
 static readonly string Home = Path.Combine(Local, "Programs", Program.Name);
 public static readonly string Copy = Path.Combine(Home, Program.Name + ".exe");
 // Saved games live apart from the program, so updating or removing it keeps them.
 public static readonly string Saves = Path.Combine(Local, Program.Name);
 const string Entry = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\" + Program.Name;

 static string Me { get { return Application.ExecutablePath; } }
 public static bool IsInstalledCopy { get { return string.Equals(Path.GetFullPath(Me), Copy, StringComparison.OrdinalIgnoreCase); } }
 public static bool Exists { get { return File.Exists(Copy); } }
 static string Link(Environment.SpecialFolder folder) { return Path.Combine(Environment.GetFolderPath(folder), Program.Name + ".lnk"); }

 public static void Install(bool icon) {
  Directory.CreateDirectory(Home);
  try {
   File.WriteAllBytes(Copy, File.ReadAllBytes(Me));
  } catch (IOException) {
   throw new Exception("Nyatnyono World sedang terbuka. Tutup dulu, lalu coba lagi.");
  }
  Shortcut(Link(Environment.SpecialFolder.Programs));
  if (icon) Shortcut(Link(Environment.SpecialFolder.DesktopDirectory));
  using (var key = Registry.CurrentUser.CreateSubKey(Entry)) {
   key.SetValue("DisplayName", Program.Name);
   key.SetValue("DisplayVersion", Application.ProductVersion);
   key.SetValue("DisplayIcon", Copy);
   key.SetValue("Publisher", Program.Name);
   key.SetValue("InstallLocation", Home);
   key.SetValue("UninstallString", "\"" + Copy + "\" --hapus");
   key.SetValue("QuietUninstallString", "\"" + Copy + "\" --hapus --diam");
   key.SetValue("EstimatedSize", (int)(new FileInfo(Copy).Length / 1024), RegistryValueKind.DWord);
   key.SetValue("NoModify", 1, RegistryValueKind.DWord);
   key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
  }
 }

 public static void Remove(bool quiet) {
  if (!Exists) return;
  bool saves = false;
  if (!quiet) {
   if (MessageBox.Show("Hapus Nyatnyono World dari komputer ini?", Program.Name, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
   saves = Directory.Exists(Saves) && MessageBox.Show("Hapus juga permainan yang tersimpan? Pilih Tidak kalau suatu saat ingin melanjutkannya.",
    Program.Name, MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) == DialogResult.Yes;
  }
  foreach (var folder in new[] { Environment.SpecialFolder.Programs, Environment.SpecialFolder.DesktopDirectory })
   if (File.Exists(Link(folder))) File.Delete(Link(folder));
  Registry.CurrentUser.DeleteSubKeyTree(Entry, false);
  if (saves) Directory.Delete(Saves, true);
  if (!IsInstalledCopy) File.Delete(Copy);
  else
   // A running program cannot delete itself. This waits a moment, then removes this
   // one file and its folder, if nothing else is in there.
   Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del \"" + Copy + "\" & rmdir \"" + Home + "\"") {
    CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath()
   });
  if (!quiet) MessageBox.Show("Nyatnyono World sudah dihapus.", Program.Name, MessageBoxButtons.OK, MessageBoxIcon.Information);
 }

 static void Shortcut(string file) {
  dynamic shell = Activator.CreateInstance(System.Type.GetTypeFromProgID("WScript.Shell", true));
  dynamic link = shell.CreateShortcut(file);
  link.TargetPath = Copy;
  link.WorkingDirectory = Home;
  link.IconLocation = Copy + ",0";
  link.Description = "Jelajahi Desa Nyatnyono";
  link.Save();
 }
}

sealed class SetupWindow : Form {
 readonly CheckBox icon;
 readonly Label text;
 public bool PlayNow { get; private set; }

 public SetupWindow() {
  Text = Program.Name;
  Icon = Program.Badge;
  BackColor = Program.Village;
  ForeColor = Color.FromArgb(0xff, 0xfb, 0xee);
  Font = new Font("Segoe UI", 10f);
  AutoScaleDimensions = new SizeF(96f, 96f);
  AutoScaleMode = AutoScaleMode.Dpi;
  FormBorderStyle = FormBorderStyle.FixedDialog;
  MaximizeBox = MinimizeBox = false;
  StartPosition = FormStartPosition.CenterScreen;
  ClientSize = new Size(440, 330);

  var logo = new PictureBox { Bounds = new Rectangle(90, 22, 260, 124), SizeMode = PictureBoxSizeMode.Zoom };
  string picture = Assembly.GetExecutingAssembly().GetManifestResourceNames().First(name => name.StartsWith("assets/logo-"));
  using (var data = Assembly.GetExecutingAssembly().GetManifestResourceStream(picture)) logo.Image = new Bitmap(data);
  text = new Label {
   Bounds = new Rectangle(30, 154, 380, 46), TextAlign = ContentAlignment.MiddleCenter,
   Text = Setup.Exists ? "Nyatnyono World sudah ada di komputer ini.\nPerbarui dengan versi ini?" : "Pasang game ini supaya bisa dibuka\ndari desktop dan menu Start."
  };
  icon = new CheckBox { Text = "Buat ikon di desktop", Checked = true, AutoSize = true, Location = new Point(146, 206) };
  var install = Choice(Setup.Exists ? "Perbarui" : "Pasang", 34, Color.FromArgb(0xff, 0xdb, 0x37), Color.FromArgb(0x10, 0x3c, 0x30));
  var play = Choice("Main tanpa memasang", 224, Color.FromArgb(0x1d, 0x61, 0x4e), ForeColor);
  install.Click += (sender, e) => Install();
  play.Click += (sender, e) => { PlayNow = true; Close(); };
  AcceptButton = install;
  Controls.AddRange(new Control[] { logo, text, icon, install, play });
 }

 static Button Choice(string title, int left, Color back, Color fore) {
  var button = new Button { Text = title, Bounds = new Rectangle(left, 254, 182, 46), BackColor = back, ForeColor = fore, FlatStyle = FlatStyle.Flat, Cursor = Cursors.Hand };
  button.FlatAppearance.BorderSize = 0;
  return button;
 }

 void Install() {
  Cursor = Cursors.WaitCursor;
  try {
   Setup.Install(icon.Checked);
  } catch (Exception error) {
   text.Text = error.Message;
   return;
  } finally {
   Cursor = Cursors.Default;
  }
  Hide();
  Process.Start(Setup.Copy);
  Close();
 }
}

// ---------------------------------------------------------------- WebView2
// The parts of its published interfaces that the game uses. Every method keeps its place in
// the list, because Windows finds them by position. The ones named _ are never called.

[StructLayout(LayoutKind.Sequential)] struct Rect { public int Left, Top, Right, Bottom; }

[ComImport, Guid("B96D755E-0319-4E92-A296-23436F46A1FC"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEnvironment {
 void CreateController(IntPtr parent, IControllerReady done);
 IResponse CreateResponse(IStream content, int status, [MarshalAs(UnmanagedType.LPWStr)] string reason, [MarshalAs(UnmanagedType.LPWStr)] string headers);
}

[ComImport, Guid("4D00C0D1-9434-4EB6-8078-8697A560334F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IController {
 void _01(); void SetVisible(int visible);
 void _02(); void SetBounds(Rect area);
 void _03(); void _04(); void _05(); void _06(); void _07();
 void MoveFocus(int reason);
 void _08(); void _09(); void _10(); void _11(); void _12(); void _13();
 long AddKeyHandler(IKeyHandler handler);
 void _14(); void _15(); void _16();
 void Moved();
 void Close();
 ICore Core();
}

[ComImport, Guid("76ECEACB-0462-4D94-AC83-423A6793775E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ICore {
 [return: MarshalAs(UnmanagedType.IUnknown)] object Settings();
 void _01();
 void Navigate([MarshalAs(UnmanagedType.LPWStr)] string address);
 void _02(); void _03(); void _04(); void _05(); void _06(); void _07(); void _08(); void _09(); void _10(); void _11();
 void _12(); void _13(); void _14(); void _15(); void _16(); void _17(); void _18(); void _19(); void _20();
 long AddFailureHandler(IFailureHandler handler);
 void _21();
 void AddStartScript([MarshalAs(UnmanagedType.LPWStr)] string code, IStartScriptDone done);
 void _22();
 void Run([MarshalAs(UnmanagedType.LPWStr)] string code, IScriptDone done);
 void _23();
 void Reload();
 void _24(); void _25();
 long AddMessageHandler(IMessageHandler handler);
 void _26(); void _27(); void _28(); void _29(); void _30(); void _31(); void _32(); void _33(); void _34();
 long AddNewWindowHandler(INewWindowHandler handler);
 void _35(); void _36(); void _37(); void _38(); void _39(); void _40(); void _41();
 long AddFullScreenHandler(IFullScreenHandler handler);
 void _42();
 int HasFullScreen();
 long AddResourceHandler(IResourceHandler handler);
 void _43();
 void AddResourceFilter([MarshalAs(UnmanagedType.LPWStr)] string address, int kind);
}

[ComImport, Guid("FDB5AB74-AF33-4854-84F0-0A631DEB5EBA"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ISettings {
 void _01(); void _02(); void _03(); void _04(); void _05(); void _06();
 void _07(); void SetStatusBar(int on);
 void _08(); void SetDevTools(int on);
 void _09(); void SetContextMenus(int on);
 void _10(); void _11();
 void _12(); void SetZoomControl(int on);
 void _13(); void _14();
 void _15(); void _16();
 void _17(); void SetBrowserKeys(int on);
}

[ComImport, Guid("AAFCC94F-FA27-48FD-97DF-830EF75AAEC9"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IResponse { }

[ComImport, Guid("97055CD4-512C-4264-8B5F-E3F446CEA6A5"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IRequest { [return: MarshalAs(UnmanagedType.LPWStr)] string Uri(); }

[ComImport, Guid("453E667F-12C7-49D4-BE6D-DDBE7956F57A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IResourceArgs { IRequest Request(); void _01(); void SetResponse(IResponse response); }

[ComImport, Guid("34ACB11C-FC37-4418-9132-F9C21D1EAFB9"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface INewWindowArgs { [return: MarshalAs(UnmanagedType.LPWStr)] string Uri(); void _01(); void _02(); void SetHandled(int handled); }

[ComImport, Guid("0F99A40C-E962-4207-9E92-E3D542EFF849"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMessageArgs { void _01(); [return: MarshalAs(UnmanagedType.LPWStr)] string Json(); }

[ComImport, Guid("9F760F8A-FB79-42BE-9990-7B56900FA9C7"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IKeyArgs { int Kind(); uint Key(); void _01(); void _02(); void _03(); void SetHandled(int handled); }

[ComImport, Guid("8155A9A4-1474-4A86-8CAE-151B0FA6B8CA"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IFailureArgs { int Kind(); }

[ComImport, Guid("4E8A3389-C9D8-4BD2-B6B5-124FEE6CC14D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEnvironmentReady { void Invoke(int error, IEnvironment made); }

[ComImport, Guid("6C4819F3-C9B7-4260-8127-C9F5BDE7F68C"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IControllerReady { void Invoke(int error, IController made); }

[ComImport, Guid("49511172-CC67-4BCA-9923-137112F4C4CC"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IScriptDone { void Invoke(int error, [MarshalAs(UnmanagedType.LPWStr)] string json); }

[ComImport, Guid("B99369F3-9B11-47B5-BC6F-8E7895FCEA17"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IStartScriptDone { void Invoke(int error, [MarshalAs(UnmanagedType.LPWStr)] string id); }

[ComImport, Guid("AB00B74C-15F1-4646-80E8-E76341D25D71"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IResourceHandler { void Invoke(ICore sender, IResourceArgs args); }

[ComImport, Guid("D4C185FE-C81C-4989-97AF-2D3FA7AB5651"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface INewWindowHandler { void Invoke(ICore sender, INewWindowArgs args); }

[ComImport, Guid("57213F19-00E6-49FA-8E07-898EA01ECBD2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMessageHandler { void Invoke(ICore sender, IMessageArgs args); }

[ComImport, Guid("E45D98B1-AFEF-45BE-8BAF-6C7728867F73"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IFullScreenHandler { void Invoke(ICore sender, IntPtr nothing); }

[ComImport, Guid("B29C7E28-FA79-41A8-8E44-65811C76DCB2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IKeyHandler { void Invoke(IController sender, IKeyArgs args); }

[ComImport, Guid("79E0AEA4-990B-42D9-AA1D-0FCC2E5BC7F1"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IFailureHandler { void Invoke(ICore sender, IFailureArgs args); }

}
