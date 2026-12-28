using System;
using System.IO;
using System.IO.Compression;
using System.Windows.Forms;
using System.Diagnostics;
using System.Reflection;
using System.Drawing;
class Setup{
 static string T(string zh,string en){return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName!="zh"?en:zh;}
 static string Unpack(string path){
  string dir=Path.GetFullPath(path);
  if(Directory.Exists(dir)||File.Exists(dir))throw new Exception(T("目标已存在，请选择新的目录。旧版本及用户文件将保留。","Destination exists. Choose a new folder to preserve existing versions and files."));
  string tmp=dir+".install-"+Guid.NewGuid().ToString("N");
  Directory.CreateDirectory(tmp);
  using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("portable.zip"))
  using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
   foreach(var item in zip.Entries){
    if(!item.FullName.StartsWith("Huhu-Live/"))throw new Exception(T("安装数据异常","Invalid installer data"));
    string file=Path.GetFullPath(Path.Combine(tmp,item.FullName.Substring("Huhu-Live/".Length)));
    if(!file.StartsWith(tmp+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new Exception(T("安装路径错误","Invalid installation path"));
    if(String.IsNullOrEmpty(item.Name))continue;
    Directory.CreateDirectory(Path.GetDirectoryName(file));item.ExtractToFile(file);
   }
  }
  if(!File.Exists(tmp+"/Huhu-Live.exe")||!File.Exists(tmp+"/pets/huhu/manifest.json"))throw new Exception(T("安装包不完整","Incomplete installer"));
  Directory.Move(tmp,dir);return dir+@"\Huhu-Live.exe";
 }
 [STAThread]static int Main(string[] args){
  if(args.Length==2&&args[0]=="--verify"){try{Unpack(args[1]);return 0;}catch{return 1;}}
  Application.EnableVisualStyles();
  var f=new Form{Text=T("Huhu-Live  /  安装","Huhu-Live  /  Setup"),ClientSize=new Size(540,248),Font=new Font("Microsoft YaHei UI",10),BackColor=Color.White,StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false};
  var title=new Label{Text=T("Huhu-Live   /   安装到本机","Huhu-Live   /   Local installation"),Left=24,Top=22,AutoSize=true,Font=new Font(f.Font.FontFamily,16,FontStyle.Bold)};
  var info=new Label{Text=T("包含默认伙伴呼呼与全套动作。请选择一个新的可写目录。","Includes Huhu and all actions. Choose a new writable folder."),Top=72,Left=24,AutoSize=true};
  var path=new TextBox{Text=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Huhu-Live"),Left=24,Top=107,Width=394};
  var browse=new Button{Text=T("浏览","Browse"),Left=425,Top=104,Width=88,Height=32};
  browse.Click+=(s,e)=>{using(var d=new FolderBrowserDialog()){if(d.ShowDialog()==DialogResult.OK)path.Text=Path.Combine(d.SelectedPath,"Huhu-Live");}};
  var shortcut=new CheckBox{Text=T("创建桌面快捷方式","Create a desktop shortcut"),Left=24,Top=157,AutoSize=true,Checked=true};
  var start=new Button{Text=T("安装并启动","Install and run"),Left=367,Top=177,Width=145,Height=44,BackColor=Color.Black,ForeColor=Color.White,FlatStyle=FlatStyle.Flat};
  start.Click+=(s,e)=>{
   start.Enabled=false;
   try{
    start.Text=T("正在安装…","Installing…");start.Refresh();
    var exe=Unpack(path.Text.Trim());
    if(shortcut.Checked)try{
     dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
     var name=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"Huhu-Live.lnk");
     if(!File.Exists(name)){dynamic link=shell.CreateShortcut(name);link.TargetPath=exe;link.WorkingDirectory=Path.GetDirectoryName(exe);link.Save();}
    }catch{MessageBox.Show(T("安装完成，但未能创建快捷方式。","Installed, but could not create a shortcut."));}
    Process.Start(exe);f.Close();
   }catch(Exception err){MessageBox.Show(err.Message);start.Text=T("安装并启动","Install and run");start.Enabled=true;}
  };
  f.Controls.AddRange(new Control[]{title,info,path,browse,shortcut,start});Application.Run(f);return 0;
 }
}
