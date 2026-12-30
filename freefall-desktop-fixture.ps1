# Explicit disposable acceptance window; no files, accounts, or external effects.
$ErrorActionPreference='Stop'
$dir=Join-Path ([IO.Path]::GetTempPath()) ('FreefallFixture-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $dir
$exe=Join-Path $dir 'FreefallFixture.exe'
try {
 Add-Type -OutputAssembly $exe -OutputType WindowsApplication -ReferencedAssemblies @('System.Windows.Forms.dll','System.Drawing.dll') -TypeDefinition @'
using System;
using System.Drawing;
using System.Windows.Forms;
public static class FreefallFixture {
 [STAThread] public static void Main() {
  Application.EnableVisualStyles();
  var form=new Form {Text="Freefall test document",ClientSize=new Size(390,185),StartPosition=FormStartPosition.CenterScreen};
  var input=new TextBox {AccessibleName="Document title",Text="Untitled",Location=new Point(18,20),Width=350};
  var button=new Button {AccessibleName="Preview document",Text="Preview document",Location=new Point(18,60),Width=150};
  var check=new CheckBox {AccessibleName="Include notes",Text="Include notes",Location=new Point(190,65),AutoSize=true};
  var result=new Label {AccessibleName="Preview result",Text="Not previewed",Location=new Point(18,110),AutoSize=true};
  button.Click+=(s,e)=>{result.Text="Preview: "+input.Text;};
  form.Controls.AddRange(new Control[]{input,button,check,result});
  Application.Run(form);
 }
}
'@
 $p=Start-Process -FilePath $exe -PassThru
 $p.WaitForExit()
}finally{Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue}
