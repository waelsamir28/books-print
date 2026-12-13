using System.Diagnostics;
using System.IO;
using System.Linq;
namespace ALG.Books.Services;
public class FoxitService
{
    private string _foxit = @"C:\Program Files\Foxit Software\Foxit PDF Reader\FoxitPDFReader.exe";
    public void OpenPdf(string filePath) => Process.Start(new ProcessStartInfo(_foxit, $"\"{filePath}\"") { UseShellExecute = true });
    public string DetectFoxit()
    {
        var paths = new[] { @"C:\Program Files\Foxit Software\Foxit PDF Reader\FoxitPDFReader.exe", @"C:\Program Files (x86)\Foxit Software\Foxit PDF Reader\FoxitPDFReader.exe" };
        return paths.FirstOrDefault(File.Exists) ?? _foxit;
    }
}
