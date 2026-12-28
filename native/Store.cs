using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.IO.Compression;
using System.Windows.Forms;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using J=System.Collections.Generic.Dictionary<string,object>;
class Store {
 static string T(string zh,string en){return Environment.GetEnvironmentVariable("HUHU_LANG")=="en"?en:zh;}
 static readonly UTF8Encoding utf=new UTF8Encoding(false);
 static readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=64000000,RecursionLimit=20};
 static string D(string s){Directory.CreateDirectory(s);return s;}
 static string S(J j,string k){return j.ContainsKey(k)?Convert.ToString(j[k]):"";}
 static void Check(bool b,string s){if(!b)throw new Exception(s);}
 static J Read(string f){Check(new FileInfo(f).Length<2000000,T("配置文件太大","Configuration too large"));return json.Deserialize<J>(File.ReadAllText(f));}
 static void Write(string file,byte[] b){
  string tmp=file+"."+Guid.NewGuid().ToString("N")+".tmp";File.WriteAllBytes(tmp,b);
  if(File.Exists(file)) File.Replace(tmp,file,null);else File.Move(tmp,file);
 }
 static void Save(string f,object j){Write(f,utf.GetBytes(json.Serialize(j)));}
 static string Fresh(){return "pet-"+Guid.NewGuid().ToString("N");}
 static string Key(string key){Check(Regex.IsMatch(key,@"\A[a-z0-9-]{1,48}\z"),T("无效角色","Invalid pet"));return key;}
 static string Active(){return File.Exists("active.txt")?Key(File.ReadAllText("active.txt").Trim()):"huhu";}
 static void Select(string key){
  string dir="pets/"+Key(key);Check(File.Exists(dir+"/poses/A.webp")&&File.Exists(dir+"/manifest.json"),T("角色不完整","Incomplete pet"));
  foreach(string f in new[]{"work","inbox","references","library"})D(dir+"/"+f);
  Write("active.txt",utf.GetBytes(key));
 }
 static bool ActionId(string id){return Regex.IsMatch(id,@"\A[a-z][a-z0-9_]{0,30}\z")&&!Regex.IsMatch(id,@"^(con|aux|prn|nul|com[1-9]|lpt[1-9]|constructor|prototype)$");}
 static void Profile(J j){
  Check(S(j,"schema")=="1"&&S(j,"name").Trim().Length>0&&S(j,"name").Length<=32&&S(j,"species").Length<=40,T("角色格式不支持","Unsupported pet format"));
  Check(S(j,"description").Length<=1200&&S(j,"author").Length<=100&&S(j,"license").Length<=1500,T("角色描述过长","Profile text too long"));
  J b=j["behavior"] as J; Check(b!=null&&b["weights"] is J&&j["quality"] is J,T("行为配置无效","Invalid behavior settings"));
  foreach(var entry in (J)b["weights"]){int weight;Check(ActionId(entry.Key)&&int.TryParse(entry.Value.ToString(),out weight)&&weight>=0&&weight<=10,T("动作权重无效","Invalid action weight"));}
  var keys=new HashSet<string>();System.Collections.IList list=(System.Collections.IList)j["custom"];Check(list.Count<=100,T("自定义动作过多","Too many custom actions"));
  foreach(J a in list){
   string id=S(a,"id");int seconds;
   Check(ActionId(id)&&id.StartsWith("x_")&&keys.Add(id)&&Regex.IsMatch(S(a,"route"),"^(AA|AB|BB|BA|AC|CC|CA)$")&&int.TryParse(S(a,"seconds"),out seconds)&&seconds>=1&&seconds<=30&&S(a,"title").Length<=40&&S(a,"story").Length<=1500,T("自定义动作配置无效","Invalid custom action"));
  }
 }
 static void Image(string file,string body){
  var bytes=Convert.FromBase64String(body);
  Check(bytes.Length>16&&bytes.Length<15000000&&utf.GetString(bytes,0,4)=="RIFF"&&utf.GetString(bytes,8,4)=="WEBP",T("图片格式错误","Invalid image format"));
  Write(file,bytes);
 }
 static string Pick(string filter){
  using(var d=new OpenFileDialog{Filter=filter,CheckFileExists=true,RestoreDirectory=true,Multiselect=false}){
   using(var f=new Form{TopMost=true,Opacity=0,ShowInTaskbar=false}){
    f.Show();return d.ShowDialog(f)==DialogResult.OK?d.FileName:null;
   }
  }
 }
 static string Digest(string f){using(var a=SHA256.Create())using(var s=File.OpenRead(f))return BitConverter.ToString(a.ComputeHash(s)).Replace("-","").ToLowerInvariant();}
 static void Install(){
  string file=Pick("Huhu Creator|*.zip");if(file==null){Console.Write("取消");return;}
  Check(Digest(file)==File.ReadAllText("creator.sha256").Trim(),T("请选择本版本配套的 Huhu-Creator-Tools.zip","Select the matching Huhu-Creator-Tools.zip for this version"));
  string dst=D("components")+"/creator";
  Check(!Directory.Exists(dst),T("已安装离线组件","Offline tools already installed"));
  string stage="components/"+Fresh();ZipFile.ExtractToDirectory(file,stage);
  Check(File.Exists(stage+"/python.exe")&&File.Exists(stage+"/ffmpeg.exe"),T("缺少制作环境","Creation tools missing"));Directory.Move(stage,dst);Console.Write(T("离线制作组件已就绪","Offline tools ready"));
 }
 static string Asset(string id,string name){
  Check(name.StartsWith(id+"-",StringComparison.Ordinal)&&Regex.IsMatch(name,@"\A[a-z0-9_-]{1,88}\.(webm|webp)\z"),T("无效的动作文件名","Invalid clip filename"));return "library/"+name;
 }
 static IEnumerable<string> Assets(string dir,J m){
  string id=S(m,"id");
  int count=Convert.ToInt32(m["frames"]),size=Convert.ToInt32(m["size"]),fps=Convert.ToInt32(m["fps"]);
  Check(ActionId(id)&&count>0&&count<=1800&&size>=128&&size<=1920&&fps>=1&&fps<=60&&m["checks"] is System.Collections.IList,T("不支持该动画规格","Unsupported animation format"));
  string v=Asset(id,S(m,"video"));Check(v.EndsWith(".webm"),T("无效的动作视频","Invalid clip"));yield return v;
  yield return Asset(id,S(m,"thumb"));
  string eco=v.Replace(".webm","-eco.webm");if(File.Exists(dir+"/"+eco))yield return eco;
  var pages=(System.Collections.IList)m["pages"];Check(pages.Count==(count+15)/16,T("备用图集数量不符","Atlas count mismatch"));
  foreach(string n in pages)yield return Asset(id,n);
 }
 static HashSet<string> Files(string dir,bool project){
  J m=Read(dir+"/manifest.json");Profile(m);
  var files=new HashSet<string>{"manifest.json","poses/A.webp"};
  foreach(string n in new[]{"B","C","avatar"})if(File.Exists(dir+"/poses/"+n+".webp"))files.Add("poses/"+n+".webp");
  foreach(string path in Directory.GetFiles(D(dir+"/library"),"*.json")){
   var a=Read(path);Check(Path.GetFileNameWithoutExtension(path)==S(a,"id"),T("动作编号不符","Action ID mismatch"));files.Add("library/"+Path.GetFileName(path));
   foreach(string n in Assets(dir,a))files.Add(n);
  }
  if(project)foreach(string sub in new[]{"references","inbox"})foreach(string file in Directory.GetFiles(D(dir+"/"+sub))){
    string name=sub+"/"+Path.GetFileName(file);if(Allowed(name,true))files.Add(name);
  }
  foreach(string f in files)Check(File.Exists(dir+"/"+f)&&new FileInfo(dir+"/"+f).Length>0,T("缺少 ","Missing ")+f);
  return files;
 }
 static bool Allowed(string s,bool project){
  return Regex.IsMatch(s,@"\A(manifest\.json|poses/(A|B|C|avatar)\.webp|library/[a-z0-9_-]{1,88}\.(webp|webm|json))\z")||
     project&&Regex.IsMatch(s,@"\A(references/ref-[a-z0-9-]+\.webp|inbox/[a-z0-9_-]{1,64}\.mp4)\z");
 }
 static string Export(string dir,bool project){
  string dest=D("exports")+"/pet-"+DateTime.Now.ToString("yyyyMMdd-HHmmss-fff")+(project?".huhuproject":".huhupet");
  var files=Files(dir,project);
  using(var z=ZipFile.Open(dest+".tmp",ZipArchiveMode.Create))foreach(string f in files)z.CreateEntryFromFile(dir+"/"+f,f,CompressionLevel.NoCompression);
  File.Move(dest+".tmp",dest);return dest;
 }
 static string Import(string src){
  bool project=src.EndsWith(".huhuproject",StringComparison.OrdinalIgnoreCase);
  Check(project||src.EndsWith(".huhupet",StringComparison.OrdinalIgnoreCase),T("不支持的文件","Unsupported file"));
  string id=Fresh(),dir=D("work/"+id);
  var names=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
  try{
   using(var z=ZipFile.OpenRead(src)){
    Check(z.Entries.Count<6000,T("文件过多","Too many files"));long total=0;
    foreach(var e in z.Entries){
     string f=e.FullName;
     Check(Allowed(f,project)&&names.Add(f)&&!Regex.IsMatch(Path.GetFileName(f),@"^(nul|con|prn|aux|com[1-9]|lpt[1-9])\."),T("包内路径不允许或重复","Invalid or duplicate path in package"));
     Check(e.Length>0&&e.Length<=300000000&&(total+=e.Length)<3000000000L,T("文件大小超限","File size limit exceeded"));
     string file=dir+"/"+f;D(Path.GetDirectoryName(file));
     using(var input=e.Open())using(var output=File.Open(file,FileMode.CreateNew)){
      byte[] buf=new byte[81920];int n;long left=e.Length;
      while((n=input.Read(buf,0,buf.Length))>0){left-=n;Check(left>=0,T("内容过长","Excess data"));output.Write(buf,0,n);}
      Check(left==0,T("内容不完整","Incomplete data"));
     }
     if(!f.EndsWith(".json")){
      byte[] head=new byte[16];using(var stream=File.OpenRead(file))Check(stream.Read(head,0,16)==16,T("文件已截断","Truncated file"));
      Check(f.EndsWith(".webp")?utf.GetString(head,0,4)=="RIFF"&&utf.GetString(head,8,4)=="WEBP":f.EndsWith(".webm")?BitConverter.ToString(head,0,4)=="1A-45-DF-A3":utf.GetString(head,4,4)=="ftyp",T("媒体类型不符","Media type mismatch"));
     }
    }
   }
   Check(names.SetEquals(Files(dir,project)),T("包内有未引用的文件","Package contains unreferenced files"));Directory.Move(dir,"pets/"+id);return id;
  }finally{if(Directory.Exists(dir))Directory.Delete(dir,true);}
 }

 static string Run(string op,J data,string source){
  D("pets");D("work");
  string k=Key(S(data,"key")==""?Active():S(data,"key")),dir="pets/"+k,manifest=dir+"/manifest.json";
  if(op=="import"){
   string src=source??Pick(T("角色与创作工程","Pets and projects") + "|*.huhupet;*.huhuproject");
   if(src==null)return "取消";string imported=Import(src);
   return T("已添加 ","Added ")+S(Read("pets/"+imported+"/manifest.json"),"name");
  }
  if(op=="create"){
   J p=(J)data["profile"];Profile(p);
   string id=Fresh(),staging=D("work/"+id);D(staging+"/poses");
   Image(staging+"/poses/A.webp",S(data,"image"));
   Save(staging+"/manifest.json",p);
   Directory.Move(staging,"pets/"+id);Select(id);return T("新伙伴已来到桌面","Your new pet is here");
  }
  Check(File.Exists(manifest),T("找不到角色","Pet not found"));
  if(op=="select"){Select(k);return T("已切换","Pet switched");}
  if(op=="remove"){
   Check(k!="huhu",T("默认宠物不可移除","Cannot remove the default pet"));
   if(Active()==k)Select("huhu");
   Directory.Move(dir,D("work/removed")+"/"+Fresh());return T("已移至本机回收目录","Moved to local recovery folder");
  }
  if(op=="edit"){
   J p=(J)data["profile"];Profile(p);Save(manifest,p);return T("已保存","Saved");
  }
  if(op=="photo"){
   string name=S(data,"name");
   Check(Regex.IsMatch(name,@"\A(A|B|C|avatar|ref-[a-z0-9-]+)\z"),T("无效姿态","Invalid pose"));
   Image(D(dir+(name.StartsWith("ref-")?"/references":"/poses"))+"/"+name+".webp",S(data,"image"));return T("图片已保存","Image saved");
  }
  if(op=="forget"){
   string name=S(data,"name");Check(Regex.IsMatch(name,@"\Aref-[a-z0-9-]+\.webp\z"),T("无效图片","Invalid image"));
   File.Move(dir+"/references/"+name,D(dir+"/work")+"/"+Fresh()+".webp");return T("已移出参考图","Reference removed");
  }
  if(op=="share"||op=="project")return Export(dir,op=="project");
  if(op=="rollback"){
   string id=S(data,"id");Check(ActionId(id),T("无效动作","Invalid action"));
   string current=dir+"/library/"+id+".json",prev=Path.ChangeExtension(current,".previous");
   J old=Read(prev);Check(S(old,"id")==id,T("版本不符","Version mismatch"));
   foreach(string f in Assets(dir,old))Check(File.Exists(dir+"/"+f),T("历史资源不完整","Previous version incomplete"));
   string tmp=prev+".swap";File.Replace(prev,current,tmp);File.Move(tmp,prev);return T("已切换到上版成片","Restored previous clip");
  }
  throw new Exception(T("未知操作","Unknown operation"));
 }
 [STAThread]static int Main(string[] args){
  try{
   Console.OutputEncoding=utf;
   Directory.SetCurrentDirectory(AppDomain.CurrentDomain.BaseDirectory);
   if(args[0]=="install"){Install();return 0;}
   string body=new StreamReader(Console.OpenStandardInput(),utf).ReadToEnd();
   Console.Write(Run(args[0],json.Deserialize<J>(body),args.Length>1?args[1]:null));return 0;
  }catch(Exception e){Console.Write(e.Message);return 1;}
 }
}
